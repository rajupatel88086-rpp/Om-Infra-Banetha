import { MONTHS, dayKeys, type MonthInfo } from "./months";
import type { AppState, MonthData, Person, PersonType } from "./types";

export interface PersonMonthCalc {
  id: string;
  name: string;
  type: PersonType;
  active: boolean;
  thali: number;
  rate: number;
  bill: number;
  prevDue: number;
  paid: number;
  due: number;
  selfPay: boolean;
}

export interface DayTotal {
  day: number;
  dayKey: string;
  company: number;
  bahar: number;
  sirExtra: number;
  total: number;
}

export interface MonthCalc {
  key: string;
  label: string;
  info: MonthInfo;
  month: MonthData;
  people: PersonMonthCalc[];
  dayTotals: DayTotal[];
  companyThali: number;
  baharThali: number;
  sirExtraThali: number;
  kulThali: number;
  companyRate: number;
  companyBill: number;
  companyReceived: number;
  prevCompanyPending: number;
  companyPending: number;
  extraReceived: number;
  prevCash: number;
  cookGiven: number;
  cookReturned: number;
  rationAuto: boolean;
  rationExpense: number;
  perThali: number;
  remainingCash: number;
  cookHas: number;
  prevCookHas: number;
  receivable: number;
  totalDue: number;
  hasData: boolean;
}

export interface YearTotal {
  companyThali: number;
  baharThali: number;
  sirExtraThali: number;
  kulThali: number;
  prevCash: number;
  companyReceived: number;
  extraReceived: number;
  cookGiven: number;
  cookReturned: number;
  remainingCash: number;
  receivable: number;
  rationExpense: number;
  perThali: number;
  cookHas: number;
  companyPending: number;
  companyBill: number;
}

export interface YearCalc {
  months: MonthCalc[];
  total: YearTotal;
}

/** Bahar always pays; Sir Extra pays unless the company covers it. */
export function isSelfPay(state: AppState, person: Person): boolean {
  if (person.type === "BAHAR") return true;
  if (person.type === "SIR_EXTRA") return !state.sirExtraPaidByCompany;
  return false;
}

export function rateFor(state: AppState, month: MonthData, person: Person): number {
  if (person.type === "COMPANY") return state.companyRate;
  if (person.type === "BAHAR") return month.rates.bahar;
  return state.sirExtraPaidByCompany ? state.companyRate : month.rates.sirExtra;
}

export function personThali(month: MonthData, personId: string): number {
  const row = month.attendance[personId];
  if (!row) return 0;
  let sum = 0;
  for (const value of Object.values(row)) sum += Number(value) || 0;
  return sum;
}

