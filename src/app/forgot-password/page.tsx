"use client";

import { useState } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/lib/demo/store";
import { Notice } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  return (
    <div className="mx-auto flex max-w-md flex-col gap-5">
      <h1 className="h1">Reset your password</h1>
      {sent ? (
        <>
          <Notice message="If that email belongs to an account, we've sent a link to reset the password. It expires in 1 hour." />
          <p className="text-sm text-muted">
            Demo: log in as the account you created (top bar) and open <b>Emails</b> to see the reset email.
          </p>
        </>
      ) : (
        <form
          className="card flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            requestPasswordReset(String(new FormData(e.currentTarget).get("email") ?? ""));
            setSent(true);
          }}
        >
          <p className="text-sm text-muted">Enter the email you signed up with and we&apos;ll send you a link.</p>
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" />
          </div>
          <button className="btn-primary w-full">Send reset link</button>
        </form>
      )}
      <p className="text-center text-sm text-muted">
        <Link href="/login" className="font-semibold text-brand">Back to log in</Link>
      </p>
    </div>
  );
}
