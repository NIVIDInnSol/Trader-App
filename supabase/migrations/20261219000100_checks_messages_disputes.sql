-- Fixfare: trader checks, job photos, messages, problem reports, reported reviews,
-- team (admin) access and the pre-launch waiting list.
-- Same pattern as the initial schema: changes go through SECURITY DEFINER functions
-- that check the caller; table policies only grant reads.

-- ---------------------------------------------------------------- team accounts
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin') $$;
revoke execute on function public.is_admin() from public, anon;

-- Nobody can sign themselves up as team: only 'trader' is accepted from sign-up data.
-- Team accounts are made by changing the role in the database by hand.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, role, full_name, postcode, trade, business_name)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'role' = 'trader' then 'trader'::public.user_role else 'customer'::public.user_role end,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    nullif(upper(new.raw_user_meta_data ->> 'postcode'), ''),
    nullif(new.raw_user_meta_data ->> 'trade', ''),
    nullif(new.raw_user_meta_data ->> 'business_name', '')
  );
  return new;
end;
$$;

create or replace function public.notify_team(p_message text, p_link text)
returns void language sql security definer set search_path = ''
as $$ insert into public.notifications (user_id, message, link) select id, p_message, p_link from public.profiles where role = 'admin' $$;
revoke execute on function public.notify_team(text, text) from public, anon, authenticated;

-- The team can read jobs, quotes and invoices to handle problems.
create policy "team reads jobs" on public.jobs for select to authenticated using (public.is_admin());
create policy "team reads quotes" on public.quotes for select to authenticated using (public.is_admin());
create policy "team reads invoices" on public.invoices for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------- job photos
-- Files live in the private "job-photos" bucket under <job id>/<file>.
alter table public.jobs add column photos text[] not null default '{}'
  check (cardinality(photos) <= 4);

insert into storage.buckets (id, name, public) values ('job-photos', 'job-photos', false)
  on conflict (id) do nothing;

create or replace function public.can_see_job(p_job uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.jobs j
    where j.id = p_job and (
      j.customer_id = (select auth.uid())
      or (j.status = 'open' and public.my_role() = 'trader')
      or public.has_quoted(j.id)
      or public.is_admin()))
$$;
revoke execute on function public.can_see_job(uuid) from public, anon;

create policy "customer uploads job photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'job-photos' and public.owns_job(((storage.foldername(name))[1])::uuid));
create policy "job photos visible with job" on storage.objects for select to authenticated
  using (bucket_id = 'job-photos' and public.can_see_job(((storage.foldername(name))[1])::uuid));

create or replace function public.set_job_photos(p_job uuid, p_paths text[])
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.owns_job(p_job) then raise exception 'Not your job'; end if;
  if exists (select 1 from unnest(p_paths) p where p not like p_job::text || '/%') then
    raise exception 'Photos must be uploaded to this job';
  end if;
  update public.jobs set photos = coalesce(p_paths, '{}') where id = p_job;
end;
$$;

-- ---------------------------------------------------------------- trader checks
-- What we check, and what customers see. We say "registered with" a scheme and
-- "checked on" a date; only ID + insurance make a trader "Verified".
create type public.check_kind as enum ('id', 'insurance', 'company', 'trustmark', 'gas_safe', 'electrical', 'bwc');
create type public.check_status as enum ('pending', 'verified', 'rejected');

create table public.trader_checks (
  id uuid primary key default gen_random_uuid(),
  trader_id uuid not null references public.profiles (id) on delete cascade,
  kind public.check_kind not null,
  reference text not null check (char_length(reference) between 1 and 200),
  document_path text,                      -- in the private "trader-documents" bucket
  status public.check_status not null default 'pending',
  note text check (char_length(note) <= 300),
  submitted_at timestamptz not null default now(),
  checked_at timestamptz,
  checked_by uuid references public.profiles (id) on delete set null
);
create index trader_checks_trader_idx on public.trader_checks (trader_id, kind, submitted_at desc);
create index trader_checks_pending_idx on public.trader_checks (submitted_at) where status = 'pending';
alter table public.trader_checks enable row level security;

