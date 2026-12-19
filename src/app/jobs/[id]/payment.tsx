"use client";

import { useState } from "react";
import * as demo from "@/lib/demo/store";
import { money } from "@/lib/format";
import { Notice } from "@/components/ui";
import type { Invoice, PaymentMethod } from "@/lib/types";

// Test-mode checkout. It behaves like Stripe's test mode: 4242 4242 4242 4242 pays,
// 4000 0000 0000 0002 is declined. No real card details are sent anywhere.
const DECLINED = "4000000000000002";

function luhn(num: string) {
  let sum = 0;
  for (let i = 0; i < num.length; i++) {
    let n = Number(num[num.length - 1 - i]);
    if (i % 2 === 1) n = n * 2 > 9 ? n * 2 - 9 : n * 2;
    sum += n;
  }
  return sum % 10 === 0;
}

export function PayInvoice({ invoice }: { invoice: Invoice }) {
  const [method, setMethod] = useState<PaymentMethod>("card");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    if (method === "card") {
      const f = new FormData(e.currentTarget);
      const num = String(f.get("card") ?? "").replace(/\s/g, "");
      const exp = String(f.get("exp") ?? "").trim();
      const cvc = String(f.get("cvc") ?? "").trim();
      const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(exp);
      if (!/^\d{16}$/.test(num) || !luhn(num)) return setError("That card number isn't valid. In test mode, use 4242 4242 4242 4242.");
      if (!m || Number(m[1]) < 1 || Number(m[1]) > 12 || new Date(2000 + Number(m[2]), Number(m[1])) < new Date()) {
        return setError("Please enter a valid expiry date, like 12/28.");
      }
      if (!/^\d{3,4}$/.test(cvc)) return setError("Please enter the 3-digit security code from the back of the card.");
      setBusy(true);
      setTimeout(() => {
        setBusy(false);
        if (num === DECLINED) return setError("Your bank declined this payment. Try another card. (Test card: always declined.)");
        demo.payInvoice(invoice.id, "card");
      }, 1200);
      return;
    }
    demo.payInvoice(invoice.id, method);
  }

  const options: [PaymentMethod, string, string][] = [
    ["card", "Debit or credit card", "Visa, Mastercard, Amex"],
    ["bank_transfer", "Bank transfer", "Pay from your banking app (simulated)"],
    ["cash", "Cash", "Pay the trader in person; they confirm they received it"],
  ];

  return (
    <form className="card flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-2 font-semibold">How would you like to pay?</legend>
        {options.map(([value, label, hint]) => (
          <label key={value} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2 hover:bg-gray-50">
            <input
              type="radio"
              name="method"
              value={value}
              checked={method === value}
              onChange={() => {
                setMethod(value);
                setError(undefined);
              }}
              className="h-5 w-5 accent-brand"
            />
            <span>
              <span className="block font-medium">{label}</span>
              <span className="text-xs text-muted">{hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {method === "card" && (
        <div className="flex flex-col gap-3 rounded-xl border border-line p-3">
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
            Test mode: no real money moves. Use 4242 4242 4242 4242 to pay, or 4000 0000 0000 0002 to see a declined card.
          </p>
          <div>
            <label htmlFor="card" className="label">Card number</label>
            <input id="card" name="card" inputMode="numeric" autoComplete="cc-number" defaultValue="4242 4242 4242 4242" className="input tracking-wider" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="exp" className="label">Expiry (MM/YY)</label>
              <input id="exp" name="exp" inputMode="numeric" autoComplete="cc-exp" defaultValue="12/29" className="input" />
            </div>
            <div>
              <label htmlFor="cvc" className="label">Security code</label>
              <input id="cvc" name="cvc" inputMode="numeric" autoComplete="cc-csc" defaultValue="123" className="input" />
            </div>
          </div>
        </div>
      )}

      <Notice error={error} />
      <p className="text-xs text-muted">Paying by the due date keeps your Customer Trust rating high.</p>
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? "Processing…" : method === "cash" ? `I've paid ${money(invoice.total_pence)} in cash` : `Pay ${money(invoice.total_pence)}`}
      </button>
    </form>
  );
}
