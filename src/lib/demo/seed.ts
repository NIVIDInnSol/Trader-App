import type { Check, CheckKind, Dispute, Email, Invoice, Job, Message, Notification, Profile, Quote, Review } from "@/lib/types";

export type DemoData = {
  version: number;
  meId: string | null;
  profiles: Profile[];
  jobs: Job[];
  quotes: Quote[];
  invoices: Invoice[];
  reviews: Review[];
  notifications: Notification[];
  messages: Message[];
  emails: Email[];
  checks: Check[];
  disputes: Dispute[];
};

export const DEMO_VERSION = 2;

const ago = (days: number, hours = 0) => new Date(Date.now() - (days * 24 + hours) * 3600_000).toISOString();
const inDays = (days: number) => new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10);

const person = (p: Partial<Profile> & Pick<Profile, "id" | "role" | "full_name">): Profile => ({
  postcode: null,
  trade: null,
  business_name: null,
  bio: null,
  created_at: ago(400),
  bot: true,
  ...p,
});

// Sample accounts. IDs are readable so the demo is easy to follow.
export function seed(): DemoData {
  const profiles: Profile[] = [
    person({
      id: "c-sarah", role: "customer", full_name: "Sarah Mitchell", postcode: "SE15 4QN",
      bio: "Homeowner in Peckham. Clear briefs and easy access.",
      history: { rating: 4.9, reviews: 8, jobs: 8, onTime: 8, late: 0 },
    }),
    person({
      id: "c-james", role: "customer", full_name: "James Kahn", postcode: "SE15 3AB",
      history: { rating: 4.6, reviews: 5, jobs: 6, onTime: 6, late: 0 },
    }),
    person({
      id: "c-alex", role: "customer", full_name: "Alex Reed", postcode: "SE5 8RS",
      history: { rating: 2.8, reviews: 4, jobs: 5, onTime: 3, late: 2 },
    }),
    person({
      id: "t-dan", role: "trader", full_name: "Dan Okafor", business_name: "Dan Okafor Plumbing",
      trade: "Plumbing", postcode: "SE15",
      bio: "Plumber with 12 years' experience. Fully insured (£2m public liability), DBS checked. Leaks, taps, toilets, radiators and bathroom installs.",
      history: { rating: 4.9, reviews: 212, jobs: 340, onTime: 0, late: 0 },
    }),
    person({
      id: "t-priya", role: "trader", full_name: "Priya Shah", business_name: "Priya Shah Plumbing & Heating",
      trade: "Plumbing", postcode: "SE22",
      bio: "Gas Safe registered engineer. Boilers, heating and plumbing.",
      history: { rating: 5.0, reviews: 41, jobs: 52, onTime: 0, late: 0 },
    }),
    person({
      id: "t-hughes", role: "trader", full_name: "Mark Hughes", business_name: "Hughes & Son",
      trade: "Handyman", postcode: "SE4",
      bio: "Family handyman business. Shelves, flat-pack, small repairs, plumbing odd jobs.",
      history: { rating: 4.7, reviews: 88, jobs: 130, onTime: 0, late: 0 },
    }),
    person({
      id: "t-ella", role: "trader", full_name: "Ella Brooks", business_name: "Brooks Electrical",
      trade: "Electrical", postcode: "SE15",
      bio: "NICEIC approved electrician. Sockets, lighting, rewires, EV chargers.",
      history: { rating: 4.8, reviews: 63, jobs: 97, onTime: 0, late: 0 },
    }),
    person({
      id: "t-quickfix", role: "trader", full_name: "Tom Quinn", business_name: "Quickfix Handyman",
      trade: "Handyman", postcode: "SE14", created_at: ago(30),
      history: { rating: 4.1, reviews: 19, jobs: 23, onTime: 0, late: 0 },
    }),
    person({
      id: "a-team", role: "admin", full_name: "Fixfare team", bot: false,
      bio: "Checks tradespeople, handles reported problems and reviews.",
    }),
  ];

  const jobs: Job[] = [
    {
      id: "j-tap", customer_id: "c-sarah", title: "Replace leaking kitchen mixer tap",
      description: "Tap drips constantly and the base is loose. I've already bought a replacement tap.",
      trade: "Plumbing", postcode: "SE15 4QN", timing: "Within a week", status: "open",
      accepted_quote_id: null, created_at: ago(0, 5),
    },
    {
      id: "j-radiator", customer_id: "c-james", title: "Radiator not heating upstairs",
      description: "Back bedroom radiator stays cold even after bleeding it. Combi boiler, about 6 years old.",
      trade: "Plumbing", postcode: "SE15 3AB", timing: "Urgent (48 hours)", status: "open",
      accepted_quote_id: null, created_at: ago(0, 2),
    },
    {
      id: "j-fan", customer_id: "c-alex", title: "Fit new bathroom extractor fan",
      description: "Old fan is broken. New fan bought, needs fitting to the existing wiring.",
      trade: "Electrical", postcode: "SE5 8RS", timing: "Flexible", status: "open",
      accepted_quote_id: null, created_at: ago(1),
    },
    {
      id: "j-shelves", customer_id: "c-sarah", title: "Put up three floating shelves",
      description: "Living room, plasterboard wall. Shelves and fixings supplied.",
      trade: "Handyman", postcode: "SE15 4QN", timing: "Flexible", status: "open",
      accepted_quote_id: null, created_at: ago(2),
    },
  ];

  const quotes: Quote[] = [
    { id: "q-tap-dan", job_id: "j-tap", trader_id: "t-dan", amount_pence: 9500, message: "Includes fitting your tap and two new isolation valves. About 1.5 hours.", earliest_start: inDays(2), status: "pending", created_at: ago(0, 4) },
    { id: "q-tap-hughes", job_id: "j-tap", trader_id: "t-hughes", amount_pence: 8500, message: "Can do Thursday morning.", earliest_start: inDays(4), status: "pending", created_at: ago(0, 3) },
    { id: "q-tap-priya", job_id: "j-tap", trader_id: "t-priya", amount_pence: 12000, message: "Will also check your water pressure and stopcock.", earliest_start: inDays(1), status: "pending", created_at: ago(0, 2) },
    { id: "q-tap-quick", job_id: "j-tap", trader_id: "t-quickfix", amount_pence: 7000, message: null, earliest_start: inDays(3), status: "pending", created_at: ago(0, 1) },
    { id: "q-shelves-hughes", job_id: "j-shelves", trader_id: "t-hughes", amount_pence: 6000, message: "Will use heavy-duty plasterboard fixings.", earliest_start: inDays(5), status: "pending", created_at: ago(1) },
  ];

  const reviews: Review[] = [
    { id: "r1", job_id: "old-1", reviewer_id: "c-james", reviewee_id: "t-dan", rating: 5, comment: "Fixed a burst pipe the same evening. Tidy, fair price, invoice in the app straight away.", created_at: ago(14) },
    { id: "r2", job_id: "old-2", reviewer_id: "c-sarah", reviewee_id: "t-dan", rating: 5, comment: "Replaced our bathroom basin and taps. Turned up exactly when he said.", created_at: ago(35) },
    { id: "r3", job_id: "old-3", reviewer_id: "t-ella", reviewee_id: "c-sarah", rating: 5, comment: "Clear brief, easy access, paid the same day. Would happily work for her again.", created_at: ago(20) },
    { id: "r4", job_id: "old-4", reviewer_id: "t-hughes", reviewee_id: "c-alex", rating: 2, comment: "Job changed on the day and the invoice was paid 3 weeks late.", created_at: ago(40) },
    { id: "r5", job_id: "old-5", reviewer_id: "c-alex", reviewee_id: "t-hughes", rating: 5, comment: "Quick and friendly.", created_at: ago(41) },
    { id: "r6", job_id: "old-6", reviewer_id: "c-james", reviewee_id: "t-priya", rating: 5, comment: "Diagnosed our boiler fault in 20 minutes. Excellent.", created_at: ago(9) },
    { id: "r7", job_id: "old-7", reviewer_id: "c-sarah", reviewee_id: "t-ella", rating: 5, comment: "New outdoor lights, neat job and certificate emailed the same day.", created_at: ago(20) },
    { id: "r8", job_id: "old-8", reviewer_id: "c-james", reviewee_id: "t-quickfix", rating: 4, comment: "Got the job done, a bit late arriving.", created_at: ago(12) },
  ];
  // Alex disputes the review about late payment, so the team has something to look at.
  reviews[3]!.flag = { by: "c-alex", reason: "The trader changed the job on the day. I paid once the extra work was agreed.", created_at: ago(2) };

  const check = (trader_id: string, kind: CheckKind, reference: string, days: number, status: Check["status"] = "verified", document: string | null = null): Check => ({
    id: `k-${trader_id}-${kind}`, trader_id, kind, reference, document, status, note: null,
    submitted_at: ago(days + 1), checked_at: status === "pending" ? null : ago(days),
  });
  const checks: Check[] = [
    check("t-dan", "id", "UK passport", 300, "verified", "passport.jpg"),
    check("t-dan", "insurance", "£2m public liability, expires 31 May 2027", 40, "verified", "insurance-2026.pdf"),
    check("t-dan", "company", "Dan Okafor Plumbing Ltd · 10456789", 300),
    check("t-dan", "trustmark", "TrustMark licence 2087341", 60),
    check("t-priya", "id", "UK driving licence", 200, "verified", "licence.jpg"),
    check("t-priya", "insurance", "£5m public liability, expires 1 Feb 2027", 80, "verified", "policy.pdf"),
    check("t-priya", "gas_safe", "Gas Safe licence 612904", 30),
    check("t-priya", "trustmark", "TrustMark licence 2211876", 90),
    check("t-hughes", "id", "UK passport", 380, "verified", "passport.png"),
    check("t-hughes", "insurance", "£1m public liability, expires 12 Oct 2027", 20, "verified", "hughes-insurance.pdf"),
    check("t-hughes", "company", "Hughes & Son Ltd · 08812345", 380),
    check("t-hughes", "bwc", "Buy With Confidence member 4417", 120),
    check("t-ella", "id", "UK passport", 250, "verified", "passport.jpg"),
    check("t-ella", "insurance", "£2m public liability, expires 3 Mar 2027", 60, "verified", "certificate.pdf"),
    check("t-ella", "electrical", "NICEIC 604411", 60),
    check("t-quickfix", "id", "UK driving licence", 28, "verified", "licence.jpg"),
    check("t-quickfix", "insurance", "£1m public liability, expires 30 Nov 2027", 0, "pending", "quickfix-insurance.pdf"),
  ];

  const messages: Message[] = [
    { id: "m1", job_id: "j-tap", trader_id: "t-dan", sender_id: "t-dan", body: "Hi Sarah, is the stopcock easy to get to? Usually under the sink.", created_at: ago(0, 4) },
    { id: "m2", job_id: "j-tap", trader_id: "t-dan", sender_id: "c-sarah", body: "Yes, it's under the sink and works fine.", created_at: ago(0, 3) },
  ];

  return {
    version: DEMO_VERSION, meId: null, profiles, jobs, quotes, invoices: [], reviews, notifications: [],
    messages, emails: [], checks, disputes: [],
  };
}