-- Customers see completed checks (not documents); traders see their own; the team sees all.
create policy "checks visible" on public.trader_checks for select to authenticated using (
  status = 'verified' or trader_id = (select auth.uid()) or public.is_admin()
);

insert into storage.buckets (id, name, public) values ('trader-documents', 'trader-documents', false)
  on conflict (id) do nothing;
create policy "trader uploads own documents" on storage.objects for insert to authenticated
  with check (bucket_id = 'trader-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documents visible to owner and team" on storage.objects for select to authenticated
  using (bucket_id = 'trader-documents' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));

create or replace function public.submit_check(p_kind public.check_kind, p_reference text, p_document_path text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := (select auth.uid()); v_id uuid;
begin
  if public.my_role() is distinct from 'trader' then raise exception 'Only tradespeople can add checks'; end if;
  if p_kind in ('id', 'insurance') and nullif(p_document_path, '') is null then
    raise exception 'Please upload the document';
  end if;
  if p_document_path is not null and p_document_path not like v_me::text || '/%' then
    raise exception 'Document must be your own upload';
  end if;
  if exists (select 1 from public.trader_checks where trader_id = v_me and kind = p_kind and status = 'pending') then
    raise exception 'That check is already waiting for the team';
  end if;
  insert into public.trader_checks (trader_id, kind, reference, document_path)
  values (v_me, p_kind, trim(p_reference), nullif(p_document_path, ''))
  returning id into v_id;
  perform public.notify_team('A tradesperson added a check (' || p_kind || ')', '/admin');
  return v_id;
end;
$$;

create or replace function public.decide_check(p_check uuid, p_verified boolean, p_note text)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_c public.trader_checks;
begin
  if not public.is_admin() then raise exception 'Team only'; end if;
  update public.trader_checks
     set status = case when p_verified then 'verified'::public.check_status else 'rejected'::public.check_status end,
         note = nullif(trim(p_note), ''), checked_at = now(), checked_by = (select auth.uid())
   where id = p_check and status = 'pending'
  returning * into v_c;
  if v_c.id is null then raise exception 'Check not found or already decided'; end if;
  perform public.notify(v_c.trader_id,
    case when p_verified then 'Your ' || v_c.kind || ' check is complete and now shows on your profile.'
         else 'We couldn''t confirm your ' || v_c.kind || ' check. ' || coalesce(nullif(trim(p_note), ''), '') end,
    '/verification');
end;
$$;

-- ---------------------------------------------------------------- messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  trader_id uuid not null references public.profiles (id) on delete cascade,   -- whose thread
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_thread_idx on public.messages (job_id, trader_id, created_at);
alter table public.messages enable row level security;

create policy "messages visible to the two sides and team" on public.messages for select to authenticated using (
  trader_id = (select auth.uid()) or public.owns_job(job_id) or public.is_admin()
);

create or replace function public.send_message(p_job uuid, p_trader uuid, p_body text)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := (select auth.uid()); v_job public.jobs; v_accepted uuid; v_to uuid;
begin
  select * into v_job from public.jobs where id = p_job;
  if v_job.id is null then raise exception 'Job not found'; end if;
  select trader_id into v_accepted from public.quotes where id = v_job.accepted_quote_id;
  if v_job.status = 'cancelled' then raise exception 'This job was cancelled'; end if;

  if v_me = p_trader then
    -- a trader may ask about an open job, or talk to the customer once chosen
    if not (v_job.status = 'open' and public.my_role() = 'trader') and v_accepted is distinct from v_me then
      raise exception 'You can''t message about this job';
    end if;
    v_to := v_job.customer_id;
  elsif v_me = v_job.customer_id then
    -- a customer may reply to traders who quoted or wrote, or talk to the chosen trader
    if v_job.status = 'open' then
      if not exists (select 1 from public.quotes where job_id = p_job and trader_id = p_trader)
         and not exists (select 1 from public.messages where job_id = p_job and trader_id = p_trader) then
        raise exception 'That tradesperson hasn''t quoted';
      end if;
    elsif v_accepted is distinct from p_trader then
      raise exception 'You can only message the tradesperson you chose';
    end if;
    v_to := p_trader;
  else
    raise exception 'Not your conversation';
  end if;

  insert into public.messages (job_id, trader_id, sender_id, body) values (p_job, p_trader, v_me, trim(p_body));
  perform public.notify(v_to, 'New message about "' || v_job.title || '"', '/jobs/' || p_job || '?thread=' || p_trader || '#messages');
end;
$$;

-- ---------------------------------------------------------------- problems (disputes)
create type public.dispute_status as enum ('open', 'resolved');

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  raised_by uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 60),
  details text not null check (char_length(details) between 1 and 4000),
  status public.dispute_status not null default 'open',
  resolution text check (char_length(resolution) <= 2000),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null
);
create unique index disputes_one_open_per_job on public.disputes (job_id) where status = 'open';
alter table public.disputes enable row level security;

