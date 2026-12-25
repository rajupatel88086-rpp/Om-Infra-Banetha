"use client";

import { useMemo, useRef, useState } from "react";
import { CalendarCheck, Search, UtensilsCrossed, X } from "lucide-react";
import { useApp } from "./app-context";
import { Avatar, Card, EmptyState, TYPE_META, TypeBadge } from "./ui";
import { cn } from "@/lib/cn";
import { money } from "@/lib/format";
import { dayKeys, todayParts, weekdayOf } from "@/lib/months";
import type { PersonType } from "@/lib/types";

type Filter = "ALL" | PersonType;

const SUM_CARDS: Array<{
  key: "COMPANY" | "BAHAR" | "SIR_EXTRA";
  count: (c: ReturnType<typeof useApp>["monthCalc"]) => number;
  bill: (c: ReturnType<typeof useApp>["monthCalc"]) => number;
}> = [
  {
    key: "COMPANY",
    count: (c) => c.companyThali,
    bill: (c) => c.companyThali * c.companyRate,
  },
  {
    key: "BAHAR",
    count: (c) => c.baharThali,
    bill: (c) => c.baharThali * c.month.rates.bahar,
  },
  {
    key: "SIR_EXTRA",
    count: (c) => c.sirExtraThali,
    bill: (c) => c.sirExtraThali * (c.month.rates.sirExtra ?? 0),
  },
];

