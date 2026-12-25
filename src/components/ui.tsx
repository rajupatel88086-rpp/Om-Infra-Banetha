"use client";

import { useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";
import type { PersonType } from "@/lib/types";

export const TYPE_META: Record<
  PersonType,
  {
    label: string;
    hex: string;
    gradient: string;
    text: string;
    bg: string;
    border: string;
    dot: string;
    hz: string;
  }
> = {
  COMPANY: {
    label: "Company",
    hex: "#34D399",
    gradient: "from-emerald-400 to-teal-500",
    text: "text-emerald-300",
    bg: "bg-emerald-400/10",
    border: "border-emerald-400/25",
    dot: "bg-emerald-400",
    hz: "hz-company",
  },
  BAHAR: {
    label: "Bahar",
    hex: "#FBBF24",
    gradient: "from-amber-300 to-orange-500",
    text: "text-amber-300",
    bg: "bg-amber-400/10",
    border: "border-amber-400/25",
    dot: "bg-amber-400",
    hz: "hz-bahar",
  },
  SIR_EXTRA: {
    label: "Sir Extra",
    hex: "#A78BFA",
    gradient: "from-violet-400 to-purple-500",
    text: "text-violet-300",
    bg: "bg-violet-400/10",
    border: "border-violet-400/25",
    dot: "bg-violet-400",
    hz: "hz-sir",
  },
};

export const PERSON_TYPES: PersonType[] = ["COMPANY", "BAHAR", "SIR_EXTRA"];

export function Card({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("glass card", className)} {...rest}>
      {children}
    </div>
  );
}

export function TypeBadge({ type, className }: { type: PersonType; className?: string }) {
  const meta = TYPE_META[type];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap",
        meta.bg,
        meta.border,
        meta.text,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

export function Avatar({
  name,
  type,
  size = "md",
  className,
}: {
  name: string;
  type: PersonType;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const meta = TYPE_META[type];
  const sizes = {
    sm: "h-8 w-8 text-[10px]",
    md: "h-10 w-10 text-[11.5px]",
    lg: "h-12 w-12 text-sm",
  };
  return (
    <span
      className={cn(
        "inline-flex flex-none items-center justify-center rounded-xl bg-gradient-to-br font-extrabold tracking-wide text-white shadow-lg ring-1 ring-white/15",
        meta.gradient,
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function useCountUp(target: number, duration = 750): number {
  const [value, setValue] = useState(0);
  const previous = useRef(0);

  useEffect(() => {
    const from = previous.current;
    const to = Number.isFinite(target) ? target : 0;
    previous.current = to;

    const reduce =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = reduce ? 1 : Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

export function ProgressRing({
  value,
  size = 168,
  stroke = 11,
  children,
  className,
}: {
  value: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  className?: string;
}) {
  const rawId = useId();
  const gid = `ring-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;

  return (
    <div
      className={cn("relative flex-none", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="55%" stopColor="#2DD4BF" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - clamped / 100)}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  );
}

export function NumberField({
  value,
  onChange,
  prefix,
  suffix,
  placeholder,
  className,
  inputClassName,
  allowEmpty = false,
  ariaLabel,
  maxDecimals,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  prefix?: ReactNode;
  suffix?: ReactNode;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  allowEmpty?: boolean;
  ariaLabel?: string;
  maxDecimals?: number;
}) {
  const [text, setText] = useState(value == null ? "" : String(value));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(value == null ? "" : String(value));
  }, [value]);

  const handleChange = (raw: string) => {
    let cleaned = raw.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
    if (maxDecimals === 0) cleaned = cleaned.replace(/\./g, "");
    if (cleaned.startsWith("0") && cleaned.length > 1 && cleaned[1] !== ".") {
      cleaned = cleaned.replace(/^0+/, "") || "0";
    }
    setText(cleaned);
    if (cleaned === "" || cleaned === ".") {
      onChange(allowEmpty ? null : 0);
      return;
    }
    const n = Number(cleaned);
    if (Number.isFinite(n)) onChange(n);
  };

  return (
    <div
      className={cn(
        "flex items-center rounded-xl border border-white/10 bg-white/[0.035] transition",
        "hover:border-white/20 focus-within:border-emerald-400/60 focus-within:bg-white/[0.05] focus-within:ring-[3px] focus-within:ring-emerald-400/10",
        className,
      )}
    >
      {prefix ? (
        <span className="pl-3 text-xs font-bold text-slate-400">{prefix}</span>
      ) : null}
      <input
        aria-label={ariaLabel}
        inputMode={maxDecimals === 0 ? "numeric" : "decimal"}
        value={text}
        placeholder={placeholder}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={(e) => {
          focused.current = true;
          e.currentTarget.select();
        }}
        onBlur={() => {
          focused.current = false;
          if (text === "" && !allowEmpty) {
            setText("0");
            onChange(0);
          } else if (text.endsWith(".")) {
            setText(text.slice(0, -1));
          }
        }}
        className={cn(
          "num w-full min-w-0 bg-transparent px-2.5 py-2 text-sm font-bold text-white outline-none placeholder:font-medium placeholder:text-slate-500",
          !prefix && "pl-3",
          !suffix && "pr-3",
          inputClassName,
        )}
      />
      {suffix ? (
        <span className="pr-3 text-[11px] font-semibold text-slate-400">{suffix}</span>
      ) : null}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 flex-none items-center rounded-full border transition-colors duration-200",
        checked
          ? "border-emerald-300/40 bg-emerald-400/80"
          : "border-white/10 bg-white/10",
      )}
    >
      <span
        className={cn(
          "inline-block h-4 w-4 rounded-full bg-white shadow-md transition-transform duration-200",
          checked ? "translate-x-[22px]" : "translate-x-[3px]",
        )}
      />
    </button>
  );
}

export function ConfirmButton({
  onConfirm,
  children,
  confirmText = "Pakka? Haan",
  className,
  confirmClassName,
  title,
  disabled,
}: {
  onConfirm: () => void;
  children: ReactNode;
  confirmText?: ReactNode;
  className?: string;
  confirmClassName?: string;
  title?: string;
  disabled?: boolean;
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
      className={cn(className ?? "btn btn-danger btn-sm", armed && (confirmClassName ?? "ring-2 ring-rose-400/50"))}
    >
      {armed ? confirmText : children}
    </button>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon?: ReactNode;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      {icon ? (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-300">
          {icon}
        </div>
      ) : null}
      <p className="text-sm font-bold text-slate-100">{title}</p>
      {text ? <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">{text}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-white/[0.05]", className)} />;
}
