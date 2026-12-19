"use client";

import Link from "next/link";
import { WithMe } from "@/components/demo";
import { Empty, Stars } from "@/components/ui";
import { checkInfo } from "@/lib/checks";
import { APP_NAME } from "@/lib/config";
import { decideCheck, decideFlag, displayName, resolveDispute } from "@/lib/demo/store";
import type { DemoData } from "@/lib/demo/seed";
import { date, money, timeAgo } from "@/lib/format";
import type { Check } from "@/lib/types";

export default function AdminPage() {
  return (
    <WithMe>
      {(d, me) =>
        me.role !== "admin" ? (
          <p className="card text-muted">This page is for the {APP_NAME} team.</p>
        ) : (
          <Admin d={d} />
        )
      }
    </WithMe>
  );
}

function Admin({ d }: { d: DemoData }) {
  const name = (id: string) => {
    const p = d.profiles.find((x) => x.id === id);
    return p ? displayName(p) : "Unknown";
  };
  const pendingChecks = d.checks.filter((c) => c.status === "pending");
  const openDisputes = d.disputes.filter((x) => x.status === "open");
  const flagged = d.reviews.filter((r) => r.flag);
  const paid = d.invoices.filter((i) => i.status === "paid");

  const tiles: [string, string | number][] = [
    ["Customers", d.profiles.filter((p) => p.role === "customer").length],
    ["Tradespeople", d.profiles.filter((p) => p.role === "trader").length],
    ["Open jobs", d.jobs.filter((j) => j.status === "open").length],
    ["Paid through app", money(paid.reduce((s, i) => s + i.total_pence, 0))],
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="eyebrow">{APP_NAME} team</p>
        <h1 className="h1">Admin</h1>
      </div>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="card p-3 sm:p-3">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="font-display text-xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="flex flex-col gap-3">
        <h2 className="h2">Trader checks to do ({pendingChecks.length})</h2>
        {pendingChecks.length === 0 && <Empty>Nothing waiting. New submissions from tradespeople appear here.</Empty>}
        {pendingChecks.map((c) => (
          <CheckTask key={c.id} c={c} trader={name(c.trader_id)} />
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="h2">Problems reported ({openDisputes.length})</h2>
        {openDisputes.length === 0 && <Empty>No open problems.</Empty>}
        {openDisputes.map((x) => {
          const job = d.jobs.find((j) => j.id === x.job_id)!;
          const quote = d.quotes.find((q) => q.id === job.accepted_quote_id);
          const invoice = d.invoices.find((i) => i.job_id === job.id);
          return (
            <article key={x.id} className="card flex flex-col gap-3">
              <div>
                <p className="font-semibold">{x.reason}</p>
                <p className="text-sm text-muted">
                  <Link href={`/jobs/${job.id}`} className="font-semibold text-brand hover:underline">{job.title}</Link> · raised by {name(x.raised_by)}{" "}
                  {timeAgo(x.created_at)}
                </p>
              </div>
              <p className="text-sm">“{x.details}”</p>
              <p className="text-sm text-muted">
                Customer {name(job.customer_id)} · trader {quote ? name(quote.trader_id) : "–"}
                {quote && ` · quoted ${money(quote.amount_pence)}`}
                {invoice && ` · invoice ${money(invoice.total_pence)} (${invoice.status.replace("_", " ")})`}
              </p>
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  resolveDispute(x.id, String(new FormData(e.currentTarget).get("resolution") ?? ""));
                }}
              >
                <label htmlFor={`res-${x.id}`} className="label">Outcome (sent to both)</label>
                <textarea id={`res-${x.id}`} name="resolution" required rows={2} className="textarea" placeholder="e.g. Trader will return on Friday to finish the grouting at no extra cost." />
                <div>
                  <button className="btn-primary">Mark as resolved</button>
                </div>
              </form>
            </article>
          );
        })}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="h2">Reported reviews ({flagged.length})</h2>
        {flagged.length === 0 && <Empty>No reported reviews.</Empty>}
        {flagged.map((r) => (
          <article key={r.id} className="card flex flex-col gap-2">
            <p className="text-sm text-muted">
              {name(r.reviewer_id)} reviewed {name(r.reviewee_id)} · {date(r.created_at)}
            </p>
            <Stars value={r.rating} />
            {r.comment && <p className="text-sm">“{r.comment}”</p>}
            <p className="rounded-lg bg-warn-soft p-2 text-sm text-warn">
              <b>{name(r.flag!.by)} says:</b> {r.flag!.reason}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => decideFlag(r.id, false)} className="btn-secondary">Keep review</button>
              <button type="button" onClick={() => decideFlag(r.id, true)} className="btn-danger">Remove review</button>
            </div>
          </article>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="h2">Newest accounts</h2>
        <ul className="card flex flex-col divide-y divide-line p-0 sm:p-0">
          {[...d.profiles]
            .filter((p) => p.role !== "admin")
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
            .slice(0, 6)
            .map((p) => (
              <li key={p.id}>
                <Link href={`/profile/${p.id}`} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2 text-sm hover:bg-gray-50">
                  <span className="font-semibold">{displayName(p)}</span>
                  <span className="text-muted">
                    {p.role === "trader" ? p.trade : "Customer"} · joined {date(p.created_at)}
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}

function CheckTask({ c, trader }: { c: Check; trader: string }) {
  const info = checkInfo(c.kind);
  return (
    <article className="card flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{info.title}</p>
          <p className="text-sm text-muted">
            <Link href={`/profile/${c.trader_id}`} className="font-semibold text-brand hover:underline">{trader}</Link> · sent {timeAgo(c.submitted_at)}
          </p>
        </div>
      </div>
      <p className="text-sm">
        {c.reference}
        {c.document && <span className="text-muted"> · document: {c.document}</span>}
      </p>
      {info.register && (
        <p className="text-sm">
          Check it on the official register:{" "}
          <a href={info.register} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand hover:underline">
            {info.body ?? info.register}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      )}
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          const note = String(new FormData(e.currentTarget).get("note") ?? "");
          decideCheck(c.id, submitter?.value === "rejected" ? "rejected" : "verified", note);
        }}
      >
        <label htmlFor={`note-${c.id}`} className="label">Note <span className="font-normal text-muted">(sent to the trader if rejected)</span></label>
        <input id={`note-${c.id}`} name="note" maxLength={300} className="input" placeholder="e.g. Certificate has expired" />
        <div className="flex flex-wrap gap-2">
          <button name="decision" value="verified" className="btn-primary">Confirm: checked</button>
          <button name="decision" value="rejected" className="btn-danger">Can&apos;t confirm</button>
        </div>
      </form>
    </article>
  );
}
