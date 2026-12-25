"use client";

import { useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Building2,
  ChefHat,
  CircleCheck,
  CookingPot,
  HandCoins,
  Info,
  ReceiptText,
  Sparkles,
  Trophy,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import { ChartFrame, ThaliAreaChart, ThaliDonut } from "./charts";
import { useApp } from "./app-context";
import { Avatar, Card, EmptyState, ProgressRing, TYPE_META, useCountUp } from "./ui";
import { cn } from "@/lib/cn";
import { money, money2, num, pct } from "@/lib/format";
import { todayParts, weekdayOf } from "@/lib/months";

type Accent = "emerald" | "sky" | "amber" | "violet" | "rose" | "teal";

const subscribeNotice = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  window.addEventListener("mess-demo-notice", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("mess-demo-notice", onChange);
  };
};
const getNoticeSnapshot = () => {
  try {
    return window.localStorage.getItem("mess-demo-notice-dismissed") === "1";
  } catch {
    return false;
  }
};
const getNoticeServerSnapshot = () => false;

const ACCENT: Record<Accent, { icon: string; glow: string; bar: string }> = {
  emerald: {
    icon: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
    glow: "bg-emerald-400/20",
    bar: "from-emerald-400 to-teal-500",
  },
  sky: {
    icon: "border-sky-400/25 bg-sky-400/10 text-sky-300",
    glow: "bg-sky-400/20",
    bar: "from-sky-400 to-blue-500",
  },
  amber: {
    icon: "border-amber-400/25 bg-amber-400/10 text-amber-300",
    glow: "bg-amber-400/20",
    bar: "from-amber-300 to-orange-500",
  },
  violet: {
    icon: "border-violet-400/25 bg-violet-400/10 text-violet-300",
    glow: "bg-violet-400/20",
    bar: "from-violet-400 to-purple-500",
  },
  rose: {
    icon: "border-rose-400/25 bg-rose-400/10 text-rose-300",
    glow: "bg-rose-400/20",
    bar: "from-rose-400 to-pink-500",
  },
  teal: {
    icon: "border-teal-400/25 bg-teal-400/10 text-teal-300",
    glow: "bg-teal-400/20",
    bar: "from-teal-300 to-cyan-500",
  },
};

function DeltaChip({
  cur,
  prev,
  goodWhenUp = true,
}: {
  cur: number;
  prev: number | null | undefined;
  goodWhenUp?: boolean;
}) {
  if (prev === null || prev === undefined) return null;
  const diff = cur - prev;
  if (Math.abs(prev) < 0.005) {
    return (
      <span className="chip !px-2 !py-0.5 !text-[10px] text-slate-400">
        {Math.abs(cur) < 0.005 ? "0%" : "Naya"}
      </span>
    );
  }
  const p = Math.abs(diff / prev) * 100;
  const up = diff >= 0;
  const good = up === goodWhenUp;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold",
        good ? "bg-emerald-400/10 text-emerald-300" : "bg-rose-400/10 text-rose-300",
      )}
    >
      <Icon size={11} />
      {up ? "+" : "−"}
      {Math.min(999, Math.round(p))}%
    </span>
  );
}

