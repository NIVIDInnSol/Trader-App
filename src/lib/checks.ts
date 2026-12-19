import type { Check, CheckKind } from "@/lib/types";

// What we check about tradespeople, and where anyone can check it themselves.
// Wording matters: these schemes vet traders, not us, so we say "registered" and
// "checked on <date>", never "approved by" or "verified by" another body.

export type CheckInfo = {
  kind: CheckKind;
  /** Name shown to traders when they add the check. */
  title: string;
  /** What we ask the trader for. */
  ask: string;
  placeholder: string;
  /** Whether a document upload is part of this check. */
  document: boolean;
  /** Line shown to customers once verified. */
  shown: string;
  /** Short chip on quote cards. */
  chip: string;
  /** Who runs the register, shown under the line. */
  body: string | null;
  /** Public register anyone can search. */
  register: string | null;
  /** Only relevant for some trades. */
  trades?: string[];
};

export const CHECKS: CheckInfo[] = [
  {
    kind: "id",
    title: "Photo ID",
    ask: "Upload a passport or driving licence. We check the name matches your account.",
    placeholder: "e.g. UK passport",
    document: true,
    shown: "Photo ID checked",
    chip: "ID checked",
    body: null,
    register: null,
  },
  {
    kind: "insurance",
    title: "Public liability insurance",
    ask: "Upload your insurance certificate and tell us the cover and expiry date.",
    placeholder: "e.g. £2m cover, expires 31 May 2027",
    document: true,
    shown: "Insured",
    chip: "Insured",
    body: null,
    register: null,
  },
  {
    kind: "company",
    title: "Registered company",
    ask: "If you trade as a limited company, give your Companies House number. Sole traders can skip this.",
    placeholder: "e.g. 12345678",
    document: false,
    shown: "Registered company",
    chip: "Ltd company",
    body: "Companies House (UK government)",
    register: "https://find-and-update.company-information.service.gov.uk/",
  },
  {
    kind: "trustmark",
    title: "TrustMark",
    ask: "If you're TrustMark registered, give your TrustMark licence number.",
    placeholder: "e.g. TrustMark licence 1234567",
    document: false,
    shown: "TrustMark registered",
    chip: "TrustMark registered",
    body: "TrustMark, the government-endorsed quality scheme",
    register: "https://www.trustmark.org.uk/",
  },
  {
    kind: "gas_safe",
    title: "Gas Safe Register",
    ask: "Required by law for any gas work. Give your Gas Safe licence number.",
    placeholder: "e.g. 123456",
    document: false,
    shown: "Gas Safe registered",
    chip: "Gas Safe",
    body: "Gas Safe Register, the official gas register for the UK",
    register: "https://www.gassaferegister.co.uk/",
    trades: ["Heating & gas", "Plumbing"],
  },
  {
    kind: "electrical",
    title: "Electrical competent person scheme",
    ask: "NICEIC, NAPIT, ELECSA or similar. Give the scheme and your registration number.",
    placeholder: "e.g. NICEIC 123456",
    document: false,
    shown: "Registered electrician",
    chip: "Registered electrician",
    body: "A government-authorised competent person scheme",
    register: "https://www.electricalcompetentperson.co.uk/",
    trades: ["Electrical"],
  },
  {
    kind: "bwc",
    title: "Trading Standards (Buy With Confidence)",
    ask: "If your local council's Trading Standards team has approved you, give your member number.",
    placeholder: "e.g. member 4321",
    document: false,
    shown: "Trading Standards approved",
    chip: "Trading Standards approved",
    body: "Buy With Confidence, run by council Trading Standards teams",
    register: "https://www.buywithconfidence.gov.uk/",
  },
];

export const checkInfo = (kind: CheckKind) => CHECKS.find((c) => c.kind === kind)!;

/** Checks that apply to a trader: the general ones plus any for their trade. */
export const checksFor = (trade: string | null) => CHECKS.filter((c) => !c.trades || (trade != null && c.trades.includes(trade)));

/** "Verified by Fixfare" means we've seen their photo ID and their insurance. */
export function isVerified(checks: Check[]) {
  const ok = (k: CheckKind) => checks.some((c) => c.kind === k && c.status === "verified");
  return ok("id") && ok("insurance");
}

/** The latest submission for each kind. */
export function latestChecks(all: Check[], traderId: string) {
  const mine = all.filter((c) => c.trader_id === traderId).sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
  const out = new Map<CheckKind, Check>();
  for (const c of mine) if (!out.has(c.kind)) out.set(c.kind, c);
  return [...out.values()];
}
