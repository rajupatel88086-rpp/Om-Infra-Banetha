const inr0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function clean(n: number): number {
  return Number.isFinite(n) ? n : 0;
}

/** ₹1,23,456 — negative shown with a proper minus sign. */
export function money(value: number): string {
  const n = clean(value);
  const sign = n < 0 ? "−" : "";
  return `${sign}₹${inr0.format(Math.abs(Math.round(n)))}`;
}

/** ₹32.45 — for per-thali values. */
export function money2(value: number): string {
  const n = clean(value);
  const sign = n < 0 ? "−" : "";
  return `${sign}₹${inr2.format(Math.abs(n))}`;
}

export function num(value: number): string {
  return inr0.format(Math.round(clean(value)));
}

export function signedMoney(value: number): string {
  const n = clean(value);
  return `${n > 0 ? "+" : ""}${money(n)}`;
}

/** ₹1.2L / ₹45k for chart axes. */
export function compactMoney(value: number): string {
  const n = clean(value);
  const abs = Math.abs(n);
  const sign = n < 0 ? "−" : "";
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(1)}Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${sign}₹${Math.round(abs / 1000)}k`;
  return `${sign}₹${Math.round(abs)}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function pct(part: number, total: number): number {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}