create or replace function public.is_party(p_job uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.jobs j left join public.quotes q on q.id = j.accepted_quote_id
    where j.id = p_job and (j.customer_id = (select auth.uid()) or q.trader_id = (select auth.uid())))
$$;
revoke execute on function public.is_party(uuid) from public, anon;

create policy "disputes visible to parties and team" on public.disputes for select to authenticated using (
  public.is_party(job_id) or public.is_admin()
);

create or replace function public.raise_dispute(p_job uuid, p_reason text, p_details text)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := (select auth.uid()); v_job public.jobs; v_trader uuid;
begin
  select * into v_job from public.jobs where id = p_job;
  select trader_id into v_trader from public.quotes where id = v_job.accepted_quote_id;
  if v_trader is null or not public.is_party(p_job) then raise exception 'Not your job'; end if;
  insert into public.disputes (job_id, raised_by, reason, details) values (p_job, v_me, trim(p_reason), trim(p_details));
  perform public.notify(case when v_me = v_trader then v_job.customer_id else v_trader end,
    'A problem was reported with "' || v_job.title || '". The Fixfare team will be in touch.', '/jobs/' || p_job);
  perform public.notify_team('Problem reported: ' || p_reason, '/admin');
exception when unique_violation then
  raise exception 'A problem is already open for this job';
end;
$$;

create or replace function public.resolve_dispute(p_dispute uuid, p_resolution text)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_d public.disputes; v_job public.jobs; v_trader uuid;
begin
  if not public.is_admin() then raise exception 'Team only'; end if;
  update public.disputes set status = 'resolved', resolution = nullif(trim(p_resolution), ''), resolved_at = now(), resolved_by = (select auth.uid())
   where id = p_dispute and status = 'open' returning * into v_d;
  if v_d.id is null then raise exception 'Problem not found or already resolved'; end if;
  select * into v_job from public.jobs where id = v_d.job_id;
  select trader_id into v_trader from public.quotes where id = v_job.accepted_quote_id;
  perform public.notify(v_job.customer_id, 'The problem with "' || v_job.title || '" has been resolved', '/jobs/' || v_job.id);
  perform public.notify(v_trader, 'The problem with "' || v_job.title || '" has been resolved', '/jobs/' || v_job.id);
end;
$$;

-- ---------------------------------------------------------------- reported reviews
alter table public.reviews
  add column hidden boolean not null default false,
  add column flagged_by uuid references public.profiles (id) on delete set null,
  add column flag_reason text check (char_length(flag_reason) <= 1000),
  add column flagged_at timestamptz;

drop policy "reviews readable" on public.reviews;
create policy "reviews readable" on public.reviews for select to authenticated using (not hidden or public.is_admin());

