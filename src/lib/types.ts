export type Role = "customer" | "trader" | "admin";
export type JobStatus = "open" | "assigned" | "invoiced" | "paid" | "cancelled";
export type QuoteStatus = "pending" | "accepted" | "declined" | "withdrawn";
export type InvoiceStatus = "unpaid" | "cash_pending" | "paid";
export type PaymentMethod = "card" | "bank_transfer" | "cash";

export type Profile = {
  id: string;
  role: Role;
  full_name: string;
  postcode: string | null;
  trade: string | null;
  business_name: string | null;
  bio: string | null;
  created_at: string;
  /** Demo only: reputation history for sample accounts, added to real activity. */
  history?: { rating: number; reviews: number; jobs: number; onTime: number; late: number };
  /** Demo only: sample accounts that reply automatically. */
  bot?: boolean;
  email?: string;
};

export type Job = {
  id: string;
  customer_id: string;
  title: string;
  description: string;
  trade: string;
  postcode: string;
  timing: string;
  status: JobStatus;
  accepted_quote_id: string | null;
  /** Photos the customer added (resized images). */
  photos?: string[];
  created_at: string;
};

export type Quote = {
  id: string;
  job_id: string;
  trader_id: string;
  amount_pence: number;
  message: string | null;
  earliest_start: string | null;
  status: QuoteStatus;
  created_at: string;
};

export type Invoice = {
  id: string;
  job_id: string;
  trader_id: string;
  customer_id: string;
  description: string;
  net_pence: number;
  vat_pence: number;
  total_pence: number;
  due_date: string;
  status: InvoiceStatus;
  payment_method: PaymentMethod | null;
  paid_at: string | null;
  last_reminder_at: string | null;
  created_at: string;
};

export type Review = {
  id: string;
  job_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  /** Reported as unfair; the Fixfare team decides whether to hide it. */
  flag?: { by: string; reason: string; created_at: string } | null;
  hidden?: boolean;
};

export type Stats = {
  profile_id: string;
  avg_rating: number | null;
  review_count: number;
  paid_jobs: number;
  paid_on_time: number;
  paid_late_or_overdue: number;
};

export type Notification = {
  id: string;
  user_id: string;
  message: string;
  link: string | null;
  read: boolean;
  created_at: string;
};

/** A conversation about one job between its customer and one tradesperson. */
export type Message = {
  id: string;
  job_id: string;
  trader_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

/** An email the app would send. The demo shows these on the Emails page instead of sending them. */
export type Email = {
  id: string;
  user_id: string;
  subject: string;
  body: string;
  link: string | null;
  created_at: string;
};

export type CheckKind = "id" | "insurance" | "company" | "trustmark" | "gas_safe" | "electrical" | "bwc";
export type CheckStatus = "pending" | "verified" | "rejected";

/** One trader check: what the trader told us, and what the Fixfare team found. */
export type Check = {
  id: string;
  trader_id: string;
  kind: CheckKind;
  /** Licence or company number, scheme name, insurance cover, etc. */
  reference: string;
  /** Name of the uploaded document, if any. */
  document: string | null;
  status: CheckStatus;
  note: string | null;
  submitted_at: string;
  checked_at: string | null;
};

export type DisputeStatus = "open" | "resolved";

export type Dispute = {
  id: string;
  job_id: string;
  raised_by: string;
  reason: string;
  details: string;
  status: DisputeStatus;
  resolution: string | null;
  created_at: string;
  resolved_at: string | null;
};
