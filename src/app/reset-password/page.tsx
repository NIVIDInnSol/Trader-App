"use client";

import { useState } from "react";
import Link from "next/link";
import { Notice } from "@/components/ui";

export default function ResetPasswordPage() {
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  return (
    <div className="mx-auto flex max-w-md flex-col gap-5">
      <h1 className="h1">Choose a new password</h1>
      {done ? (
        <>
          <Notice message="Password changed. You can log in with your new password." />
          <Link href="/login" className="btn-primary">Log in</Link>
        </>
      ) : (
        <form
          className="card flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const a = String(f.get("password") ?? "");
            if (a.length < 8) return setError("Password must be at least 8 characters.");
            if (a !== f.get("confirm")) return setError("The two passwords don't match.");
            setDone(true); // demo: there are no real passwords to change
          }}
        >
          <Notice error={error} />
          <div>
            <label htmlFor="password" className="label">New password</label>
            <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </div>
          <div>
            <label htmlFor="confirm" className="label">Type it again</label>
            <input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </div>
          <button className="btn-primary w-full">Save password</button>
        </form>
      )}
    </div>
  );
}