function KpiCard({
  label,
  value,
  format,
  sub,
  icon: Icon,
  accent,
  prev,
  goodWhenUp,
  delay,
}: {
  label: string;
  value: number;
  format: "money" | "money2" | "num";
  sub: string;
  icon: ComponentType<{ size?: number | string; className?: string }>;
  accent: Accent;
  prev?: number | null;
  goodWhenUp?: boolean;
  delay: string;
}) {
  const animated = useCountUp(value);
  const a = ACCENT[accent];
  const display =
    format === "money" ? money(animated) : format === "money2" ? money2(animated) : num(animated);

  return (
    <Card
      className={cn(
        "animate-fade-up group relative overflow-hidden p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/[0.14] sm:p-5",
        delay,
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full opacity-50 blur-2xl transition-opacity duration-300 group-hover:opacity-90",
          a.glow,
        )}
      />
      <div className="relative flex items-start justify-between gap-2">
        <span
          className={cn(
            "flex h-9 w-9 flex-none items-center justify-center rounded-xl border",
            a.icon,
          )}
        >
          <Icon size={17} />
        </span>
        <DeltaChip cur={value} prev={prev} goodWhenUp={goodWhenUp} />
      </div>
      <p className="relative mt-3.5 text-[11px] font-bold tracking-wide text-slate-400 uppercase">
        {label}
      </p>
      <p className="num relative mt-1 text-[25px] leading-none font-extrabold tracking-tight text-white sm:text-[27px]">
        {display}
      </p>
      <p className="relative mt-2 truncate text-[11px] font-medium text-slate-400">{sub}</p>
      <div
        className={cn(
          "absolute bottom-0 left-5 h-[2px] w-10 rounded-full bg-gradient-to-r opacity-70 transition-all duration-300 group-hover:w-20",
          a.bar,
        )}
      />
    </Card>
  );
}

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

