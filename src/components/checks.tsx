import { APP_NAME } from "@/lib/config";
import { checkInfo, isVerified, latestChecks } from "@/lib/checks";
import { date } from "@/lib/format";
import type { Check } from "@/lib/types";

const tick = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

/** Small chips for quote cards and search results. */
export function CheckChips({ checks, traderId }: { checks: Check[]; traderId: string }) {
  const mine = latestChecks(checks, traderId).filter((c) => c.status === "verified");
  const verified = isVerified(mine);
  const schemes = mine.filter((c) => !["id", "insurance", "company"].includes(c.kind));
  if (!verified && schemes.length === 0) {
    return <span className="text-xs text-muted">Checks not completed yet</span>;
  }
  return (
    <span className="flex flex-wrap gap-1.5">
      {verified && (
        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">
          ✓ Verified
        </span>
      )}
      {schemes.map((c) => (
        <span key={c.id} className="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-dark">
          {checkInfo(c.kind).chip}
        </span>
      ))}
    </span>
  );
}

/** Full list for a trader's profile: what was checked, by whom, when, and where to see it. */
export function CheckList({ checks, traderId }: { checks: Check[]; traderId: string }) {
  const mine = latestChecks(checks, traderId).filter((c) => c.status === "verified");
  const byKind = new Map(mine.map((c) => [c.kind, c]));
  const verified = isVerified(mine);
  const idCheck = byKind.get("id");
  const ins = byKind.get("insurance");
  const others = mine.filter((c) => c.kind !== "id" && c.kind !== "insurance");

  if (mine.length === 0) {
    return (
      <p className="rounded-xl bg-gray-100 p-3 text-sm text-muted">
        This tradesperson hasn&apos;t completed their checks yet. Ask for proof of insurance before work starts.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2.5 rounded-xl border border-line p-3">
      {verified && idCheck && ins && (
        <li className="flex gap-2 text-sm text-emerald-900">
          {tick}
          <span>
            <b>Verified by {APP_NAME}</b>: photo ID and insurance checked
            <span className="block text-xs text-muted">
              {ins.reference} · last checked {date(ins.checked_at!)}
            </span>
          </span>
        </li>
      )}
      {!verified &&
        [idCheck, ins].filter(Boolean).map((c) => (
          <li key={c!.id} className="flex gap-2 text-sm text-emerald-900">
            {tick}
            <span>
              <b>{checkInfo(c!.kind).shown}</b>
              <span className="block text-xs text-muted">Checked {date(c!.checked_at!)}</span>
            </span>
          </li>
        ))}
      {others.map((c) => {
        const info = checkInfo(c.kind);
        return (
          <li key={c.id} className="flex gap-2 text-sm text-emerald-900">
            {tick}
            <span>
              <b>{info.shown}</b>
              <span className="text-ink"> · {c.reference}</span>
              <span className="block text-xs text-muted">
                {info.body ? `${info.body} · ` : ""}checked {date(c.checked_at!)}
                {info.register && (
                  <>
                    {" · "}
                    <a href={info.register} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline-offset-2 hover:underline">
                      check the register<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </>
                )}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
