const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

export function money(pence: number) {
  return gbp.format(pence / 100);
}

export function date(value: string | Date) {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
}

export function timeAgo(value: string) {
  const mins = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return date(value);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/** Parse "95", "95.50" or "£1,200" into pence; null if invalid. */
export function toPence(input: FormDataEntryValue | null): number | null {
  const n = Number(String(input ?? "").replace(/[£,\s]/g, ""));
  if (!Number.isFinite(n) || n <= 0 || n > 1_000_000) return null;
  return Math.round(n * 100);
}

/** "SE15 4QN" → "SE15"; "se15" → "SE15". */
export function outward(postcode: string | null | undefined) {
  return (postcode ?? "").trim().toUpperCase().split(/\s+/)[0] ?? "";
}

/** "SE15 4QN" → "SE" (the postcode area, roughly a town or part of a city). */
export function postcodeArea(postcode: string | null | undefined) {
  return /^[A-Z]+/.exec(outward(postcode))?.[0] ?? "";
}

/** Whether a job's postcode is within reach: same district, same area, or anywhere. */
export function near(jobPostcode: string, base: string | null | undefined, reach: "district" | "area" | "all") {
  if (reach === "all" || !base) return true;
  return reach === "district" ? outward(jobPostcode) === outward(base) : postcodeArea(jobPostcode) === postcodeArea(base);
}
