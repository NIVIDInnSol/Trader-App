"use client";

import { useState } from "react";
import Link from "next/link";
import { WithMe } from "@/components/demo";
import { CheckList } from "@/components/checks";
import { BackLink } from "@/components/ui";
import { checksFor, isVerified, latestChecks, type CheckInfo } from "@/lib/checks";
import { submitCheck } from "@/lib/demo/store";
import { APP_NAME } from "@/lib/config";
import { date } from "@/lib/format";
import type { Check, Profile } from "@/lib/types";

export default function VerificationPage() {
  return (
    <WithMe>
      {(d, me) => {
        if (me.role !== "trader") return <p className="card text-muted">Checks are for tradespeople.</p>;
        const latest = latestChecks(d.checks, me.id);
        const verified = isVerified(latest.filter((c) => c.status === "verified"));
        return (
          <div className="flex flex-col gap-5">
            <BackLink href={`/profile/${me.id}`}>My profile</BackLink>
            <div>
              <h1 className="h1">Your checks</h1>
              <p className="mt-1 text-muted">
                Customers see these next to every quote you send. Photo ID and insurance earn the <b>Verified</b> badge. Scheme
                registrations like TrustMark or Gas Safe show as extra lines, with a link to the official register.
              </p>
            </div>
            <div
              className={`rounded-xl p-3 text-sm font-semibold ${verified ? "bg-emerald-100 text-emerald-900" : "bg-warn-soft text-warn"}`}
            >
              {verified ? "✓ You're Verified. Customers see this on every quote." : "Not verified yet. Add your photo ID and insurance below."}
            </div>
            <section className="flex flex-col gap-2">
              <h2 className="h2">What customers see</h2>
              <CheckList checks={d.checks} traderId={me.id} />
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="h2">Add or update</h2>
              {checksFor(me.trade).map((info) => (
                <CheckRow key={info.kind} info={info} me={me} current={latest.find((c) => c.kind === info.kind)} />
              ))}
              <p className="text-sm text-muted">
                The {APP_NAME} team checks each one against the official register or document, usually within one working day.
              </p>
              <Link href="/jobs" className="btn-secondary">Done for now: find jobs</Link>
            </section>
          </div>
        );
      }}
    </WithMe>
  );
}

const STATUS = {
  pending: ["Being checked", "bg-amber-100 text-amber-900"],
  verified: ["Checked", "bg-emerald-100 text-emerald-900"],
  rejected: ["Couldn't confirm", "bg-warn-soft text-warn"],
} as const;

function CheckRow({ info, me, current }: { info: CheckInfo; me: Profile; current?: Check }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<string | null>(null);
  const formId = `check-${info.kind}`;
  return (
    <article className="card flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex-1">
          <h3 className="font-semibold">{info.title}</h3>
          <p className="text-sm text-muted">{info.ask}</p>
        </div>
        {current && <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[current.status][1]}`}>{STATUS[current.status][0]}</span>}
      </div>
      {current && (
        <p className="text-sm">
          {current.reference}
          {current.document && <span className="text-muted"> · {current.document}</span>}
          <span className="block text-xs text-muted">
            Sent {date(current.submitted_at)}
            {current.checked_at && ` · checked ${date(current.checked_at)}`}
            {current.note && ` · ${current.note}`}
          </span>
        </p>
      )}
      {current?.status === "pending" ? null : !open ? (
        <div>
          <button type="button" onClick={() => setOpen(true)} className="btn-secondary">
            {current ? "Update" : "Add"}
          </button>
        </div>
      ) : (
        <form
          className="flex flex-col gap-3 border-t border-line pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            const ref = String(new FormData(e.currentTarget).get("reference") ?? "").trim();
            if (info.document && !file) return alert("Please choose the document to upload.");
            submitCheck(me.id, info.kind, ref, file);
            setOpen(false);
            setFile(null);
          }}
        >
          <div>
            <label htmlFor={`${formId}-ref`} className="label">Details</label>
            <input id={`${formId}-ref`} name="reference" required maxLength={200} placeholder={info.placeholder} className="input" />
          </div>
          {info.document && (
            <div>
              <label htmlFor={`${formId}-doc`} className="label">Document</label>
              <input
                id={`${formId}-doc`}
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)}
                className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-xl file:border file:border-gray-300 file:bg-white file:px-4 file:font-semibold"
              />
              <p className="mt-1 text-xs text-muted">Photo or PDF. Only the {APP_NAME} team sees it. In this demo, the file isn&apos;t uploaded.</p>
            </div>
          )}
          <div className="flex gap-2">
            <button className="btn-primary">Send for checking</button>
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}
    </article>
  );
}
