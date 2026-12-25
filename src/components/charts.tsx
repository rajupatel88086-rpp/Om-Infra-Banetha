"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { compactMoney, money, money2, num } from "@/lib/format";

const AXIS_TICK = { fill: "#8092ab", fontSize: 10, fontWeight: 600 };
const GRID_STROKE = "rgba(255,255,255,0.06)";

const subscribeNoop = () => () => undefined;
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/** Recharts needs a real browser width; render a placeholder until mounted. */
export function ChartFrame({
  height = 280,
  children,
}: {
  height?: number;
  children: ReactNode;
}) {
  const ready = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  if (!ready) {
    return (
      <div style={{ height }} className="flex w-full items-center justify-center">
        <div className="h-full w-full animate-pulse rounded-2xl bg-white/[0.03]" />
      </div>
    );
  }
  return (
    <div style={{ height }} className="w-full min-w-0">
      {children}
    </div>
  );
}

interface TipItem {
  name?: string | number;
  value?: number | string | null;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

export interface ChartTipProps {
  active?: boolean;
  payload?: readonly TipItem[];
  label?: string | number;
  money?: boolean;
  decimals?: boolean;
  labelPrefix?: string;
}

export function ChartTip({
  active,
  payload,
  label,
  money: showMoney,
  decimals,
  labelPrefix,
}: ChartTipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="min-w-[160px] rounded-xl border border-white/10 bg-[#0B1526]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl">
      {label !== undefined ? (
        <p className="mb-1.5 text-[10.5px] font-bold tracking-wider text-slate-400 uppercase">
          {labelPrefix}
          {label}
        </p>
      ) : null}
      <div className="space-y-1">
        {payload.map((item, i) => {
          const raw = Number(item.value ?? 0);
          return (
            <div key={i} className="flex items-center justify-between gap-5 text-xs">
              <span className="flex items-center gap-2 text-slate-300">
                <span
                  className="h-2 w-2 flex-none rounded-full"
                  style={{ background: item.color ?? "#34D399" }}
                />
                {item.name}
              </span>
              <span className="num font-bold text-white">
                {showMoney
                  ? decimals
                    ? money2(raw)
                    : money(raw)
                  : num(raw)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface ThaliDayPoint {
  name: string;
  company: number;
  bahar: number;
  sirExtra: number;
  total: number;
}

export function ThaliAreaChart({ data }: { data: ThaliDayPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="gCompany" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" stopOpacity={0.5} />
            <stop offset="100%" stopColor="#34D399" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="gBahar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FBBF24" stopOpacity={0.42} />
            <stop offset="100%" stopColor="#FBBF24" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="gSir" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A78BFA" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#A78BFA" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 6" vertical={false} stroke={GRID_STROKE} />
        <XAxis
          dataKey="name"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          minTickGap={18}
          tickMargin={8}
        />
        <YAxis
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          width={40}
        />
        <Tooltip
          cursor={{ stroke: "rgba(255,255,255,0.16)", strokeWidth: 1 }}
          content={<ChartTip labelPrefix="Din " />}
        />
        <Area
          type="monotone"
          dataKey="company"
          name="Company"
          stackId="1"
          stroke="#34D399"
          strokeWidth={2}
          fill="url(#gCompany)"
          activeDot={{ r: 3.5, strokeWidth: 0 }}
        />
        <Area
          type="monotone"
          dataKey="bahar"
          name="Bahar"
          stackId="1"
          stroke="#FBBF24"
          strokeWidth={2}
          fill="url(#gBahar)"
          activeDot={{ r: 3.5, strokeWidth: 0 }}
        />
        <Area
          type="monotone"
          dataKey="sirExtra"
          name="Sir Extra"
          stackId="1"
          stroke="#A78BFA"
          strokeWidth={2}
          fill="url(#gSir)"
          activeDot={{ r: 3.5, strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export interface DonutDatum {
  name: string;
  value: number;
  color: string;
}

export function ThaliDonut({
  data,
  total,
}: {
  data: DonutDatum[];
  total: number;
}) {
  if (total <= 0) {
    return (
      <div className="relative mx-auto flex h-[210px] w-[210px] items-center justify-center rounded-full border-[14px] border-white/[0.05]">
        <div className="text-center">
          <p className="num text-2xl font-extrabold text-slate-500">0</p>
          <p className="mt-0.5 text-[11px] font-semibold text-slate-500">Kul thali</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto h-[210px] w-full max-w-[250px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip content={<ChartTip />} />
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="68%"
            outerRadius="94%"
            paddingAngle={3}
            cornerRadius={6}
            startAngle={90}
            endAngle={-270}
            stroke="none"
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="num text-[28px] leading-none font-extrabold text-white">{num(total)}</p>
        <p className="mt-1.5 text-[10.5px] font-bold tracking-wider text-slate-400 uppercase">
          Kul thali
        </p>
      </div>
    </div>
  );
}

export interface YearFlowPoint {
  label: string;
  companyReceived: number;
  cookGiven: number;
  cash: number;
  pending: number;
}

export function YearFlowChart({ data }: { data: YearFlowPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 10, right: 6, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="barGreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" stopOpacity={0.95} />
            <stop offset="100%" stopColor="#10B981" stopOpacity={0.35} />
          </linearGradient>
          <linearGradient id="barAmber" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FBBF24" stopOpacity={0.9} />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity={0.3} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 6" vertical={false} stroke={GRID_STROKE} />
        <XAxis
          dataKey="label"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval={0}
        />
        <YAxis
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={52}
          tickFormatter={(v: number) => compactMoney(v)}
        />
        <Tooltip
          cursor={{ fill: "rgba(255,255,255,0.04)" }}
          content={<ChartTip />}
        />
        <Bar
          dataKey="companyReceived"
          name="Company se aaya"
          fill="url(#barGreen)"
          radius={[5, 5, 0, 0]}
          barSize={14}
        />
        <Bar
          dataKey="cookGiven"
          name="Cook ko diya"
          fill="url(#barAmber)"
          radius={[5, 5, 0, 0]}
          barSize={14}
        />
        <Line
          type="monotone"
          dataKey="cash"
          name="Bacha paisa"
          stroke="#2DD4BF"
          strokeWidth={2.5}
          dot={{ r: 2.5, fill: "#2DD4BF", strokeWidth: 0 }}
          activeDot={{ r: 4.5, strokeWidth: 0 }}
        />
        <Line
          type="monotone"
          dataKey="pending"
          name="Company se lena"
          stroke="#38BDF8"
          strokeWidth={2}
          strokeDasharray="5 4"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
