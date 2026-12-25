"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import {
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CookingPot,
  Download,
  Info,
  LayoutDashboard,
  Loader2,
  Menu,
  Settings as SettingsIcon,
  Users,
  Wallet,
  X,
} from "lucide-react";
import Dashboard from "./Dashboard";
import Haazri from "./Haazri";
import People from "./People";
import Settings from "./Settings";
import Summary from "./Summary";
import { AppContext, type AppContextValue, type SaveStatus, type ToastKind } from "./app-context";
import { money } from "@/lib/format";
import { computeYear } from "@/lib/calc";
import { FIRST_MONTH_KEY, MONTHS, MONTH_KEYS, todayParts } from "@/lib/months";
import { normalizeState } from "@/lib/normalize";
import type { AppState, ViewKey } from "@/lib/types";
import { cn } from "@/lib/cn";

interface NavItem {
  key: ViewKey;
  label: string;
  hint: string;
  icon: ComponentType<{ size?: number | string; className?: string }>;
}

const NAV: NavItem[] = [
  { key: "dashboard", label: "Dashboard", hint: "Ek nazar mein hisab", icon: LayoutDashboard },
  { key: "haazri", label: "Daily Haazri", hint: "Roz ki thali", icon: CalendarCheck },
  { key: "hisab", label: "Monthly Hisab", hint: "Paisa aur nichod", icon: Wallet },
  { key: "log", label: "Khane Wale", hint: "Log aur type", icon: Users },
  { key: "setting", label: "Setting", hint: "Rate aur data", icon: SettingsIcon },
];

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

