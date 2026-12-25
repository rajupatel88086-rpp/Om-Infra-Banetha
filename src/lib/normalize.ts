import { DEFAULT_RATES, MONTHS, MONTH_KEYS, pad2 } from "./months";
import type {
  AppState,
  MonthData,
  MonthFinance,
  MonthRates,
  Person,
  PersonType,
} from "./types";

function obj(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function toNum(value: unknown, fallback = 0): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function nonNeg(value: unknown, fallback = 0): number {
  return Math.max(0, toNum(value, fallback));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

const TYPES: PersonType[] = ["COMPANY", "BAHAR", "SIR_EXTRA"];

export function createBlankMonth(): MonthData {
  return {
    attendance: {},
    paid: {},
    rates: { ...DEFAULT_RATES },
    finance: { companyReceived: 0, cookGiven: 0, cookReturned: 0, rationExpense: null },
  };
}

export function createBlankState(): AppState {
  const months: Record<string, MonthData> = {};
  for (const key of MONTH_KEYS) months[key] = createBlankMonth();
  return {
    version: 1,
    demo: false,
    people: [],
    companyRate: 60,
    openingCash: 0,
    sirExtraPaidByCompany: false,
    months,
  };
}

/** Accepts any unknown value (file import, API body) and returns a safe, complete state. */
export function normalizeState(input: unknown): AppState {
  const blank = createBlankState();
  const src = obj(input);
  if (Object.keys(src).length === 0) return blank;

  const peopleIn = Array.isArray(src.people) ? src.people : [];
  const seen = new Set<string>();
  const people: Person[] = [];

  peopleIn.forEach((raw, idx) => {
    const r = obj(raw);
    if (Object.keys(r).length === 0) return;
    const name =
      typeof r.name === "string" && r.name.trim()
        ? r.name.trim().slice(0, 80)
        : `Khane wala ${idx + 1}`;
    const rawType = typeof r.type === "string" ? r.type.toUpperCase() : "";
    const type: PersonType = TYPES.includes(rawType as PersonType)
      ? (rawType as PersonType)
      : "COMPANY";
    let id =
      typeof r.id === "string" && r.id.trim()
        ? r.id.trim().slice(0, 80)
        : `p_${idx + 1}_${Math.random().toString(36).slice(2, 8)}`;
    while (seen.has(id)) id = `${id}_${Math.random().toString(36).slice(2, 5)}`;
    seen.add(id);
    people.push({ id, name, type, active: r.active !== false });
  });

  const out: AppState = {
    version: 1,
    demo: src.demo === true,
    people,
    companyRate: clamp(nonNeg(src.companyRate, 60), 0, 1e9),
    openingCash: clamp(toNum(src.openingCash, 0), -1e12, 1e12),
    sirExtraPaidByCompany: src.sirExtraPaidByCompany === true,
    months: {},
  };

  const monthsSrc = obj(src.months);
  for (const info of MONTHS) {
    const mSrc = obj(monthsSrc[info.key]);

    const attSrc = obj(mSrc.attendance);
    const attendance: Record<string, Record<string, number>> = {};
    for (const p of people) {
      const rowSrc = obj(attSrc[p.id]);
      const row: Record<string, number> = {};
      for (let d = 1; d <= info.days; d++) {
        const k = pad2(d);
        const qty = Math.floor(nonNeg(rowSrc[k], 0));
        if (qty > 0) row[k] = clamp(qty, 0, 99);
      }
      if (Object.keys(row).length > 0) attendance[p.id] = row;
    }

    const paidSrc = obj(mSrc.paid);
    const paid: Record<string, number> = {};
    for (const p of people) {
      const value = nonNeg(paidSrc[p.id], 0);
      if (value > 0) paid[p.id] = clamp(value, 0, 1e12);
    }

    const ratesSrc = obj(mSrc.rates);
    const rates: MonthRates = {
      bahar: clamp(nonNeg(ratesSrc.bahar, DEFAULT_RATES.bahar), 0, 1e6),
      sirExtra: clamp(nonNeg(ratesSrc.sirExtra, DEFAULT_RATES.sirExtra), 0, 1e6),
    };

    const finSrc = obj(mSrc.finance);
    const rationRaw = finSrc.rationExpense;
    const rationExpense =
      rationRaw === null || rationRaw === undefined || rationRaw === ""
        ? null
        : clamp(nonNeg(rationRaw, 0), 0, 1e12);
    const finance: MonthFinance = {
      companyReceived: clamp(nonNeg(finSrc.companyReceived, 0), 0, 1e12),
      cookGiven: clamp(nonNeg(finSrc.cookGiven, 0), 0, 1e12),
      cookReturned: clamp(nonNeg(finSrc.cookReturned, 0), 0, 1e12),
      rationExpense,
    };

    out.months[info.key] = { attendance, paid, rates, finance };
  }

  return out;
}
