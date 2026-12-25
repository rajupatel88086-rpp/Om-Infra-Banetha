export interface MonthInfo {
  key: string;
  label: string;
  short: string;
  monthName: string;
  year: number;
  monthIndex: number;
  days: number;
}

const SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const pad2 = (n: number) => String(n).padStart(2, "0");

function buildMonths(): MonthInfo[] {
  const out: MonthInfo[] = [];
  for (let i = 0; i < 13; i++) {
    const d = new Date(Date.UTC(2026, 11 + i, 1));
    const year = d.getUTCFullYear();
    const monthIndex = d.getUTCMonth();
    const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
    out.push({
      key: `${year}-${pad2(monthIndex + 1)}`,
      label: `${SHORT[monthIndex]}-${String(year).slice(2)}`,
      short: SHORT[monthIndex],
      monthName: LONG[monthIndex],
      year,
      monthIndex,
      days,
    });
  }
  return out;
}

export const MONTHS: MonthInfo[] = buildMonths();
export const MONTH_KEYS: string[] = MONTHS.map((m) => m.key);
export const FIRST_MONTH_KEY = MONTH_KEYS[0];
export const LAST_MONTH_KEY = MONTH_KEYS[MONTH_KEYS.length - 1];
export const DEFAULT_RATES = { bahar: 60, sirExtra: 60 };

export function getMonthInfo(key: string): MonthInfo {
  return MONTHS.find((m) => m.key === key) ?? MONTHS[0];
}

export function dayKeys(info: MonthInfo): string[] {
  return Array.from({ length: info.days }, (_, i) => pad2(i + 1));
}

export function weekdayOf(info: MonthInfo, day: number): string {
  const idx = new Date(Date.UTC(info.year, info.monthIndex, day)).getUTCDay();
  return WEEKDAYS[idx];
}

export function dateLabel(info: MonthInfo, day: number): string {
  return `${pad2(day)} ${info.short} ${info.year}`;
}

export interface TodayParts {
  iso: string;
  key: string;
  day: number;
}

/** Today's date in the browser / server local calendar. */
export function todayParts(): TodayParts {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  return {
    iso: `${y}-${pad2(m)}-${pad2(d)}`,
    key: `${y}-${pad2(m)}`,
    day: d,
  };
}