export default function Dashboard() {
  const { state, year, monthCalc, go } = useApp();
  const info = monthCalc.info;
  const idx = year.months.findIndex((m) => m.key === monthCalc.key);
  const prev = idx > 0 ? year.months[idx - 1] : null;

  const noticeDismissed = useSyncExternalStore(
    subscribeNotice,
    getNoticeSnapshot,
    getNoticeServerSnapshot,
  );

  const [localNoticeDismissed, setLocalNoticeDismissed] = useState(false);
  const hideNotice = noticeDismissed || localNoticeDismissed;
  const dismissNotice = () => {
    try {
      window.localStorage.setItem("mess-demo-notice-dismissed", "1");
    } catch {
      // localStorage can be blocked; hidden below until reload.
    }
    setLocalNoticeDismissed(true);
    window.dispatchEvent(new Event("mess-demo-notice"));
  };

  const today = todayParts();
  const isTodayMonth = today.key === monthCalc.key;
  const todayRow = isTodayMonth
    ? monthCalc.dayTotals.find((d) => d.day === today.day)
    : undefined;
  const withData = [...monthCalc.dayTotals].reverse().find((d) => d.total > 0);
  const focus = todayRow ?? withData ?? monthCalc.dayTotals[0];
  const focusTitle = isTodayMonth
    ? "Aaj ki haazri"
    : withData
      ? "Aakhri haazri"
      : "Is mahine ki haazri";
  const focusDate = `${weekdayOf(info, focus.day)}, ${focus.day} ${info.short}`;

  let elapsed = 0;
  if (today.key > monthCalc.key) elapsed = info.days;
  else if (today.key === monthCalc.key) elapsed = today.day;
  const progress = Math.round((elapsed / info.days) * 100);

  const activeCount = state.people.filter((p) => p.active).length;
  const kpis: Array<{
    label: string;
    value: number;
    format: "money" | "money2" | "num";
    sub: string;
    icon: ComponentType<{ size?: number | string; className?: string }>;
    accent: Accent;
    prev?: number | null;
    goodWhenUp?: boolean;
  }> = [
    {
      label: "Bacha paisa",
      value: monthCalc.remainingCash,
      format: "money",
      sub: "Haath mein bacha hua cash",
      icon: Wallet,
      accent: "emerald",
      prev: prev?.remainingCash,
      goodWhenUp: true,
    },
    {
      label: "Kul thali",
      value: monthCalc.kulThali,
      format: "num",
      sub: "Is mahine ki sab thali",
      icon: UtensilsCrossed,
      accent: "sky",
      prev: prev?.kulThali,
      goodWhenUp: true,
    },
    {
      label: "Ration kharcha",
      value: monthCalc.rationExpense,
      format: "money",
      sub: monthCalc.rationAuto ? "Auto: cook ke diya − wapas" : "Manual entry (aapne likha)",
      icon: CookingPot,
      accent: "amber",
      prev: prev?.rationExpense,
      goodWhenUp: false,
    },
    {
      label: "Per thali",
      value: monthCalc.perThali,
      format: "money2",
      sub: "Ration ÷ kul thali",
      icon: ReceiptText,
      accent: "violet",
      prev: prev?.perThali,
      goodWhenUp: false,
    },
    {
      label: "Lena baaki",
      value: monthCalc.receivable,
      format: "money",
      sub: "Bahar + Sir se lena hai",
      icon: HandCoins,
      accent: "rose",
      prev: prev?.receivable,
      goodWhenUp: false,
    },
    {
      label: "Company se lena",
      value: monthCalc.companyPending,
      format: "money",
      sub:
        monthCalc.companyPending < 0
          ? "Company ne advance diya hai"
          : "Company ka pending bill",
      icon: Building2,
      accent: "teal",
      prev: prev?.companyPending,
      goodWhenUp: true,
    },
  ];

  const areaData = monthCalc.dayTotals.map((d) => ({
    name: String(d.day),
    company: d.company,
    bahar: d.bahar,
    sirExtra: d.sirExtra,
    total: d.total,
  }));

  const donutData = [
    { name: TYPE_META.COMPANY.label, value: monthCalc.companyThali, color: TYPE_META.COMPANY.hex },
    { name: TYPE_META.BAHAR.label, value: monthCalc.baharThali, color: TYPE_META.BAHAR.hex },
    { name: TYPE_META.SIR_EXTRA.label, value: monthCalc.sirExtraThali, color: TYPE_META.SIR_EXTRA.hex },
  ];

  const flowItems: Array<{
    label: string;
    value: number;
    color: string;
    icon: ComponentType<{ size?: number | string; className?: string }>;
  }> = [
    { label: "Company se aaya", value: monthCalc.companyReceived, color: "#34D399", icon: Building2 },
    { label: "Extra se mila", value: monthCalc.extraReceived, color: "#FBBF24", icon: HandCoins },
    { label: "Cook ko diya", value: monthCalc.cookGiven, color: "#38BDF8", icon: ChefHat },
    { label: "Wapas mila", value: monthCalc.cookReturned, color: "#A78BFA", icon: Banknote },
  ];
  const flowMax = Math.max(1, ...flowItems.map((f) => f.value));

  const topEaters = [...monthCalc.people]
    .filter((p) => p.thali > 0)
    .sort((a, b) => b.thali - a.thali)
    .slice(0, 5);
  const maxThali = Math.max(1, ...topEaters.map((p) => p.thali));

  const dues = [...monthCalc.people]
    .filter((p) => p.selfPay && p.due > 0)
    .sort((a, b) => b.due - a.due)
    .slice(0, 5);

  return (
    <div className="space-y-4 sm:space-y-5">
      {state.demo && !hideNotice ? (
        <div className="glass animate-fade-up flex items-start gap-3 rounded-2xl border-sky-400/20 bg-sky-400/[0.05] px-4 py-3">
          <span className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-lg border border-sky-400/25 bg-sky-400/10 text-sky-300">
            <Info size={14} />
          </span>
          <p className="flex-1 text-xs leading-relaxed font-medium text-slate-300">
            <span className="font-bold text-sky-200">Ye sample data hai.</span> Dec 2026 ke
            1–25 din ka demo hisab bhara hua hai, taaki charts dikh sakein. Apna asli hisab
            shuru karne ke liye Setting mein jayein aur &quot;Reset to blank&quot; dabayein.
          </p>
          <div className="flex flex-none items-center gap-1">
            <button
              type="button"
              className="btn btn-ghost btn-sm hidden sm:inline-flex"
              onClick={() => go("setting")}
            >
              Setting kholein
            </button>
            <button
              type="button"
              className="icon-btn !h-8 !w-8 border-transparent !bg-transparent"
              aria-label="Notice band karein"
              onClick={dismissNotice}
            >
              <X size={15} />
            </button>
          </div>
        </div>
      ) : null}

      {/* Hero */}
      <section className="glass hero-card animate-fade-up">
        <div className="relative z-10 grid gap-7 p-5 sm:p-7 xl:grid-cols-[1.15fr_auto] xl:items-center xl:p-8">
          <div className="min-w-0">
            <span className="chip border-emerald-400/20 bg-emerald-400/[0.08] !text-[10px] !tracking-[0.14em] text-emerald-200 uppercase">
              <Sparkles size={12} />
              Om Infra Banetha • Mess Accounts
            </span>
            <h1 className="mt-4 text-[32px] leading-[1.06] font-extrabold tracking-[-0.03em] text-white sm:text-[42px] xl:text-[48px]">
              Mess ka hisab,
              <br />
              <span className="grad-text">ek nazar mein.</span>
            </h1>
            <p className="mt-3.5 max-w-xl text-[13px] leading-relaxed font-medium text-slate-300/85 sm:text-sm">
              Roz ki haazri, thali ka hisab aur cash — sab apne aap.{" "}
              <span className="font-bold text-slate-100">
                {info.monthName} {info.year}
              </span>{" "}
              ka poora nichod niche dekhein.
            </p>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <div className="glass-inner flex items-center gap-2.5 rounded-xl px-3 py-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-400/10 text-sky-300">
                  <UtensilsCrossed size={14} />
                </span>
                <div>
                  <p className="num text-sm leading-none font-extrabold text-white">
                    {num(monthCalc.kulThali)}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-slate-400">Kul thali</p>
                </div>
              </div>
              <div className="glass-inner flex items-center gap-2.5 rounded-xl px-3 py-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-400/10 text-violet-300">
                  <ReceiptText size={14} />
                </span>
                <div>
                  <p className="num text-sm leading-none font-extrabold text-white">
                    {money2(monthCalc.perThali)}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-slate-400">Per thali</p>
                </div>
              </div>
              <div className="glass-inner flex items-center gap-2.5 rounded-xl px-3 py-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
                  <Wallet size={14} />
                </span>
                <div>
                  <p className="num text-sm leading-none font-extrabold text-white">
                    {activeCount}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-slate-400">
                    Active khane wale
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button type="button" className="btn btn-primary" onClick={() => go("haazri")}>
                Haazri bharo
                <ArrowRight size={15} />
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => go("hisab")}>
                <Wallet size={15} />
                Monthly hisab
              </button>
              <button
                type="button"
                className="btn hidden text-emerald-300 hover:bg-emerald-400/[0.07] sm:inline-flex"
                onClick={() => go("setting")}
              >
                <Sparkles size={14} />
                Rate aur setting
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-center lg:gap-5">
            <ProgressRing value={progress} size={166} stroke={11}>
              <p className="num text-[30px] leading-none font-extrabold tracking-tight text-white">
                {elapsed}
                <span className="text-base font-bold text-slate-400">/{info.days}</span>
              </p>
              <p className="mt-1 text-[10px] font-bold tracking-[0.16em] text-slate-400 uppercase">
                din
              </p>
              <span className="chip mt-2 !border-emerald-400/20 !bg-emerald-400/10 !px-2 !py-0.5 !text-[10px] !text-emerald-300">
                {progress}% mahina
              </span>
            </ProgressRing>

            <div className="glass-inner w-full rounded-2xl p-4 sm:w-[216px]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-extrabold tracking-wider text-emerald-300/90 uppercase">
                    {focusTitle}
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-white">{focusDate}</p>
                </div>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.04] text-slate-300">
                  <UtensilsCrossed size={14} />
                </span>
              </div>

              <div className="mt-3.5 space-y-2">
                {(["COMPANY", "BAHAR", "SIR_EXTRA"] as const).map((type) => {
                  const val =
                    type === "COMPANY"
                      ? focus.company
                      : type === "BAHAR"
                        ? focus.bahar
                        : focus.sirExtra;
                  return (
                    <div key={type} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-semibold text-slate-300">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: TYPE_META[type].hex }}
                        />
                        {TYPE_META[type].label}
                      </span>
                      <span className="num font-extrabold text-white">{val}</span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-white/[0.06]">
                {focus.total > 0 ? (
                  <>
                    <span
                      className="bg-emerald-400"
                      style={{ width: `${(focus.company / focus.total) * 100}%` }}
                    />
                    <span
                      className="bg-amber-400"
                      style={{ width: `${(focus.bahar / focus.total) * 100}%` }}
                    />
                    <span
                      className="bg-violet-400"
                      style={{ width: `${(focus.sirExtra / focus.total) * 100}%` }}
                    />
                  </>
                ) : null}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
                <span className="text-[11px] font-bold text-slate-400">Kul thali</span>
                <span className="num text-lg leading-none font-extrabold text-white">
                  {focus.total}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-6">
        {kpis.map((k, i) => (
          <KpiCard
            key={k.label}
            label={k.label}
            value={k.value}
            format={k.format}
            sub={k.sub}
            icon={k.icon}
            accent={k.accent}
            prev={k.prev}
            goodWhenUp={k.goodWhenUp}
            delay={`delay-${Math.min(4, (i % 5) + 1)}`}
          />
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Card className="animate-fade-up delay-2 p-4 sm:p-5">
          <PanelHeader
            title="Roz ki Thali"
            sub={`${info.monthName} ${info.year} • har din ki haazri`}
            right={
              <div className="flex flex-wrap items-center gap-2">
                {(["COMPANY", "BAHAR", "SIR_EXTRA"] as const).map((type) => (
                  <span key={type} className="chip !px-2 !py-1 !text-[10px]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: TYPE_META[type].hex }}
                    />
                    {TYPE_META[type].label}
                    <span className="num ml-0.5 font-extrabold text-slate-200">
                      {type === "COMPANY"
                        ? monthCalc.companyThali
                        : type === "BAHAR"
                          ? monthCalc.baharThali
                          : monthCalc.sirExtraThali}
                    </span>
                  </span>
                ))}
              </div>
            }
          />
          <ChartFrame height={272}>
            <ThaliAreaChart data={areaData} />
          </ChartFrame>
        </Card>

        <Card className="animate-fade-up delay-3 p-4 sm:p-5">
          <PanelHeader title="Thali Mix" sub="Type ke hisab se hissa" />
          <ThaliDonut data={donutData} total={monthCalc.kulThali} />
          <div className="mt-4 space-y-2.5">
            {donutData.map((d) => (
              <div key={d.name} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                  <span
                    className="h-2.5 w-2.5 flex-none rounded-full"
                    style={{ background: d.color }}
                  />
                  {d.name}
                </span>
                <span className="flex items-center gap-2">
                  <span className="num text-xs font-extrabold text-white">{d.value}</span>
                  <span className="num w-9 text-right text-[11px] font-semibold text-slate-400">
                    {pct(d.value, monthCalc.kulThali)}%
                  </span>
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-2.5">
            <span className="text-[11px] font-bold text-slate-400">Is mahine ka ration</span>
            <span className="num text-sm font-extrabold text-amber-300">
              {money(monthCalc.rationExpense)}
            </span>
          </div>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="animate-fade-up delay-2 p-4 sm:p-5">
          <PanelHeader title="Paisa ka Flow" sub="Is mahine ka cash movement" />
          <div className="space-y-4">
            {flowItems.map((item) => {
              const Icon = item.icon;
              const width = item.value > 0 ? Math.max(3, (item.value / flowMax) * 100) : 0;
              return (
                <div key={item.label}>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                      <span
                        className="flex h-7 w-7 flex-none items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.035]"
                        style={{ color: item.color }}
                      >
                        <Icon size={13} />
                      </span>
                      {item.label}
                    </span>
                    <span className="num text-[13px] font-extrabold text-white">
                      {money(item.value)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${width}%`,
                        background: `linear-gradient(90deg, ${item.color}, ${item.color}88)`,
                        boxShadow: `0 0 14px ${item.color}55`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex items-center justify-between rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.06] px-3.5 py-3">
            <div>
              <p className="text-[10.5px] font-bold tracking-wider text-emerald-200/80 uppercase">
                Bacha paisa
              </p>
              <p className="mt-0.5 text-[10.5px] font-medium text-slate-400">
                Pichla bacha {money(monthCalc.prevCash)}
              </p>
            </div>
            <p
              className={cn(
                "num text-lg font-extrabold tracking-tight",
                monthCalc.remainingCash < 0 ? "text-rose-300" : "text-emerald-300",
              )}
            >
              {money(monthCalc.remainingCash)}
            </p>
          </div>
        </Card>

        <Card className="animate-fade-up delay-3 p-4 sm:p-5">
          <PanelHeader
            title="Top Khane Wale"
            sub="Is mahine sabse zyada thali"
            right={
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
                <Trophy size={15} />
              </span>
            }
          />
          {topEaters.length === 0 ? (
            <EmptyState
              icon={<UtensilsCrossed size={20} />}
              title="Abhi koi thali nahi"
              text="Daily Haazri mein thali likhein, phir yahan naam dikhenge."
              action={
                <button type="button" className="btn btn-soft btn-sm" onClick={() => go("haazri")}>
                  Haazri kholein
                </button>
              }
            />
          ) : (
            <div className="space-y-3.5">
              {topEaters.map((p, i) => (
                <div key={p.id} className="flex items-center gap-3">
                  <span
                    className={cn(
                      "num w-5 flex-none text-center text-[11px] font-extrabold",
                      i === 0 ? "text-amber-300" : "text-slate-500",
                    )}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <Avatar name={p.name} type={p.type} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-slate-100">{p.name}</p>
                      <span className="num flex-none text-xs font-extrabold text-white">
                        {p.thali}
                        <span className="ml-1 text-[10px] font-semibold text-slate-400">
                          thali
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                      <div
                        className={cn(
                          "h-full rounded-full bg-gradient-to-r",
                          TYPE_META[p.type].gradient,
                        )}
                        style={{ width: `${Math.max(6, (p.thali / maxThali) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {topEaters.length > 0 ? (
            <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] font-semibold text-slate-400">
              <span>Company + Bahar + Sir Extra</span>
              <span className="num font-extrabold text-slate-200">
                {monthCalc.kulThali} thali
              </span>
            </div>
          ) : null}
        </Card>

        <Card className="animate-fade-up delay-4 p-4 sm:p-5">
          <PanelHeader
            title="Lena Baaki"
            sub="Bahar aur Sir se pending paisa"
            right={
              <span className="chip !border-rose-400/20 !bg-rose-400/10 !text-rose-300">
                <HandCoins size={12} />
                {money(monthCalc.receivable)}
              </span>
            }
          />
          {dues.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                <CircleCheck size={22} />
              </div>
              <p className="text-sm font-bold text-slate-100">Sab ka hisab clear hai</p>
              <p className="mt-1 max-w-[220px] text-[11.5px] leading-relaxed text-slate-400">
                Bahar aur Sir Extra ka koi paisa baaki nahi hai.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {dues.map((p) => (
                <div key={p.id} className="flex items-center gap-3">
                  <Avatar name={p.name} type={p.type} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-100">{p.name}</p>
                    <p className="num mt-0.5 truncate text-[10.5px] font-medium text-slate-400">
                      Bill {money(p.bill + p.prevDue)} − Mila {money(p.paid)}
                    </p>
                  </div>
                  <span className="num flex-none text-[13px] font-extrabold text-rose-300">
                    {money(p.due)}
                  </span>
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm mt-4 w-full"
            onClick={() => go("hisab")}
          >
            Poora hisab dekhein
            <ArrowRight size={13} />
          </button>
        </Card>
      </div>

      {monthCalc.kulThali === 0 ? (
        <div className="glass flex flex-col items-center justify-between gap-3 rounded-2xl px-5 py-4 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
              <UtensilsCrossed size={16} />
            </span>
            <p className="text-xs leading-relaxed font-medium text-slate-300">
              <span className="font-bold text-white">{monthCalc.label}</span> mein abhi koi
              thali nahi likhi hai. Haazri bharne par hisab apne aap ban jayega.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-soft btn-sm flex-none"
            onClick={() => go("haazri")}
          >
            Haazri bharein
            <ArrowRight size={13} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
