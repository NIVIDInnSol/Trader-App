"use client";

import Link from "next/link";
import { WithMe } from "@/components/demo";
import { Empty } from "@/components/ui";
import { APP_NAME } from "@/lib/config";
import { timeAgo } from "@/lib/format";

/** Demo only: the emails the app would have sent to this account. */
export default function EmailsPage() {
  return (
    <WithMe>
      {(d, me) => {
        const items = d.emails.filter((e) => e.user_id === me.id);
        return (
          <div className="flex flex-col gap-5">
            <div>
              <p className="eyebrow">Demo</p>
              <h1 className="h1">Emails</h1>
              <p className="mt-1 text-muted">
                In the live app these go to {me.email ?? "the account's email address"}. In the demo, nothing is sent; they&apos;re shown here instead.
              </p>
            </div>
            {items.length === 0 ? (
              <Empty>No emails yet. Quotes, invoices, reminders, messages and check results all send one.</Empty>
            ) : (
              <ul className="flex flex-col gap-3">
                {items.map((e) => (
                  <li key={e.id} className="card flex flex-col gap-2">
                    <p className="text-xs text-muted">
                      From {APP_NAME} &lt;hello@{APP_NAME.toLowerCase()}.co.uk&gt; · {timeAgo(e.created_at)}
                    </p>
                    <p className="font-semibold">{e.subject}</p>
                    {e.body !== e.subject && <p className="text-sm">{e.body}</p>}
                    {e.link && (
                      <div>
                        <Link href={e.link} className="btn-secondary">Open in {APP_NAME}</Link>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      }}
    </WithMe>
  );
}
