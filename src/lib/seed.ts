import { computeYear } from "./calc";
import { weekdayOf } from "./months";
import { createBlankState } from "./normalize";
import type { AppState, PersonType } from "./types";

/** Small deterministic PRNG so the demo data is the same every time. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES: Array<{ name: string; type: PersonType }> = [
  { name: "Ramesh Patel", type: "COMPANY" },
  { name: "Suresh Kumar", type: "COMPANY" },
  { name: "Mahesh Yadav", type: "COMPANY" },
  { name: "Dinesh Sharma", type: "COMPANY" },
  { name: "Prakash Verma", type: "COMPANY" },
  { name: "Vikas Singh", type: "COMPANY" },
  { name: "Ajay Meena", type: "COMPANY" },
  { name: "Sunil Saini", type: "COMPANY" },
  { name: "Rajesh Gurjar", type: "COMPANY" },
  { name: "Amit Bairwa", type: "COMPANY" },
  { name: "Kailash Chand", type: "BAHAR" },
  { name: "Mohan Lal", type: "BAHAR" },
  { name: "Bhanwar Singh", type: "BAHAR" },
  { name: "Om Prakash", type: "BAHAR" },
  { name: "Rajveer Sir", type: "SIR_EXTRA" },
  { name: "Deepak Sir", type: "SIR_EXTRA" },
];

export const DEMO_THROUGH_DAY = 25;
export const DEMO_MONTH_KEY = "2026-12";

/**
 * Sample data for Dec 2026 (1–25 Dec), matching the workbook rates and layout.
 * It only exists so the charts and tables are not empty on first open.
 */
export function buildDemoState(): AppState {
  const state = createBlankState();
  const rng = mulberry32(20261225);

  state.demo = true;
  state.companyRate = 60;
  state.openingCash = 5000;
  state.sirExtraPaidByCompany = false;
  state.people = NAMES.map((n, i) => ({
    id: `p${String(i + 1).padStart(2, "0")}`,
    name: n.name,
    type: n.type,
    active: true,
  }));

  const dec = state.months[DEMO_MONTH_KEY];
  const info = {
    year: 2026,
    monthIndex: 11,
  } as const;

  for (let day = 1; day <= DEMO_THROUGH_DAY; day++) {
    const weekday = weekdayOf(
      { ...info, key: DEMO_MONTH_KEY, label: "", short: "", monthName: "", days: 31 },
      day,
    );
    const weekend = weekday === "Sat" || weekday === "Sun";
    const dayKey = String(day).padStart(2, "0");
    let dayTotal = 0;

    for (const p of state.people) {
      let prob = 0.3;
      if (p.type === "COMPANY") prob = weekend ? 0.68 : 0.9;
      else if (p.type === "BAHAR") prob = weekend ? 0.42 : 0.62;
      else prob = weekend ? 0.15 : 0.36;

      if (rng() < prob) {
        if (!dec.attendance[p.id]) dec.attendance[p.id] = {};
        dec.attendance[p.id][dayKey] = 1;
        dayTotal += 1;
      }
    }

    // Make sure every day in the sample has at least one thali.
    if (dayTotal === 0) {
      const first = state.people[0];
      if (!dec.attendance[first.id]) dec.attendance[first.id] = {};
      dec.attendance[first.id][dayKey] = 1;
    }
  }

  // Bills from the first pass (finance is still zero, so only thali and bills matter).
  const firstPass = computeYear(state).months[0];

  for (const p of firstPass.people) {
    if (!p.selfPay || p.bill <= 0) continue;
    if (rng() < 0.78) {
      const fraction = 0.35 + rng() * 0.65;
      const amount = Math.round((p.bill * fraction) / 10) * 10;
      dec.paid[p.id] = Math.min(amount, p.bill);
    }
  }

  dec.finance.companyReceived = Math.round((firstPass.companyBill * 0.74) / 500) * 500;
  dec.finance.cookGiven = Math.round((firstPass.kulThali * 30 * 1.08) / 500) * 500;
  dec.finance.cookReturned = 500;
  dec.finance.rationExpense = null;

  return state;
}