create or replace function public.flag_review(p_review uuid, p_reason text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  update public.reviews set flagged_by = (select auth.uid()), flag_reason = trim(p_reason), flagged_at = now()
   where id = p_review and reviewee_id = (select auth.uid()) and flagged_by is null and not hidden;
  if not found then raise exception 'You can only report reviews about you, once'; end if;
  perform public.notify_team('A review was reported as unfair', '/admin');
end;
$$;

create or replace function public.decide_flag(p_review uuid, p_hide boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_r public.reviews;
begin
  if not public.is_admin() then raise exception 'Team only'; end if;
  select * into v_r from public.reviews where id = p_review and flagged_by is not null;
  if v_r.id is null then raise exception 'Review not reported'; end if;
  update public.reviews set hidden = p_hide, flagged_by = null, flag_reason = null, flagged_at = null where id = p_review;
  perform public.notify(v_r.flagged_by,
    case when p_hide then 'We removed the review you reported.' else 'We checked the review you reported; it stays up.' end,
    '/profile/' || v_r.reviewee_id);
end;
$$;

-- Hidden reviews don't count towards ratings.
create or replace function public.get_profile_stats(p_ids uuid[])
returns table (
  profile_id uuid, avg_rating numeric, review_count bigint, paid_jobs bigint,
  paid_on_time bigint, paid_late_or_overdue bigint)
language sql stable security definer set search_path = ''
as $$
  select
    p.id,
    (select round(avg(r.rating)::numeric, 1) from public.reviews r where r.reviewee_id = p.id and not r.hidden),
    (select count(*) from public.reviews r where r.reviewee_id = p.id and not r.hidden),
    (select count(*) from public.invoices i
       where (i.trader_id = p.id or i.customer_id = p.id) and i.status = 'paid'),
    (select count(*) from public.invoices i
       where i.customer_id = p.id and i.status = 'paid'
         and (i.paid_at at time zone 'Europe/London')::date <= i.due_date),
    (select count(*) from public.invoices i
       where i.customer_id = p.id
         and ((i.status = 'paid' and (i.paid_at at time zone 'Europe/London')::date > i.due_date)
           or (i.status = 'unpaid' and i.due_date < current_date)))
  from public.profiles p
  where p.id = any (p_ids) and (select auth.uid()) is not null
$$;

-- ---------------------------------------------------------------- waiting list
-- Filled from the public /launch page before the app opens. Only the team can read it.
create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('homeowner', 'trade')),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) <= 254 and email like '%_@_%'),
  postcode text not null check (char_length(postcode) <= 10),
  trade text check (char_length(trade) <= 60),
  need text check (char_length(need) <= 200),
  consented_at timestamptz not null default now(),
  unique (email, kind)
);
alter table public.waitlist enable row level security;
create policy "team reads waitlist" on public.waitlist for select to authenticated using (public.is_admin());

create or replace function public.join_waitlist(p_kind text, p_name text, p_email text, p_postcode text, p_trade text, p_need text)
returns void language sql security definer set search_path = ''
as $$
  insert into public.waitlist (kind, name, email, postcode, trade, need)
  values (p_kind, trim(p_name), lower(trim(p_email)), upper(trim(p_postcode)), nullif(trim(p_trade), ''), nullif(trim(p_need), ''))
  on conflict (email, kind) do nothing
$$;
grant execute on function public.join_waitlist(text, text, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------- permissions
revoke execute on function public.set_job_photos(uuid, text[]) from public, anon;
revoke execute on function public.submit_check(public.check_kind, text, text) from public, anon;
revoke execute on function public.decide_check(uuid, boolean, text) from public, anon;
revoke execute on function public.send_message(uuid, uuid, text) from public, anon;
revoke execute on function public.raise_dispute(uuid, text, text) from public, anon;
revoke execute on function public.resolve_dispute(uuid, text) from public, anon;
revoke execute on function public.flag_review(uuid, text) from public, anon;
revoke execute on function public.decide_flag(uuid, boolean) from public, anon;
