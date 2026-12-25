"use client";

import { createContext, useContext } from "react";
import type { MonthCalc, YearCalc } from "@/lib/calc";
import type { AppState, ViewKey } from "@/lib/types";

export type SaveStatus = "saved" | "saving" | "error";
export type ToastKind = "success" | "error" | "info";

export interface AppContextValue {
  state: AppState;
  month: string;
  setMonth: (month: string) => void;
  view: ViewKey;
  go: (view: ViewKey) => void;
  update: (fn: (prev: AppState) => AppState) => void;
  replaceState: (next: AppState) => void;
  saveStatus: SaveStatus;
  year: YearCalc;
  monthCalc: MonthCalc;
  toast: (message: string, kind?: ToastKind) => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppShell");
  return ctx;
}
