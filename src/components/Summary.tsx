"use client";

import { type ComponentType, type ReactNode } from "react";
import {
  Banknote,
  Building2,
  ChefHat,
  HandCoins,
  PiggyBank,
  ReceiptText,
  RotateCcw,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { ChartFrame, YearFlowChart } from "./charts";
import { useApp } from "./app-context";
import { Avatar, Card, EmptyState, NumberField, TYPE_META, TypeBadge } from "./ui";
import { cn } from "@/lib/cn";
import { money, money2, num } from "@/lib/format";
import type { MonthFinance, PersonType } from "@/lib/types";

function PanelHeader({
  title,
  sub,
  right,
}: {
  title: string;
  sub?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[15px] font-extrabold tracking-tight text-white">{title}</h2>
        {sub ? <p className="mt-0.5 text-[11.5px] font-medium text-slate-400">{sub}</p> : null}
      </div>
      {right}
    </div>
  );
}

function FinanceField({
  label,
  icon: Icon,
  tone,
  right,
  hint,
  children,
}: {
  label: string;
  icon: ComponentType<{ size?: number | string; className?: string }>;
  tone: string;
  right?: ReactNode;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="glass-inner rounded-2xl p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[11px] font-bold text-slate-300">
          <span
            className={cn(
              "flex h-6 w-6 flex-none items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.035]",
              tone,
            )}
          >
            <Icon size={12} />
          </span>
          {label}
        </span>
        {right}
      </div>
      {children}
      {hint ? <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">{hint}</p> : null}
    </div>
  );
}

const TH_CLASS =
  "whitespace-nowrap border-b border-white/[0.07] px-3 py-3 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase";
const TD_CLASS = "whitespace-nowrap border-b border-white/[0.05] px-3 py-2.5";

export default function Summary() {
  const { state, month, setMonth, monthCalc, year, update } = useApp();
  const info = monthCalc.info;
  const finance = monthCalc.month.finance;

  const setFinance = (patch: Partial<MonthFinance>) => {
    update((prev) => {
      const m = prev.months[month];
      if (!m) return prev;
      return {
        ...prev,
        months: {
          ...prev.months,
          [month]: { ...m, finance: { ...m.finance, ...patch } },
        },
      };
    });
  };

  const setPaid = (personId: string, value: number) => {
    const v = Math.max(0, value);
    update((prev) => {
      const m = prev.months[month];
      if (!m) return prev;
      const paid = { ...m.paid };
      if (v > 0) paid[personId] = v;
      else delete paid[personId];
      return { ...prev, months: { ...prev.months, [month]: { ...m, paid } } };
    });
  };

  const flowData = year.months.map((m) => ({
    label: m.info.short,
    companyReceived: m.companyReceived,
    cookGiven: m.cookGiven,
    cash: m.remainingCash,
    pending: m.companyPending,
  }));

  const autoRation = monthCalc.cookGiven - monthCalc.cookReturned;
  const sirRate = state.sirExtraPaidByCompany ? state.companyRate : monthCalc.month.rates.sirExtra;

  const tiles: Array<{ label: string; value: string; hint: string; tone?: string }> = [
    {
      label: "Company thali",
      value: num(monthCalc.companyThali),
      hint: `Rate ${money(monthCalc.companyRate)} / thali`,
    },
    {
      label: "Bahar thali",
      value: num(monthCalc.baharThali),
      hint: `Rate ${money(monthCalc.month.rates.bahar)} / thali`,
    },
    {
      label: "Sir Extra thali",
      value: num(monthCalc.sirExtraThali),
      hint: state.sirExtraPaidByCompany
        ? `Company degi • ${money(state.companyRate)}`
        : `Rate ${money(sirRate)} / thali`,
    },
    {
      label: "Kul thali",
      value: num(monthCalc.kulThali),
      hint: "Sab types ka jod",
      tone: "text-teal-200",
    },
    {
      label: "Pichla bacha",
      value: money(monthCalc.prevCash),
      hint: info.key === year.months[0].key ? "Opening cash" : "Pichle mahine se",
    },
    {
      label: "Company ka bill",
      value: money(monthCalc.companyBill),
      hint: state.sirExtraPaidByCompany
        ? "(Company + Sir Extra) × rate"
        : "Company thali × rate",
    },
    {
      label: "Company se aaya",
      value: money(monthCalc.companyReceived),
      hint: "Is mahine company se mila",
    },
    {
      label: "Extra se mila",
      value: money(monthCalc.extraReceived),
      hint: "Bahar + Sir Extra ne diya",
    },
    {
      label: "Cook ko diya",
      value: money(monthCalc.cookGiven),
      hint: "Ration ke liye diya",
    },
    {
      label: "Wapas mila",
      value: money(monthCalc.cookReturned),
      hint: "Cook ne wapas kiya",
    },
    {
      label: "Bacha paisa",
      value: money(monthCalc.remainingCash),
      hint: "Haath mein cash",
      tone: monthCalc.remainingCash < 0 ? "text-rose-300" : "text-emerald-300",
    },
    {
      label: "Lena baaki",
      value: money(monthCalc.receivable),
      hint: "Bahar + Sir se pending",
      tone: monthCalc.receivable > 0 ? "text-rose-300" : "text-white",
    },
    {
      label: "Ration kharcha",
      value: money(monthCalc.rationExpense),
      hint: monthCalc.rationAuto ? "Auto: cook ke hisab se" : "Manual entry",
      tone: "text-amber-200",
    },
    {
      label: "Per thali",
      value: money2(monthCalc.perThali),
      hint: "Ration ÷ kul thali",
      tone: "text-violet-200",
    },
    {
      label: "Cook ke paas",
      value: money(monthCalc.cookHas),
      hint: "Ration ke liye balance",
    },
    {
      label: "Company se lena",
      value: money(monthCalc.companyPending),
      hint:
        monthCalc.companyPending < 0 ? "Company ne advance diya" : "Company ka pending bill",
      tone: monthCalc.companyPending > 0 ? "text-sky-200" : "text-white",
    },
  ];

  const ledgerPeople = monthCalc.people.filter(
    (p) => p.active || p.thali > 0 || p.paid > 0 || p.bill > 0 || Math.abs(p.prevDue) > 0.005,
  );
  const ledgerTotals = monthCalc.people.reduce(
    (acc, p) => ({
      thali: acc.thali + p.thali,
      bill: acc.bill + p.bill,
      prevDue: acc.prevDue + p.prevDue,
      paid: acc.paid + p.paid,
      due: acc.due + p.due,
    }),
    { thali: 0, bill: 0, prevDue: 0, paid: 0, due: 0 },
  );

  const yearHeaders = [
    "Mahina",
    "Company thali",
    "Bahar thali",
    "Sir Extra thali",
    "Kul thali",
    "Pichla bacha",
    "Company se aaya",
    "Extra se mila",
    "Cook ko diya",
    "Wapas mila",
    "Bacha paisa",
    "Lena baaki",
    "Ration kharcha",
    "Per thali",
    "Cook ke paas",
    "Company se lena",
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="animate-fade-up flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Monthly Hisab</p>
          <h2 className="mt-1 text-[24px] leading-tight font-extrabold tracking-tight text-white sm:text-[28px]">
            {info.monthName} {info.year} ka hisab
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed font-medium text-slate-400">
            Finance likhein — bill, bacha paisa aur baaki sab apne aap ban jata hai.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">
            <span className="live-dot" />
            Auto-save on
          </span>
          <span className="chip !border-emerald-400/20 !bg-emerald-400/[0.08] !text-emerald-300">
            {monthCalc.label}
          </span>
        </div>
      </div>

      {/* Year chart + finance */}
      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
        <Card className="animate-fade-up delay-1 p-4 sm:p-5">
          <PanelHeader
            title="Saal ka Cash Flow"
            sub="Dec-26 se Dec-27 • 13 mahine ka nichod"
          />
          <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[10.5px] font-semibold text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Company se aaya
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> Cook ko diya
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-teal-300" /> Bacha paisa
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 rounded-full bg-sky-400" /> Company se lena
            </span>
          </div>
          <ChartFrame height={300}>
            <YearFlowChart data={flowData} />
          </ChartFrame>
        </Card>

        <Card className="animate-fade-up delay-2 p-4 sm:p-5">
          <PanelHeader
            title="Paisa ka Hisab"
            sub={`${monthCalc.label} • haath se entry`}
            right={
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                <Wallet size={15} />
              </span>
            }
          />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <FinanceField
              label="Company se aaya"
              icon={Building2}
              tone="text-emerald-300"
              hint="Is mahine company se jo paisa mila."
            >
              <NumberField
                value={finance.companyReceived}
                onChange={(v) => setFinance({ companyReceived: Math.max(0, v ?? 0) })}
                prefix="₹"
                ariaLabel="Company se aaya"
              />
            </FinanceField>

            <FinanceField
              label="Cook ko diya"
              icon={ChefHat}
              tone="text-sky-300"
              hint="Ration ke liye cook ko jo diya."
            >
              <NumberField
                value={finance.cookGiven}
                onChange={(v) => setFinance({ cookGiven: Math.max(0, v ?? 0) })}
                prefix="₹"
                ariaLabel="Cook ko diya"
              />
            </FinanceField>

            <FinanceField
              label="Wapas mila"
              icon={Banknote}
              tone="text-violet-300"
              hint="Cook ne jo paisa wapas kiya."
            >
              <NumberField
                value={finance.cookReturned}
                onChange={(v) => setFinance({ cookReturned: Math.max(0, v ?? 0) })}
                prefix="₹"
                ariaLabel="Wapas mila"
              />
            </FinanceField>

            <FinanceField
              label="Ration kharcha"
              icon={PiggyBank}
              tone="text-amber-300"
              right={
                monthCalc.rationAuto ? (
                  <span className="chip !border-emerald-400/20 !bg-emerald-400/10 !px-2 !py-0.5 !text-[9.5px] !text-emerald-300">
                    Auto
                  </span>
                ) : (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 transition-colors hover:text-amber-200"
                    onClick={() => setFinance({ rationExpense: null })}
                    title="Auto value par wapas jayein"
                  >
                    <RotateCcw size={11} />
                    Auto karein
                  </button>
                )
              }
              hint={
                monthCalc.rationAuto
                  ? "Khali chhodein = Auto (cook ko diya − wapas mila)."
                  : "Manual value chal rahi hai. Khali karein = Auto."
              }
            >
              <NumberField
                value={finance.rationExpense}
                onChange={(v) => setFinance({ rationExpense: v == null ? null : Math.max(0, v) })}
                prefix="₹"
                allowEmpty
                placeholder="Auto"
                ariaLabel="Ration kharcha"
              />
            </FinanceField>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-[10.5px] font-medium text-slate-400">
            <span>
              Auto ration:{" "}
              <span className="num font-bold text-slate-200">{money(autoRation)}</span> (diya −
              wapas)
            </span>
            <span>
              Extra se mila:{" "}
              <span className="num font-bold text-slate-200">
                {money(monthCalc.extraReceived)}
              </span>
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="glass-inner rounded-xl p-2.5">
              <p className="text-[9.5px] font-extrabold tracking-wider text-slate-400 uppercase">
                Bacha paisa
              </p>
              <p
                className={cn(
                  "num mt-1 text-[14px] leading-tight font-extrabold",
                  monthCalc.remainingCash < 0 ? "text-rose-300" : "text-emerald-300",
                )}
              >
                {money(monthCalc.remainingCash)}
              </p>
            </div>
            <div className="glass-inner rounded-xl p-2.5">
              <p className="text-[9.5px] font-extrabold tracking-wider text-slate-400 uppercase">
                Company se lena
              </p>
              <p
                className={cn(
                  "num mt-1 text-[14px] leading-tight font-extrabold",
                  monthCalc.companyPending > 0 ? "text-sky-200" : "text-white",
                )}
              >
                {money(monthCalc.companyPending)}
              </p>
            </div>
            <div className="glass-inner rounded-xl p-2.5">
              <p className="text-[9.5px] font-extrabold tracking-wider text-slate-400 uppercase">
                Cook ke paas
              </p>
              <p className="num mt-1 text-[14px] leading-tight font-extrabold text-white">
                {money(monthCalc.cookHas)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Mahine ka Nichod */}
      <Card className="animate-fade-up delay-2 p-4 sm:p-5">
        <PanelHeader
          title="Mahine ka Nichod"
          sub={`${info.monthName} ${info.year} • saare numbers ek jagah`}
          right={
            <span className="chip">
              <UtensilsCrossed size={12} className="text-teal-300" />
              Kul {monthCalc.kulThali} thali
            </span>
          }
        />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-8">
          {tiles.map((t) => (
            <div
              key={t.label}
              className="glass-inner group relative overflow-hidden rounded-2xl p-3.5 transition-colors hover:border-white/[0.12]"
            >
              <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                {t.label}
              </p>
              <p
                className={cn(
                  "num mt-1.5 text-[17px] leading-none font-extrabold tracking-tight",
                  t.tone ?? "text-white",
                )}
              >
                {t.value}
              </p>
              <p className="mt-1.5 text-[10px] leading-snug font-medium text-slate-500">
                {t.hint}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Per-person ledger */}
      <Card className="animate-fade-up delay-3 overflow-hidden">
        <div className="p-4 pb-0 sm:p-5 sm:pb-0">
          <PanelHeader
            title={`Log ka Hisab — ${monthCalc.label}`}
            sub="Paisa Mila sirf Bahar aur Sir Extra ke liye edit hota hai (jab tak company na de)."
            right={
              <span className="chip">
                <ReceiptText size={12} className="text-emerald-300" />
                {ledgerPeople.length} log
              </span>
            }
          />
        </div>
        {ledgerPeople.length === 0 ? (
          <EmptyState
            icon={<UtensilsCrossed size={20} />}
            title="Is mahine koi hisab nahi"
            text="Khane wale add karein aur Daily Haazri mein thali likhein."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-separate border-spacing-0 text-xs">
              <thead>
                <tr className="bg-white/[0.02]">
                  <th className={cn(TH_CLASS, "text-left")}>Khane wala</th>
                  <th className={cn(TH_CLASS, "text-left")}>Type</th>
                  <th className={cn(TH_CLASS, "text-right")}>Kul Thali</th>
                  <th className={cn(TH_CLASS, "text-right")}>Is mahine ka Paisa</th>
                  <th className={cn(TH_CLASS, "text-right")}>Pichla Baaki</th>
                  <th className={cn(TH_CLASS, "text-right")}>Paisa Mila</th>
                  <th className={cn(TH_CLASS, "text-right")}>Kul Baaki</th>
                </tr>
              </thead>
              <tbody>
                {ledgerPeople.map((p) => {
                  const meta = TYPE_META[p.type as PersonType];
                  return (
                    <tr key={p.id} className="transition-colors hover:bg-white/[0.02]">
                      <td className={TD_CLASS}>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={p.name} type={p.type} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-bold text-slate-100">
                              {p.name}
                            </p>
                            {!p.active ? (
                              <p className="text-[9.5px] font-semibold text-slate-500">
                                Inactive
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className={TD_CLASS}>
                        <TypeBadge type={p.type} />
                      </td>
                      <td className={cn(TD_CLASS, "num text-right text-[13px] font-extrabold text-white")}>
                        {p.thali}
                      </td>
                      <td className={cn(TD_CLASS, "num text-right font-semibold text-slate-200")}>
                        {money(p.bill)}
                        <span className="ml-1.5 text-[10px] font-medium text-slate-500">
                          @{money(p.rate)}
                        </span>
                      </td>
                      <td className={cn(TD_CLASS, "num text-right font-semibold text-slate-300")}>
                        {money(p.prevDue)}
                      </td>
                      <td className={cn(TD_CLASS, "text-right")}>
                        {p.selfPay ? (
                          <div className="flex justify-end">
                            <NumberField
                              value={p.paid}
                              onChange={(v) => setPaid(p.id, v ?? 0)}
                              prefix="₹"
                              ariaLabel={`${p.name} ka paisa mila`}
                              className="!w-[112px] !rounded-lg"
                              inputClassName="!py-1.5 !text-right !text-[12px]"
                            />
                          </div>
                        ) : (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap",
                              meta.bg,
                              meta.border,
                              meta.text,
                            )}
                          >
                            Company degi
                          </span>
                        )}
                      </td>
                      <td
                        className={cn(
                          TD_CLASS,
                          "num text-right text-[13px] font-extrabold",
                          p.due > 0 ? "text-rose-300" : "text-emerald-300",
                        )}
                      >
                        {money(p.due)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-emerald-400/[0.05]">
                  <td className="sticky left-0 border-t border-white/[0.1] px-3 py-3 text-[11px] font-extrabold text-white">
                    Kul jod
                    <span className="ml-1.5 text-[10px] font-semibold text-slate-400">
                      ({monthCalc.people.length} log)
                    </span>
                  </td>
                  <td className="border-t border-white/[0.1] px-3 py-3" />
                  <td className="num border-t border-white/[0.1] px-3 py-3 text-right text-[13px] font-extrabold text-white">
                    {ledgerTotals.thali}
                  </td>
                  <td className="num border-t border-white/[0.1] px-3 py-3 text-right font-extrabold text-white">
                    {money(ledgerTotals.bill)}
                  </td>
                  <td className="num border-t border-white/[0.1] px-3 py-3 text-right font-extrabold text-slate-200">
                    {money(ledgerTotals.prevDue)}
                  </td>
                  <td className="num border-t border-white/[0.1] px-3 py-3 text-right font-extrabold text-emerald-300">
                    {money(ledgerTotals.paid)}
                  </td>
                  <td className="num border-t border-white/[0.1] px-3 py-3 text-right text-[13px] font-extrabold text-rose-300">
                    {money(ledgerTotals.due)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-3 text-[10.5px] font-medium text-slate-500 sm:px-5">
          <span>
            Company wale logon ka paisa company deti hai — unka baaki jama hota rehta hai.
          </span>
          <span className="num">
            Bahar + Sir ka total baaki:{" "}
            <span className="font-bold text-rose-300">{money(monthCalc.receivable)}</span>
          </span>
        </div>
      </Card>

      {/* 13-month table */}
      <Card className="animate-fade-up delay-4 overflow-hidden">
        <div className="p-4 pb-3 sm:p-5 sm:pb-3">
          <PanelHeader
            title="Saal ka Hisab — 13 mahine"
            sub="Dec-26 se Dec-27 • Kisi bhi row par click karke us mahine ka hisab kholein."
            right={
              <span className="chip">
                <HandCoins size={12} className="text-emerald-300" />
                Saal ka bacha {money(year.total.remainingCash)}
              </span>
            }
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1480px] border-separate border-spacing-0 text-xs">
            <thead>
              <tr className="bg-white/[0.02]">
                {yearHeaders.map((h, i) => (
                  <th
                    key={h}
                    className={cn(
                      TH_CLASS,
                      "text-right",
                      i === 0 &&
                        "sticky left-0 z-20 min-w-[92px] border-r border-r-white/[0.06] bg-[#0a1526] text-left",
                    )}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {year.months.map((m) => {
                const selected = m.key === month;
                return (
                  <tr
                    key={m.key}
                    onClick={() => setMonth(m.key)}
                    title={`${m.info.monthName} ${m.info.year} ka hisab kholein`}
                    className={cn(
                      "group cursor-pointer transition-colors",
                      selected ? "bg-emerald-400/[0.07]" : "hover:bg-white/[0.025]",
                    )}
                  >
                    <td
                      className={cn(
                        "sticky left-0 z-10 border-r border-r-white/[0.06] border-b border-b-white/[0.05] px-3 py-2.5 text-left transition-colors",
                        selected
                          ? "border-l-2 border-l-emerald-400 bg-[#0a211d]"
                          : "bg-[#081221] group-hover:bg-[#0b1a2c]",
                      )}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMonth(m.key);
                        }}
                        className="flex w-full items-center gap-2 text-left"
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 flex-none rounded-full",
                            selected ? "bg-emerald-400" : m.hasData ? "bg-slate-500" : "bg-slate-700",
                          )}
                        />
                        <span
                          className={cn(
                            "num text-[11.5px] font-extrabold",
                            selected ? "text-emerald-200" : "text-slate-200",
                          )}
                        >
                          {m.label}
                        </span>
                      </button>
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-semibold text-slate-300")}>
                      {num(m.companyThali)}
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-semibold text-slate-300")}>
                      {num(m.baharThali)}
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-semibold text-slate-300")}>
                      {num(m.sirExtraThali)}
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-extrabold text-white")}>
                      {num(m.kulThali)}
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-semibold text-slate-300")}>
                      {money(m.prevCash)}
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-semibold text-emerald-200/90")}>
                      {money(m.companyReceived)}
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-semibold text-amber-200/90")}>
                      {money(m.extraReceived)}
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-semibold text-sky-200/90")}>
                      {money(m.cookGiven)}
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-semibold text-violet-200/90")}>
                      {money(m.cookReturned)}
                    </td>
                    <td
                      className={cn(
                        TD_CLASS,
                        "num text-right font-extrabold",
                        m.remainingCash < 0 ? "text-rose-300" : "text-emerald-300",
                      )}
                    >
                      {money(m.remainingCash)}
                    </td>
                    <td
                      className={cn(
                        TD_CLASS,
                        "num text-right font-semibold",
                        m.receivable > 0 ? "text-rose-300" : "text-slate-300",
                      )}
                    >
                      {money(m.receivable)}
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-semibold text-slate-300")}>
                      {money(m.rationExpense)}
                      {m.rationAuto ? (
                        <span className="ml-1 text-[9px] font-bold text-emerald-400/70">A</span>
                      ) : null}
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-semibold text-violet-200/90")}>
                      {m.kulThali > 0 ? money2(m.perThali) : "—"}
                    </td>
                    <td className={cn(TD_CLASS, "num text-right font-semibold text-slate-300")}>
                      {money(m.cookHas)}
                    </td>
                    <td
                      className={cn(
                        TD_CLASS,
                        "num text-right font-extrabold",
                        m.companyPending > 0 ? "text-sky-200" : "text-slate-200",
                      )}
                    >
                      {money(m.companyPending)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-emerald-400/[0.07] font-extrabold">
                <td className="sticky left-0 z-20 border-t border-r border-t-white/[0.15] border-r-white/[0.06] bg-[#0a211d] px-3 py-3 text-left text-[11px] tracking-wider text-emerald-200 uppercase">
                  TOTAL
                </td>
                {[
                  num(year.total.companyThali),
                  num(year.total.baharThali),
                  num(year.total.sirExtraThali),
                  num(year.total.kulThali),
                  money(year.total.prevCash),
                  money(year.total.companyReceived),
                  money(year.total.extraReceived),
                  money(year.total.cookGiven),
                  money(year.total.cookReturned),
                  money(year.total.remainingCash),
                  money(year.total.receivable),
                  money(year.total.rationExpense),
                  year.total.kulThali > 0 ? money2(year.total.perThali) : "—",
                  money(year.total.cookHas),
                  money(year.total.companyPending),
                ].map((val, i) => (
                  <td
                    key={i}
                    className={cn(
                      "num border-t border-t-white/[0.15] border-b-0 px-3 py-3 text-right text-[11.5px] text-white",
                      i === 3 && "text-teal-200",
                      i === 9 && "text-emerald-300",
                      i === 10 && "text-rose-300",
                      i === 14 && "text-sky-200",
                    )}
                  >
                    {val}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-3 text-[10.5px] font-medium text-slate-500 sm:px-5">
          <span>
            TOTAL row: thali aur paisa ka jod. Bacha paisa, Cook ke paas aur Company se lena
            aakhri mahine ke balance hain. &quot;A&quot; = auto ration.
          </span>
          <span className="num">
            Saal ka per thali:{" "}
            <span className="font-bold text-violet-200">
              {year.total.kulThali > 0 ? money2(year.total.perThali) : "—"}
            </span>
          </span>
        </div>
      </Card>
    </div>
  );
}