function viewFromHash(): ViewKey {
  const raw = window.location.hash.replace(/^#\/?/, "").toLowerCase();
  const found = NAV.find((n) => n.key === raw);
  return found ? found.key : "dashboard";
}

function initialMonth(): string {
  if (typeof window === "undefined") return FIRST_MONTH_KEY;
  const today = todayParts();
  return MONTH_KEYS.includes(today.key) ? today.key : FIRST_MONTH_KEY;
}

async function fetchStateFromServer(): Promise<AppState> {
  const res = await fetch("/api/state", { cache: "no-store" });
  if (!res.ok) throw new Error("Server se data nahi aaya.");
  const data: unknown = await res.json();
  return normalizeState(data);
}

export default function AppShell() {
  const [state, setState] = useState<AppState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [month, setMonth] = useState<string>(initialMonth);
  const [view, setView] = useState<ViewKey>(() =>
    typeof window === "undefined" ? "dashboard" : viewFromHash(),
  );
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [navOpen, setNavOpen] = useState(false);

  const savedSnapshotRef = useRef<AppState | null>(null);
  const saveRunRef = useRef(0);

  const toast = useCallback((message: string, kind: ToastKind = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const load = useCallback(async () => {
    try {
      const normalized = await fetchStateFromServer();
      savedSnapshotRef.current = normalized;
      setState(normalized);
      setSaveStatus("saved");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Data load nahi hua.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchStateFromServer()
      .then((normalized) => {
        if (cancelled) return;
        savedSnapshotRef.current = normalized;
        setState(normalized);
        setSaveStatus("saved");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error.message : "Data load nahi hua.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onHash = () => setView(viewFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Auto-save: debounce changes, then PUT the full state.
  useEffect(() => {
    if (!state || state === savedSnapshotRef.current) return;
    setSaveStatus("saving");
    const run = ++saveRunRef.current;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/state", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(state),
        });
        if (!res.ok) throw new Error("save failed");
        if (run === saveRunRef.current) {
          savedSnapshotRef.current = state;
          setSaveStatus("saved");
        }
      } catch {
        if (run === saveRunRef.current) setSaveStatus("error");
      }
    }, 650);
    return () => clearTimeout(timer);
  }, [state]);

  const update = useCallback((fn: (prev: AppState) => AppState) => {
    setState((prev) => (prev ? fn(prev) : prev));
  }, []);

  const replaceState = useCallback((next: AppState) => {
    setState(normalizeState(next));
  }, []);

  const go = useCallback((next: ViewKey) => {
    setView(next);
    setNavOpen(false);
    if (typeof window !== "undefined") {
      const target = `#/${next}`;
      if (window.location.hash !== target) window.location.hash = target;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const year = useMemo(() => (state ? computeYear(state) : null), [state]);
  const monthCalc = year ? (year.months.find((m) => m.key === month) ?? year.months[0]) : null;

  if (!state || !year || !monthCalc) {
    return (
      <div className="flex min-h-screen items-center justify-center px-5">
        {loadError ? (
          <div className="glass card w-full max-w-md p-7 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-400/10 text-rose-300">
              <CircleAlert size={26} />
            </div>
            <h1 className="text-lg font-extrabold text-white">Hisab load nahi hua</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{loadError}</p>
            <button
              type="button"
              className="btn btn-primary mt-5"
              onClick={() => {
                setLoadError(null);
                void load();
              }}
            >
              <Loader2 size={15} />
              Phir se koshish karein
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-[22px] bg-gradient-to-br from-emerald-400 to-teal-600 shadow-2xl shadow-emerald-500/30">
              <CookingPot size={30} className="text-white" />
            </div>
            <div className="text-center">
              <p className="text-base font-extrabold tracking-tight text-white">Mess Hisab</p>
              <p className="mt-1 text-xs font-medium text-slate-400">
                Om Infra Banetha • hisab khul raha hai…
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  const ctx: AppContextValue = {
    state,
    month,
    setMonth,
    view,
    go,
    update,
    replaceState,
    saveStatus,
    year,
    monthCalc,
    toast,
  };

  const activeNav = NAV.find((n) => n.key === view) ?? NAV[0];
  const monthIdx = MONTH_KEYS.indexOf(month);
  const monthInfo = MONTHS[monthIdx] ?? MONTHS[0];
  const prevMonthKey = monthIdx > 0 ? MONTH_KEYS[monthIdx - 1] : null;
  const nextMonthKey = monthIdx < MONTH_KEYS.length - 1 ? MONTH_KEYS[monthIdx + 1] : null;

  return (
    <AppContext.Provider value={ctx}>
      <div className="min-h-screen">
        {navOpen ? (
          <button
            type="button"
            aria-label="Menu band karein"
            className="fixed inset-0 z-40 cursor-default bg-black/65 backdrop-blur-sm lg:hidden"
            onClick={() => setNavOpen(false)}
          />
        ) : null}

        {/* Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-white/[0.06] bg-[#060e1c]/95 backdrop-blur-2xl transition-transform duration-300 ease-out lg:translate-x-0",
            navOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex items-center gap-3 px-5 pt-5 pb-4">
            <div className="relative flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600 shadow-xl shadow-emerald-500/25">
              <CookingPot size={22} className="text-white" />
              <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-[#060e1c] bg-emerald-300" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-extrabold tracking-[0.2em] text-emerald-300/90 uppercase">
                Om Infra Banetha
              </p>
              <p className="truncate text-[17px] leading-tight font-extrabold tracking-tight text-white">
                Mess Hisab
              </p>
            </div>
            <button
              type="button"
              className="icon-btn lg:hidden"
              aria-label="Menu band karein"
              onClick={() => setNavOpen(false)}
            >
              <X size={16} />
            </button>
          </div>

          <div className="mx-5 mb-4 flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2">
            <span className="text-[10.5px] font-bold tracking-wider text-slate-400 uppercase">
              Season 2026–27
            </span>
            <span className="flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-300">
              <span className="live-dot" />
              Live
            </span>
          </div>

          <div className="flex-1 overflow-y-auto px-3.5 pb-3">
            <p className="eyebrow px-2.5 pb-2">Workspace</p>
            <nav className="space-y-1.5">
              {NAV.map((item) => {
                const Icon = item.icon;
                const active = view === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => go(item.key)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex w-full items-center gap-3 rounded-2xl border px-2.5 py-2.5 text-left transition-all duration-200",
                      active
                        ? "border-emerald-400/20 bg-gradient-to-r from-emerald-400/[0.16] via-emerald-400/[0.06] to-transparent text-white shadow-lg shadow-emerald-950/30"
                        : "border-transparent text-slate-400 hover:border-white/[0.05] hover:bg-white/[0.035] hover:text-slate-100",
                    )}
                  >
                    {active ? (
                      <span className="absolute top-1/2 left-0 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)]" />
                    ) : null}
                    <span
                      className={cn(
                        "flex h-9 w-9 flex-none items-center justify-center rounded-xl border transition-colors",
                        active
                          ? "border-emerald-400/25 bg-emerald-400/15 text-emerald-300"
                          : "border-white/[0.06] bg-white/[0.035] text-slate-400 group-hover:text-slate-200",
                      )}
                    >
                      <Icon size={17} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-bold">{item.label}</span>
                      <span
                        className={cn(
                          "mt-0.5 block truncate text-[10.5px] font-medium",
                          active ? "text-emerald-200/70" : "text-slate-500",
                        )}
                      >
                        {item.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3 px-4 pb-4">
            <div className="relative overflow-hidden rounded-2xl border border-emerald-400/15 bg-gradient-to-br from-emerald-400/[0.14] via-emerald-400/[0.04] to-transparent p-4">
              <div className="absolute -top-8 -right-8 h-24 w-24 rounded-full bg-emerald-400/15 blur-2xl" />
              <p className="text-[10px] font-extrabold tracking-wider text-emerald-200/70 uppercase">
                Bacha paisa • {monthCalc.label}
              </p>
              <p className="num mt-1.5 text-[22px] leading-none font-extrabold tracking-tight text-white">
                {money(monthCalc.remainingCash)}
              </p>
              <div className="mt-3 flex items-center justify-between text-[10.5px] font-semibold text-slate-400">
                <span>Lena baaki {money(monthCalc.receivable)}</span>
                <span className="text-emerald-300">auto</span>
              </div>
            </div>
            <div className="flex items-center gap-2 px-1 pb-1 text-[10.5px] font-medium text-slate-500">
              <span className="live-dot" />
              Data server par auto-save hota hai
            </div>
          </div>
        </aside>

        {/* Main column */}
        <div className="min-h-screen lg:pl-[272px]">
          <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#040812]/80 backdrop-blur-xl">
            <div className="mx-auto flex h-[66px] max-w-[1520px] items-center gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
              <button
                type="button"
                className="icon-btn lg:hidden"
                aria-label="Menu kholein"
                onClick={() => setNavOpen(true)}
              >
                <Menu size={18} />
              </button>

              <div className="min-w-0 flex-1">
                <h1 className="truncate text-[15px] leading-tight font-extrabold tracking-tight text-white sm:text-base">
                  {activeNav.label}
                </h1>
                <p className="hidden truncate text-[11px] font-medium text-slate-400 sm:block">
                  {monthInfo.monthName} {monthInfo.year} • {monthCalc.label}
                </p>
              </div>

              <div className="flex flex-none items-center gap-1.5 sm:gap-2">
                <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.035] p-1">
                  <button
                    type="button"
                    className="icon-btn hidden !h-7 !w-7 border-transparent !bg-transparent sm:inline-flex"
                    aria-label="Pichla mahina"
                    disabled={!prevMonthKey}
                    onClick={() => prevMonthKey && setMonth(prevMonthKey)}
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <select
                    aria-label="Mahina chunein"
                    title={`${monthInfo.monthName} ${monthInfo.year}`}
                    className="input select !w-[88px] !border-0 !bg-transparent !py-1.5 !pr-7 !pl-2.5 !text-[12px] !font-bold !text-slate-100 sm:!w-[104px] sm:!text-[12.5px]"
                    style={{ boxShadow: "none" }}
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                  >
                    {MONTHS.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="icon-btn hidden !h-7 !w-7 border-transparent !bg-transparent sm:inline-flex"
                    aria-label="Agla mahina"
                    disabled={!nextMonthKey}
                    onClick={() => nextMonthKey && setMonth(nextMonthKey)}
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>

                <span
                  className={cn(
                    "hidden items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-bold md:inline-flex",
                    saveStatus === "saved" && "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300",
                    saveStatus === "saving" && "border-amber-400/20 bg-amber-400/[0.08] text-amber-300",
                    saveStatus === "error" && "border-rose-400/25 bg-rose-400/10 text-rose-300",
                  )}
                  role="status"
                  aria-live="polite"
                >
                  {saveStatus === "saved" ? (
                    <>
                      <Check size={13} /> Saved
                    </>
                  ) : saveStatus === "saving" ? (
                    <>
                      <Loader2 size={13} className="animate-spin" /> Saving…
                    </>
                  ) : (
                    <>
                      <CircleAlert size={13} /> Save error
                    </>
                  )}
                </span>

                <a
                  href="/api/export"
                  className="btn btn-primary btn-sm"
                  title="Excel file download karein"
                  download
                >
                  <Download size={14} />
                  <span className="hidden md:inline">Excel</span>
                </a>
              </div>
            </div>
          </header>

          <main
            key={view}
            className="animate-fade-up mx-auto w-full max-w-[1520px] px-3 pt-5 pb-14 sm:px-6 sm:pt-6 lg:px-8"
          >
            {view === "dashboard" ? <Dashboard /> : null}
            {view === "haazri" ? <Haazri /> : null}
            {view === "hisab" ? <Summary /> : null}
            {view === "log" ? <People /> : null}
            {view === "setting" ? <Settings /> : null}
          </main>

          <footer className="border-t border-white/[0.05] px-4 py-5 text-center text-[11px] font-medium text-slate-500 sm:px-6 lg:px-8">
            Om Infra Banetha • Mess Hisab 2026–27 • Sab hisab apne aap
          </footer>
        </div>

        {/* Toasts */}
        <div className="pointer-events-none fixed right-3 bottom-4 z-[90] flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6">
          {toasts.map((t) => (
            <div
              key={t.id}
              role="status"
              className={cn(
                "animate-toast pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs leading-relaxed font-semibold shadow-2xl backdrop-blur-xl",
                t.kind === "success" && "border-emerald-400/25 bg-[#071b17]/95 text-emerald-100",
                t.kind === "error" && "border-rose-400/30 bg-[#1d0d13]/95 text-rose-100",
                t.kind === "info" && "border-sky-400/25 bg-[#08172a]/95 text-sky-100",
              )}
            >
              {t.kind === "success" ? (
                <CircleCheck size={16} className="mt-0.5 flex-none text-emerald-300" />
              ) : t.kind === "error" ? (
                <CircleAlert size={16} className="mt-0.5 flex-none text-rose-300" />
              ) : (
                <Info size={16} className="mt-0.5 flex-none text-sky-300" />
              )}
              <span>{t.message}</span>
            </div>
          ))}
        </div>
      </div>
    </AppContext.Provider>
  );
}
