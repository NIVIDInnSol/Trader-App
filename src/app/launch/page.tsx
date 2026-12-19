"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { APP_NAME, TRADES } from "@/lib/config";

// Pre-launch "register your interest" page for homeowners and tradespeople.
// Not connected to anything yet: once the company and database exist, the form
// will save to the waitlist table (see supabase/migrations). Until then nothing
// leaves the browser, so this page must not be advertised to the public.

export default function LaunchPage() {
  return (
    <Suspense>
      <Launch />
    </Suspense>
  );
}

const HOMEOWNER = [
  ["Prices you can compare", "Post a job once and get several quotes, each next to the trader's rating, reviews and checks."],
  ["Checks you can see", "ID and insurance checked by us. TrustMark, Gas Safe and Trading Standards registrations shown with a link to the official register."],
  ["Pay how you like", "Card, bank transfer or cash, with a clear invoice for every job."],
];

const TRADE = [
  ["Be first in your area", "Founding members are set up and checked before we open, so you're ready for the first jobs."],
  ["Know who pays on time", "Customers are rated by trades too. See a customer's payment record before you quote."],
  ["Get paid faster", "Invoice from your phone the moment the job's done. We send the reminders, so you don't have to chase."],
];

function Launch() {
  const sp = useSearchParams();
  const [who, setWho] = useState<"homeowner" | "trade">(sp.get("for") === "trade" ? "trade" : "homeowner");
  const [done, setDone] = useState(false);
  const points = who === "trade" ? TRADE : HOMEOWNER;
  const tab = (active: boolean) =>
    `flex min-h-11 flex-1 items-center justify-center rounded-lg text-sm font-semibold ${active ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"}`;

  return (
    <div className="flex flex-col gap-8">
      <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
        Preview: this sign-up page isn&apos;t collecting details yet. It goes live once the company is set up.
      </p>

      <section className="flex flex-col gap-4">
        <p className="eyebrow">Coming soon</p>
        <h1 className="font-display text-4xl leading-tight font-bold sm:text-5xl">
          {who === "trade" ? "More good jobs. Customers who pay." : "Trusted local trades, fair prices."}
        </h1>
        <p className="max-w-xl text-lg text-muted">
          {APP_NAME} is the UK trades app where trust works both ways. Customers see who does good work; tradespeople see who pays on time.
        </p>
      </section>

      <div className="flex gap-1 rounded-xl bg-gray-200 p-1" role="tablist" aria-label="I am">
        <button type="button" role="tab" aria-selected={who === "homeowner"} onClick={() => setWho("homeowner")} className={tab(who === "homeowner")}>
          I need work done
        </button>
        <button type="button" role="tab" aria-selected={who === "trade"} onClick={() => setWho("trade")} className={tab(who === "trade")}>
          I&apos;m a tradesperson
        </button>
      </div>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {points.map(([title, text]) => (
          <li key={title} className="card flex flex-col gap-1">
            <span className="font-semibold">{title}</span>
            <span className="text-sm text-muted">{text}</span>
          </li>
        ))}
      </ul>

      {done ? (
        <div className="card flex flex-col gap-2 text-center">
          <p className="font-display text-2xl font-bold">You&apos;re on the list</p>
          <p className="text-muted">
            We&apos;ll email you when {APP_NAME} opens in your area{who === "trade" ? ", with your founding-member place" : ""}.
          </p>
        </div>
      ) : (
        <form
          key={who}
          className="card flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setDone(true);
          }}
        >
          <h2 className="h2">{who === "trade" ? "Claim a founding-member place" : "Get early access"}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="label">Name</label>
              <input id="name" name="name" required maxLength={120} autoComplete="name" className="input" />
            </div>
            <div>
              <label htmlFor="email" className="label">Email</label>
              <input id="email" name="email" type="email" required autoComplete="email" className="input" />
            </div>
            <div>
              <label htmlFor="postcode" className="label">Postcode</label>
              <input id="postcode" name="postcode" required maxLength={10} autoComplete="postal-code" className="input uppercase" />
            </div>
            {who === "trade" ? (
              <div>
                <label htmlFor="trade" className="label">Trade</label>
                <select id="trade" name="trade" required defaultValue="" className="input">
                  <option value="" disabled>Choose your trade</option>
                  {TRADES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="need" className="label">What do you need doing? <span className="font-normal text-muted">(optional)</span></label>
                <input id="need" name="need" maxLength={200} className="input" placeholder="e.g. new boiler, garden fence" />
              </div>
            )}
          </div>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 accent-brand" />
            <span>
              Email me about the launch. We only use your details for this, and you can unsubscribe at any time. See our privacy notice.
            </span>
          </label>
          <button className="btn-primary w-full">{who === "trade" ? "Claim my place" : "Join the waiting list"}</button>
        </form>
      )}

      <p className="text-center text-sm text-muted">
        Want to look around first? <Link href="/" className="font-semibold text-brand">Try the demo</Link>
      </p>
    </div>
  );
}
