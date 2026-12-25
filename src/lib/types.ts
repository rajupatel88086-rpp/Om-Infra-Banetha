export type PersonType = "COMPANY" | "BAHAR" | "SIR_EXTRA";

export interface Person {
  id: string;
  name: string;
  type: PersonType;
  active: boolean;
}

export interface MonthRates {
  bahar: number;
  sirExtra: number;
}

export interface MonthFinance {
  companyReceived: number;
  cookGiven: number;
  cookReturned: number;
  rationExpense: number | null;
}

export interface MonthData {
  attendance: Record<string, Record<string, number>>;
  paid: Record<string, number>;
  rates: MonthRates;
  finance: MonthFinance;
}

export interface AppState {
  version: 1;
  demo: boolean;
  people: Person[];
  companyRate: number;
  openingCash: number;
  sirExtraPaidByCompany: boolean;
  months: Record<string, MonthData>;
}

export type ViewKey = "dashboard" | "haazri" | "hisab" | "log" | "setting";
