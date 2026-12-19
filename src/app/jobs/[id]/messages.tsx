"use client";

import { useState } from "react";
import { displayName, sendMessage } from "@/lib/demo/store";
import type { DemoData } from "@/lib/demo/seed";
import { timeAgo } from "@/lib/format";
import type { Job, Profile } from "@/lib/types";

/** Customer ↔ tradesperson chat for one job. Customers get one thread per trader. */
export function Messages({ d, me, job, initialThread }: { d: DemoData; me: Profile; job: Job; initialThread: string | null }) {
  const isCustomer = me.id === job.customer_id;
  const isAdmin = me.role === "admin";
  const accepted = d.quotes.find((q) => q.id === job.accepted_quote_id);

  // Who can talk: while open, any trader who quoted (or is asking first); afterwards, only the chosen trader.
  const traderIds = isAdmin
    ? [...new Set(d.messages.filter((m) => m.job_id === job.id).map((m) => m.trader_id))]
    : isCustomer
    ? job.status === "open"
      ? [...new Set([...d.quotes.filter((q) => q.job_id === job.id && q.status === "pending").map((q) => q.trader_id), ...d.messages.filter((m) => m.job_id === job.id).map((m) => m.trader_id)])]
      : accepted
        ? [accepted.trader_id]
        : []
    : job.status === "open" || accepted?.trader_id === me.id
      ? [me.id]
      : [];

  const [picked, setPicked] = useState<string | null>(initialThread);
  const threadId = picked && traderIds.includes(picked) ? picked : traderIds[0];
  if (!threadId || (job.status === "cancelled" && !isAdmin)) return null;

  const thread = d.messages.filter((m) => m.job_id === job.id && m.trader_id === threadId);
  const other = isCustomer || isAdmin ? d.profiles.find((p) => p.id === threadId)! : d.profiles.find((p) => p.id === job.customer_id)!;

  return (
    <section id="messages" className="card flex scroll-mt-4 flex-col gap-3">
      <h2 className="h2">Messages</h2>
      {(isCustomer || isAdmin) && traderIds.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Conversations">
          {traderIds.map((id) => {
            const t = d.profiles.find((p) => p.id === id)!;
            const active = id === threadId;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPicked(id)}
                className={`min-h-10 rounded-full px-3 text-sm font-semibold ${active ? "border-2 border-brand bg-brand-soft text-brand" : "border border-gray-300 bg-white"}`}
              >
                {displayName(t)}
              </button>
            );
          })}
        </div>
      )}
      <p className="text-sm text-muted">
        {isAdmin ? "Customer and " : "Talking to "}
        <b className="text-ink">{displayName(other)}</b>
        {isAdmin && " (read only)"}
      </p>
      <ol className="flex max-h-80 flex-col gap-2 overflow-y-auto" aria-live="polite">
        {thread.length === 0 && <li className="text-sm text-muted">No messages yet. Ask anything about the job.</li>}
        {thread.map((m) => {
          const mine = isAdmin ? m.sender_id === job.customer_id : m.sender_id === me.id;
          const who = isAdmin ? displayName(d.profiles.find((p) => p.id === m.sender_id)!) : mine ? "You" : displayName(other);
          return (
            <li key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              <span className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${mine ? "bg-brand text-white" : "bg-gray-100"}`}>{m.body}</span>
              <span className="mt-0.5 text-xs text-muted">{who} · {timeAgo(m.created_at)}</span>
            </li>
          );
        })}
      </ol>
      {!isAdmin && (
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem("body") as HTMLInputElement;
          sendMessage(job.id, threadId, me.id, input.value);
          input.value = "";
        }}
      >
        <label htmlFor="msg-body" className="sr-only">Message</label>
        <input id="msg-body" name="body" required maxLength={2000} autoComplete="off" className="input" placeholder="Write a message…" />
        <button className="btn-primary">Send</button>
      </form>
      )}
      {!isAdmin && <p className="text-xs text-muted">Keep payments in the app so you&apos;re covered if something goes wrong.</p>}
    </section>
  );
}
