# Fixfare (working name)

A UK marketplace for handyman and trades jobs where **trust works both ways**:

1. Customers and tradespeople register.
2. A customer posts a job.
3. Tradespeople see the job, together with the customer's **Customer Trust** (rating from other trades + payment record), and send quotes.
4. The customer compares quotes side by side (cheapest first or best rated), sees each trader's rating and reviews, and accepts one. The other quotes are declined automatically.
5. When the work is done, the trader raises an invoice (optional 20% VAT, due date).
6. The customer pays by **card, bank transfer or cash**. Cash payments are confirmed by the trader. Card and bank transfer are **simulated** in this prototype.
7. **Reminders**: automatic in-app reminders 2 days before the due date, on the day, and every 3 days after; traders can also send a reminder (max one per 24 h). Late payment counts against the customer's trust rating.
8. Once paid, the customer rates the trader and the trader rates the customer.

The app name is set in one place, `src/lib/config.ts`, so it can be renamed later.

## Demo mode (this branch)

This version is a **sales demo with no database**. Everything is stored in the visitor's browser (`localStorage`), pre-filled with sample customers, tradespeople, jobs and reviews (`src/lib/demo/seed.ts`). Sample accounts reply automatically, so one person can walk through the whole flow:

- as a customer: post a job (with photos) → quotes arrive within seconds → message a trader → accept one → the trader "finishes" and invoices → pay (test card) → leave a review (and receive one back);
- as a tradesperson: add your checks → quote on a sample customer's job → it's accepted → raise the invoice → it's paid → rate the customer;
- as the **Fixfare team** (admin): confirm trader checks, resolve reported problems, decide on reported reviews.

### Features

| Area | What it does | Where |
|---|---|---|
| Trader checks | Photo ID + insurance = **Verified**. TrustMark, Gas Safe, electrical scheme (NICEIC/NAPIT), Trading Standards (Buy With Confidence) and Companies House shown as "registered", with the date checked and a link to the official register. We never say another body "approved" a trader. | `/verification`, profiles, quote cards; list in `src/lib/checks.ts` |
| Admin | Check queue, problem reports, reported reviews, headline numbers | `/admin` |
| Messaging | One thread per job and trader; after a quote is accepted, only the chosen trader | job page |
| Photos | Up to 4 per job, resized in the browser | post a job |
| Search | Traders: by trade, postcode district/area and keyword. Customers: browse trades by trade, postcode, "Verified only". | `/jobs`, `/traders` |
| Payments | Test-mode card form (4242 4242 4242 4242 pays, 4000 0000 0000 0002 is declined), bank transfer (simulated), cash | job page |
| Problems | Customer or chosen trader reports a problem; the team resolves it and both are told | job page, `/admin` |
| Reviews | The person reviewed can report a review as unfair; the team keeps or removes it (removed reviews stop counting) | profiles, `/admin` |
| Emails | Every alert also creates the email we'd send; the demo shows them instead of sending | **Emails** link in the demo bar |
| Password reset | Forgot-password and reset forms | `/forgot-password` |
| Launch page | "Register your interest" page for homeowners and trades. **Not collecting yet**: not to be advertised until it's connected to the database and the privacy notice exists. | `/launch` |

The dark **Demo** bar at the top switches between accounts and resets the sample data.

The full database version (Supabase, with the same flow enforced by Postgres functions and row-level security) is on the **`supabase-version`** branch, and its schema is in `supabase/migrations/`.

## Tech

- Next.js 16 (App Router), Tailwind CSS 4
- Supabase: Postgres, Auth, Row Level Security, `pg_cron` for reminders
- Deploys to Vercel

All writes go through Postgres functions (`supabase/migrations/…_init.sql`) that check who is calling, so users can't, for example, accept a quote on someone else's job or mark their own invoice as paid by editing the table directly.

## Run the demo

`npm install && npm run dev`, then open http://localhost:3000. No environment variables are needed.

## Set up the database version (`supabase-version` branch)

1. Create a Supabase project (region: London, `eu-west-2`).
2. Run the files in `supabase/migrations/` in order in the SQL editor (or `supabase db push`). The second and third add the team role, trader checks, photos, messages, problem reports, reported reviews and the waiting list; the app code on `supabase-version` doesn't use these yet.
3. For quick demos, turn off **Authentication → Sign In / Providers → Email → Confirm email**, so new accounts can log in straight away. If you leave it on, set **Authentication → URL Configuration → Site URL** to your deployed URL.
4. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
5. `npm install && npm run dev`, then open http://localhost:3000.

On Vercel, add the same two environment variables to the project.

## Not built yet

- Real card payments (Stripe Connect) and holding funds until sign-off. Needs the company's Stripe account.
- Sending real emails, SMS and push notifications. Needs an email provider and the domain.
- Connecting the new features to the database version (the tables and permissions exist in `supabase/migrations/`).
- Automatic Companies House lookup (free government API, needs a key). Other registers (TrustMark, Gas Safe, NICEIC, Buy With Confidence) have no public API, so the team checks them by hand from `/admin`.
- Rate limiting on the waiting-list form.
