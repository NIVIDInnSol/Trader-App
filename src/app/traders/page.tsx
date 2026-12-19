"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckChips } from "@/components/checks";
import { Avatar, Empty, TraderRating } from "@/components/ui";
import { isVerified, latestChecks } from "@/lib/checks";
import { TRADES } from "@/lib/config";
import { displayName, statsFor, useDemo } from "@/lib/demo/store";
import { postcodeArea } from "@/lib/format";

export default function TradersPage() {
  return (
    <Suspense>
      <Directory />
    </Suspense>
  );
}

function Directory() {
  const d = useDemo();
  const sp = useSearchParams();
  const router = useRouter();
  if (!d) return <p className="text-muted">Loading…</p>;

  const me = d.profiles.find((p) => p.id === d.meId);
  const trade = sp.get("trade") ?? "all";
  const where = (sp.get("where") ?? me?.postcode ?? "").trim().toUpperCase();
  const verifiedOnly = sp.get("verified") === "1";
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(sp.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/traders?${next.toString()}`);
  };

  const traders = d.profiles
    .filter((p) => p.role === "trader")
    .filter((p) => trade === "all" || p.trade === trade)
    .filter((p) => !where || postcodeArea(p.postcode) === postcodeArea(where))
    .filter((p) => !verifiedOnly || isVerified(latestChecks(d.checks, p.id).filter((c) => c.status === "verified")))
    .map((p) => ({ p, s: statsFor(d, p.id) }))
    .sort((a, b) => (b.s.avg_rating ?? 0) - (a.s.avg_rating ?? 0) || b.s.review_count - a.s.review_count);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="h1">Find a tradesperson</h1>
        <p className="mt-1 text-muted">Browse local trades, their ratings and checks. To get prices, post your job and they&apos;ll quote.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="trade" className="label">Trade</label>
          <select id="trade" value={trade} onChange={(e) => set("trade", e.target.value === "all" ? "" : e.target.value)} className="input">
            <option value="all">All trades</option>
            {TRADES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="where" className="label">Your postcode</label>
          <input id="where" defaultValue={where} onChange={(e) => set("where", e.target.value)} placeholder="e.g. SE15 4QN" className="input uppercase" />
        </div>
        <label className="flex min-h-11 items-center gap-3 self-end">
          <input type="checkbox" checked={verifiedOnly} onChange={(e) => set("verified", e.target.checked ? "1" : "")} className="h-5 w-5 accent-brand" />
          <span className="text-sm font-semibold">Verified only</span>
        </label>
      </div>
      {traders.length === 0 ? (
        <Empty>No tradespeople match yet. Try another trade or postcode, or post your job so new trades can find it.</Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {traders.map(({ p, s }) => (
            <li key={p.id}>
              <Link href={`/profile/${p.id}`} className="card flex items-start gap-3 hover:border-brand">
                <Avatar name={displayName(p)} />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-semibold">{displayName(p)}</span>
                  <span className="text-sm text-muted">
                    {p.trade}
                    {p.postcode ? ` · based in ${p.postcode}` : ""}
                  </span>
                  <TraderRating stats={s} />
                  <CheckChips checks={d.checks} traderId={p.id} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {(!me || me.role === "customer") && (
        <Link href={me ? "/jobs/new" : "/signup?role=customer"} className="btn-primary">
          Post a job and get quotes
        </Link>
      )}
    </div>
  );
}