export default function Haazri() {
  const { state, month, monthCalc, update, go } = useApp();
  const info = monthCalc.info;
  const days = useMemo(() => dayKeys(info), [info]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const scrollRef = useRef<HTMLDivElement>(null);

  const today = todayParts();
  const todayDay = today.key === month ? today.day : null;

  const pool = useMemo(
    () =>
      state.people.filter(
        (p) =>
          p.active ||
          Object.values(monthCalc.month.attendance[p.id] ?? {}).some((q) => Number(q) > 0),
      ),
    [state.people, monthCalc.month.attendance],
  );

  const counts = useMemo(() => {
    const c: Record<Filter, number> = {
      ALL: pool.length,
      COMPANY: 0,
      BAHAR: 0,
      SIR_EXTRA: 0,
    };
    for (const p of pool) c[p.type] += 1;
    return c;
  }, [pool]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pool.filter((p) => {
      if (filter !== "ALL" && p.type !== filter) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [pool, filter, query]);

  const setCell = (personId: string, dayKey: string, raw: number) => {
    const qty = Math.max(0, Math.min(20, Math.floor(Number.isFinite(raw) ? raw : 0)));
    update((prev) => {
      const m = prev.months[month];
      if (!m) return prev;
      const attendance = { ...m.attendance };
      const row = { ...(attendance[personId] ?? {}) };
      if (qty > 0) row[dayKey] = qty;
      else delete row[dayKey];
      if (Object.keys(row).length > 0) attendance[personId] = row;
      else delete attendance[personId];
      return {
        ...prev,
        months: { ...prev.months, [month]: { ...m, attendance } },
      };
    });
  };

  const moveFocus = (row: number, col: number) => {
    if (row < 0 || row >= visible.length || col < 0 || col >= days.length) return;
    const el = scrollRef.current?.querySelector<HTMLInputElement>(
      `input[data-row="${row}"][data-col="${col}"]`,
    );
    if (el) {
      el.focus();
      el.select();
    }
  };

  const showToday = () => {
    if (todayDay == null || !scrollRef.current) return;
    const sc = scrollRef.current;
    const colLeft = 212 + (todayDay - 1) * 44;
    sc.scrollTo({
      left: Math.max(0, colLeft - sc.clientWidth / 2 + 22),
      behavior: "smooth",
    });
  };

  const effectiveSirRate = state.sirExtraPaidByCompany ? state.companyRate : monthCalc.month.rates.sirExtra;

  const filterButtons: Array<{ key: Filter; label: string }> = [
    { key: "ALL", label: "Sab" },
    { key: "COMPANY", label: "Company" },
    { key: "BAHAR", label: "Bahar" },
    { key: "SIR_EXTRA", label: "Sir Extra" },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="animate-fade-up flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Daily Haazri</p>
          <h2 className="mt-1 text-[24px] leading-tight font-extrabold tracking-tight text-white sm:text-[28px]">
            Roz ki thali likhein
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed font-medium text-slate-400">
            {info.monthName} {info.year} • {info.days} din • Sirf number likhein, blank = 0 thali
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">
            <CalendarCheck size={12} className="text-emerald-300" />
            {monthCalc.label}
          </span>
          <span className="chip">
            <UtensilsCrossed size={12} className="text-sky-300" />
            Kul {monthCalc.kulThali} thali
          </span>
        </div>
      </div>

      {/* Month summary cards */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {SUM_CARDS.map((c, i) => {
          const meta = TYPE_META[c.key];
          const thali = c.count(monthCalc);
          const bill = c.bill(monthCalc);
          return (
            <Card
              key={c.key}
              className={cn("animate-fade-up relative overflow-hidden p-4", `delay-${i + 1}`)}
            >
              <div
                className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full opacity-40 blur-2xl"
                style={{ background: meta.hex }}
              />
              <div className="relative flex items-start justify-between gap-2">
                <span className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-slate-300 uppercase">
                  <span className="h-2 w-2 rounded-full" style={{ background: meta.hex }} />
                  {meta.label} thali
                </span>
                <span className="num chip !px-2 !py-0.5 !text-[10px]">{money(bill)}</span>
              </div>
              <p className="num relative mt-2 text-[28px] leading-none font-extrabold tracking-tight text-white">
                {thali}
              </p>
              <p className="relative mt-2 text-[10.5px] font-medium text-slate-400">
                {c.key === "SIR_EXTRA" && !state.sirExtraPaidByCompany
                  ? `Sir Extra rate ${money(effectiveSirRate)} / thali`
                  : `Rate ${money(c.key === "COMPANY" ? monthCalc.companyRate : c.key === "BAHAR" ? monthCalc.month.rates.bahar : effectiveSirRate)} / thali`}
              </p>
            </Card>
          );
        })}
        <Card className="animate-fade-up delay-4 relative overflow-hidden p-4">
          <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-teal-400/30 opacity-50 blur-2xl" />
          <div className="relative flex items-start justify-between gap-2">
            <span className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-slate-300 uppercase">
              <span className="h-2 w-2 rounded-full bg-teal-300" />
              Kul thali
            </span>
            <span className="num chip !px-2 !py-0.5 !text-[10px]">{monthCalc.people.length} log</span>
          </div>
          <p className="num relative mt-2 text-[28px] leading-none font-extrabold tracking-tight text-white">
            {monthCalc.kulThali}
          </p>
          <p className="num relative mt-2 text-[10.5px] font-medium text-slate-400">
            Per thali {monthCalc.kulThali > 0 ? money(monthCalc.perThali) : "—"}
          </p>
        </Card>
      </div>

      <Card className="animate-fade-up delay-2 overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-3.5 sm:p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-60">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Naam se dhundein…"
                className="input !pl-9"
                aria-label="Naam se dhundein"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Search saaf karein"
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-500 hover:text-slate-200"
                  onClick={() => setQuery("")}
                >
                  <X size={13} />
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {filterButtons.map((f) => {
                const active = filter === f.key;
                const meta = f.key === "ALL" ? null : TYPE_META[f.key];
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilter(f.key)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors",
                      active
                        ? "border-emerald-400/30 bg-emerald-400/[0.12] text-emerald-200"
                        : "border-white/[0.07] bg-white/[0.03] text-slate-400 hover:border-white/15 hover:text-slate-200",
                    )}
                  >
                    {meta ? (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: meta.hex }}
                      />
                    ) : null}
                    {f.label}
                    <span className="num text-[10px] opacity-70">{counts[f.key]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden text-[10.5px] font-medium text-slate-500 xl:inline">
              Arrow keys / Enter se aage badhein
            </span>
            {todayDay != null ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={showToday}>
                <CalendarCheck size={13} />
                Aaj dikhao
              </button>
            ) : null}
          </div>
        </div>

        {state.people.length === 0 ? (
          <EmptyState
            icon={<UtensilsCrossed size={20} />}
            title="Pehle khane wale add karein"
            text="Haazri bharne ke liye Kam se kam ek naam chahiye. 'Khane Wale' page par log add karein."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={() => go("log")}>
                Khane wale add karein
              </button>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<Search size={20} />}
            title="Koi naam nahi mila"
            text="Search ya filter badal kar phir dekhein."
            action={
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setQuery("");
                  setFilter("ALL");
                }}
              >
                Filter hatayein
              </button>
            }
          />
        ) : (
          <div ref={scrollRef} className="max-h-[70vh] overflow-auto">
            <table className="w-full border-separate border-spacing-0 text-xs">
              <thead>
                <tr>
                  <th className="sticky top-0 left-0 z-40 w-[212px] min-w-[212px] max-w-[212px] border-r border-b border-white/[0.08] bg-[#0a1526] px-4 py-3 text-left">
                    <span className="text-[10px] font-extrabold tracking-[0.14em] text-slate-400 uppercase">
                      Khane wala
                    </span>
                    <span className="num mt-1 block text-[11px] font-bold text-slate-200">
                      {visible.length} log
                    </span>
                  </th>
                  {days.map((dk) => {
                    const dayNum = Number(dk);
                    const isToday = todayDay === dayNum;
                    const wd = weekdayOf(info, dayNum);
                    return (
                      <th
                        key={dk}
                        className={cn(
                          "sticky top-0 z-30 h-[54px] min-w-11 border-b border-white/[0.08] bg-[#081221] px-0.5 text-center",
                          isToday && "bg-emerald-400/[0.1]",
                        )}
                      >
                        <div className="flex flex-col items-center leading-tight">
                          <span
                            className={cn(
                              "text-[9px] font-bold uppercase",
                              isToday
                                ? "text-emerald-300"
                                : wd === "Sun"
                                  ? "text-rose-300/70"
                                  : "text-slate-500",
                            )}
                          >
                            {wd}
                          </span>
                          <span
                            className={cn(
                              "num mt-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-lg px-1 text-[12px] font-extrabold",
                              isToday
                                ? "bg-emerald-400 text-[#03130d] shadow-lg shadow-emerald-500/30"
                                : "text-slate-200",
                            )}
                          >
                            {dayNum}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {visible.map((p, r) => {
                  const row = monthCalc.month.attendance[p.id] ?? {};
                  return (
                    <tr key={p.id} className="group">
                      <td className="sticky left-0 z-20 border-r border-b border-white/[0.06] bg-[#081221] px-3.5 py-2 transition-colors group-hover:bg-[#0b182c]">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={p.name} type={p.type} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] leading-tight font-bold text-slate-100">
                              {p.name}
                            </p>
                            <div className="mt-1 flex items-center gap-1.5">
                              <TypeBadge type={p.type} className="!px-1.5 !py-0 !text-[9.5px]" />
                              {!p.active ? (
                                <span className="text-[9.5px] font-semibold text-slate-500">
                                  Inactive
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </td>
                      {days.map((dk, c) => {
                        const v = Number(row[dk] ?? 0);
                        const isToday = todayDay === Number(dk);
                        return (
                          <td
                            key={dk}
                            className={cn(
                              "border-b border-white/[0.04] px-1 py-1 text-center",
                              isToday && "bg-emerald-400/[0.04]",
                            )}
                          >
                            <input
                              data-row={r}
                              data-col={c}
                              type="text"
                              inputMode="numeric"
                              autoComplete="off"
                              aria-label={`${p.name}, ${dk} ${info.label}`}
                              className={cn("hz-input", v > 0 && TYPE_META[p.type].hz)}
                              value={v > 0 ? String(v) : ""}
                              placeholder="·"
                              onChange={(e) => {
                                const digits = e.target.value.replace(/[^\d]/g, "");
                                setCell(p.id, dk, digits === "" ? 0 : Number(digits));
                              }}
                              onFocus={(e) => e.currentTarget.select()}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === "ArrowDown") {
                                  e.preventDefault();
                                  moveFocus(r + 1, c);
                                } else if (e.key === "ArrowUp") {
                                  e.preventDefault();
                                  moveFocus(r - 1, c);
                                } else if (e.key === "ArrowLeft") {
                                  e.preventDefault();
                                  moveFocus(r, c - 1);
                                } else if (e.key === "ArrowRight") {
                                  e.preventDefault();
                                  moveFocus(r, c + 1);
                                } else if (
                                  e.key.length === 1 &&
                                  !/[0-9]/.test(e.key) &&
                                  !e.ctrlKey &&
                                  !e.metaKey
                                ) {
                                  e.preventDefault();
                                }
                              }}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                {(
                  [
                    { key: "company", label: "Company thali (roz)", color: "#34D399" },
                    { key: "bahar", label: "Bahar thali (roz)", color: "#FBBF24" },
                    { key: "sirExtra", label: "Sir Extra thali (roz)", color: "#A78BFA" },
                    { key: "total", label: "Kul thali (roz)", color: "#2DD4BF" },
                  ] as const
                ).map((t, ti) => (
                  <tr key={t.key}>
                    <td
                      className={cn(
                        "sticky left-0 z-20 border-t border-r border-white/[0.09] px-4 py-2.5",
                        ti === 3
                          ? "border-t-white/[0.14] bg-[#0b1b2b]"
                          : "border-t-white/[0.07] bg-[#081221]",
                      )}
                    >
                      <span
                        className={cn(
                          "flex items-center gap-2 text-[11px] font-bold",
                          ti === 3 ? "text-white" : "text-slate-300",
                        )}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: t.color }}
                        />
                        {t.label}
                      </span>
                    </td>
                    {monthCalc.dayTotals.map((d) => {
                      const val = d[t.key];
                      return (
                        <td
                          key={d.day}
                          className={cn(
                            "border-t px-0.5 py-2.5 text-center",
                            ti === 3
                              ? "border-t-white/[0.2] bg-teal-400/[0.06]"
                              : "border-t-white/[0.08] bg-white/[0.02]",
                          )}
                        >
                          <span
                            className={cn(
                              "num text-[12px] font-extrabold",
                              val > 0
                                ? ti === 3
                                  ? "text-teal-200"
                                  : "text-slate-100"
                                : "font-bold text-slate-600",
                            )}
                          >
                            {val > 0 ? val : "–"}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tfoot>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-3 text-[10.5px] font-medium text-slate-500">
          <span>
            {visible.length} log dikh rahe hain • {info.label} • Har change auto-save hota hai
          </span>
          <span className="hidden sm:inline">
            Tip: ek cell mein 1 se 20 tak thali likh sakte hain
          </span>
        </div>
      </Card>
    </div>
  );
}