export function computeYear(state: AppState): YearCalc {
  const dueByPerson: Record<string, number> = {};
  const months: MonthCalc[] = [];

  let prevCash = state.openingCash;
  let prevCookHas = 0;
  let prevCompanyPending = 0;

  for (const info of MONTHS) {
    const month = state.months[info.key];
    if (!month) continue;
    const keys = dayKeys(info);

    const people: PersonMonthCalc[] = state.people.map((p) => {
      const selfPay = isSelfPay(state, p);
      const thali = personThali(month, p.id);
      const rate = rateFor(state, month, p);
      const bill = thali * rate;
      const prevDue = dueByPerson[p.id] ?? 0;
      const paidRaw = Number(month.paid[p.id] ?? 0);
      const paid = selfPay ? (Number.isFinite(paidRaw) ? Math.max(0, paidRaw) : 0) : 0;
      const due = prevDue + bill - paid;
      return { id: p.id, name: p.name, type: p.type, active: p.active, thali, rate, bill, prevDue, paid, due, selfPay };
    });

    const totalsByDay = new Map<string, DayTotal>();
    for (const key of keys) {
      totalsByDay.set(key, {
        day: Number(key),
        dayKey: key,
        company: 0,
        bahar: 0,
        sirExtra: 0,
        total: 0,
      });
    }
    for (const p of state.people) {
      const row = month.attendance[p.id];
      if (!row) continue;
      for (const key of keys) {
        const qty = Number(row[key] ?? 0);
        if (!qty) continue;
        const t = totalsByDay.get(key);
        if (!t) continue;
        if (p.type === "COMPANY") t.company += qty;
        else if (p.type === "BAHAR") t.bahar += qty;
        else t.sirExtra += qty;
        t.total += qty;
      }
    }
    const dayTotals = keys.map((k) => totalsByDay.get(k)!);

    const companyThali = dayTotals.reduce((a, d) => a + d.company, 0);
    const baharThali = dayTotals.reduce((a, d) => a + d.bahar, 0);
    const sirExtraThali = dayTotals.reduce((a, d) => a + d.sirExtra, 0);
    const kulThali = companyThali + baharThali + sirExtraThali;

    const companyBill =
      (companyThali + (state.sirExtraPaidByCompany ? sirExtraThali : 0)) * state.companyRate;
    const finance = month.finance;
    const companyReceived = Math.max(0, Number(finance.companyReceived) || 0);
    const cookGiven = Math.max(0, Number(finance.cookGiven) || 0);
    const cookReturned = Math.max(0, Number(finance.cookReturned) || 0);
    const companyPending = prevCompanyPending + companyBill - companyReceived;

    const extraReceived = people.reduce((a, p) => a + (p.selfPay ? p.paid : 0), 0);
    const rationAuto = finance.rationExpense == null;
    const rationExpense = rationAuto
      ? cookGiven - cookReturned
      : Math.max(0, Number(finance.rationExpense) || 0);
    const perThali = kulThali > 0 ? rationExpense / kulThali : 0;
    const remainingCash = prevCash + companyReceived + extraReceived - cookGiven + cookReturned;
    const cookHas = prevCookHas + cookGiven - rationExpense - cookReturned;
    const receivable = people.reduce((a, p) => a + (p.selfPay && p.due > 0 ? p.due : 0), 0);
    const totalDue = people.reduce((a, p) => a + p.due, 0);

    const hasData =
      kulThali > 0 ||
      extraReceived > 0 ||
      companyReceived > 0 ||
      cookGiven > 0 ||
      cookReturned > 0 ||
      Math.abs(prevCash) > 0 ||
      Math.abs(prevCookHas) > 0 ||
      Math.abs(prevCompanyPending) > 0;
    // First month always counts as part of the year.
    const isOpeningMonth = info.key === MONTHS[0].key;

    const calc: MonthCalc = {
      key: info.key,
      label: info.label,
      info,
      month,
      people,
      dayTotals,
      companyThali,
      baharThali,
      sirExtraThali,
      kulThali,
      companyRate: state.companyRate,
      companyBill,
      companyReceived,
      prevCompanyPending,
      companyPending,
      extraReceived,
      prevCash,
      cookGiven,
      cookReturned,
      rationAuto,
      rationExpense,
      perThali,
      remainingCash,
      cookHas,
      prevCookHas,
      receivable,
      totalDue,
      hasData: hasData || isOpeningMonth,
    };
    months.push(calc);

    for (const p of people) dueByPerson[p.id] = p.due;
    prevCash = remainingCash;
    prevCookHas = cookHas;
    prevCompanyPending = companyPending;
  }

  const first = months[0];
  const last = months[months.length - 1];
  const sum = (pick: (m: MonthCalc) => number) => months.reduce((a, m) => a + pick(m), 0);

  const totalKul = sum((m) => m.kulThali);
  const totalRation = sum((m) => m.rationExpense);

  const total: YearTotal = {
    companyThali: sum((m) => m.companyThali),
    baharThali: sum((m) => m.baharThali),
    sirExtraThali: sum((m) => m.sirExtraThali),
    kulThali: totalKul,
    prevCash: first?.prevCash ?? state.openingCash,
    companyReceived: sum((m) => m.companyReceived),
    extraReceived: sum((m) => m.extraReceived),
    cookGiven: sum((m) => m.cookGiven),
    cookReturned: sum((m) => m.cookReturned),
    remainingCash: last?.remainingCash ?? state.openingCash,
    receivable: last?.receivable ?? 0,
    rationExpense: totalRation,
    perThali: totalKul > 0 ? totalRation / totalKul : 0,
    cookHas: last?.cookHas ?? 0,
    companyPending: last?.companyPending ?? 0,
    companyBill: sum((m) => m.companyBill),
  };

  return { months, total };
}

export function calcForMonth(state: AppState, monthKey: string): YearCalc {
  const year = computeYear(state);
  return { months: year.months.filter((m) => m.key === monthKey), total: year.total };
}
