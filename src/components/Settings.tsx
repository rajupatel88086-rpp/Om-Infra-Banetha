"use client";

import { useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  Building2,
  CircleAlert,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  Info,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Wallet,
} from "lucide-react";
import { useApp } from "./app-context";
import { Card, ConfirmButton, NumberField, Switch, TYPE_META } from "./ui";
import { cn } from "@/lib/cn";
import { computeYear } from "@/lib/calc";
import { money } from "@/lib/format";
import { MONTHS, todayParts } from "@/lib/months";
import { createBlankState, normalizeState } from "@/lib/normalize";
import { buildDemoState } from "@/lib/seed";
import type { AppState } from "@/lib/types";

const FORMULAS: Array<{ title: string; formula: string; note?: string }> = [
  {
    title: "Thali",
    formula: "thali = mahine ke sab dinon ki haazri ka jod",
    note: "Har khane wale ke liye alag.",
  },
  {
    title: "Rate",
    formula:
      "Company = company rate\nBahar = mahine ka Bahar rate\nSir Extra = company degi? company rate : Sir Extra rate",
    note: "Rate Setting mein har mahine ke liye badal sakta hai.",
  },
  {
    title: "Is mahine ka paisa",
    formula: "bill = kul thali × rate",
  },
  {
    title: "Kul baaki",
    formula: "due = pichla baaki + bill − paisa mila",
    note: "Company wale ka paisa company deti hai, isliye unka 'Paisa Mila' 0 rehta hai aur baaki jama hota hai.",
  },
  {
    title: "Company ka bill",
    formula:
      "companyBill = (company thali + (Sir Extra company degi? Sir Extra thali : 0)) × company rate",
  },
  {
    title: "Company se lena",
    formula: "companyPending = pichla pending + companyBill − company se aaya",
    note: "Negative matlab company ne advance diya hai.",
  },
  {
    title: "Extra se mila",
    formula: "extraReceived = Bahar + Sir Extra ka is mahine mila paisa",
    note: "Sir Extra sirf tab jab company paisa na de.",
  },
  {
    title: "Bacha paisa",
    formula:
      "remainingCash = pichla bacha + company se aaya + extra se mila − cook ko diya + wapas mila",
    note: "Pehle mahine ka pichla bacha = 'Pehla bacha paisa' setting.",
  },
  {
    title: "Ration kharcha",
    formula: "auto = cook ko diya − wapas mila\nmanual = aapka likha number",
    note: "Manual likhne ke liye Monthly Hisab mein ration field bharein.",
  },
  {
    title: "Per thali",
    formula: "perThali = ration kharcha ÷ kul thali",
  },
  {
    title: "Cook ke paas",
    formula: "cookHas = pichla cook ke paas + cook ko diya − ration kharcha − wapas mila",
  },
  {
    title: "Lena baaki",
    formula: "receivable = Bahar + Sir Extra ke positive due ka jod",
    note: "Sirf self-pay logon ka udhaar.",
  },
  {
    title: "Year TOTAL",
    formula:
      "TOTAL = 13 mahinon ka jod (thali aur paisa)\nClosing balance = aakhri mahine se\nPer thali = kul ration ÷ kul thali",
  },
];

function ActionCard({
  icon,
  title,
  text,
  children,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <div className="glass-inner flex flex-col rounded-2xl p-4">
      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-200">
        {icon}
      </span>
      <p className="mt-3 text-[13px] font-extrabold text-white">{title}</p>
      <p className="mt-1 flex-1 text-[11px] leading-relaxed font-medium text-slate-400">{text}</p>
      <div className="mt-3.5 flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export default function Settings() {
  const { state, month, monthCalc, update, replaceState, toast } = useApp();
  const [applyBahar, setApplyBahar] = useState<number>(
    () => state.months[month]?.rates.bahar ?? 60,
  );
  const [applySir, setApplySir] = useState<number>(
    () => state.months[month]?.rates.sirExtra ?? 60,
  );
  const [pendingImport, setPendingImport] = useState<AppState | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const pendingYear = useMemo(
    () => (pendingImport ? computeYear(pendingImport) : null),
    [pendingImport],
  );

  const setRate = (monthKey: string, field: "bahar" | "sirExtra", value: number) => {
    update((prev) => {
      const m = prev.months[monthKey];
      if (!m) return prev;
      return {
        ...prev,
        months: {
          ...prev.months,
          [monthKey]: {
            ...m,
            rates: { ...m.rates, [field]: Math.max(0, value) },
          },
        },
      };
    });
  };

  const applyAllRates = () => {
    update((prev) => {
      const months = { ...prev.months };
      for (const info of MONTHS) {
        const m = months[info.key];
        if (!m) continue;
        months[info.key] = {
          ...m,
          rates: { bahar: Math.max(0, applyBahar), sirExtra: Math.max(0, applySir) },
        };
      }
      return { ...prev, months };
    });
    toast(`Sab 13 mahinon par rate lag gaya: Bahar ${money(applyBahar)}, Sir Extra ${money(applySir)}.`);
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mess-hisab-backup-${todayParts().iso}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast("JSON backup download ho gaya.");
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const raw: unknown = JSON.parse(text) as unknown;
      const isObj = !!raw && typeof raw === "object" && !Array.isArray(raw);
      const rec = isObj ? (raw as Record<string, unknown>) : {};
      const looksRight = Array.isArray(rec.people) || typeof rec.months === "object";
      if (!looksRight) {
        setImportError("Ye file Mess Hisab ka JSON backup nahi lagti.");
        return;
      }
      setPendingImport(normalizeState(raw));
    } catch {
      setImportError("File padhi nahi gayi. Sahi JSON backup file chunein.");
    }
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    const count = pendingImport.people.length;
    replaceState(pendingImport);
    setPendingImport(null);
    setImportError(null);
    toast(`Import ho gaya — ${count} log aur 13 mahine ka data load hua.`);
  };

  const resetBlank = () => {
    replaceState(createBlankState());
    setPendingImport(null);
    toast("Sab blank ho gaya. Ab 'Khane Wale' se log add karein.", "info");
  };

  const loadDemo = () => {
    replaceState(buildDemoState());
    setPendingImport(null);
    toast("Demo data load ho gaya.");
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="animate-fade-up flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Setting</p>
          <h2 className="mt-1 text-[24px] leading-tight font-extrabold tracking-tight text-white sm:text-[28px]">
            Rate, niyam aur data
          </h2>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed font-medium text-slate-400">
            Rate badlein, formula samjhein, Excel nikalein ya data backup/restore karein.
            Har change apne aap save hota hai.
          </p>
        </div>
        <span
          className={cn(
            "chip",
            state.demo
              ? "!border-amber-400/20 !bg-amber-400/[0.08] !text-amber-200"
              : "!border-emerald-400/20 !bg-emerald-400/[0.08] !text-emerald-300",
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", state.demo ? "bg-amber-300" : "bg-emerald-300")} />
          {state.demo ? "Sample data chal raha hai" : "Aapka data"}
        </span>
      </div>

      {/* General settings */}
      <Card className="animate-fade-up delay-1 p-4 sm:p-5">
        <div className="mb-4">
          <h3 className="text-sm font-extrabold text-white">Main Setting</h3>
          <p className="mt-0.5 text-[11px] font-medium text-slate-400">
            Ye setting poore saal par lagti hai.
          </p>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-slate-300 uppercase">
              <Building2 size={13} className="text-emerald-300" />
              Company ka rate (per thali)
            </p>
            <NumberField
              value={state.companyRate}
              onChange={(v) =>
                update((prev) => ({ ...prev, companyRate: Math.max(0, v ?? 0) }))
              }
              prefix="₹"
              className="mt-2"
              ariaLabel="Company ka rate per thali"
            />
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-500">
              Company ke har thali ka rate. Company ka bill = thali × is rate. Sirf Company
              ke liye (aur Sir Extra ke liye, agar company paisa de).
            </p>
          </div>

          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-slate-300 uppercase">
              <Wallet size={13} className="text-sky-300" />
              Pehla bacha paisa
            </p>
            <NumberField
              value={state.openingCash}
              onChange={(v) => update((prev) => ({ ...prev, openingCash: v ?? 0 }))}
              prefix="₹"
              className="mt-2"
              ariaLabel="Pehla bacha paisa"
            />
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-500">
              Season shuru hote waqt (Dec-26 se pehle) haath mein jo cash tha. Yahi pehle
              mahine ka &quot;Pichla bacha&quot; banta hai.
            </p>
          </div>

          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-slate-300 uppercase">
              <UserCheck size={13} className="text-violet-300" />
              Sir Extra ka paisa company degi?
            </p>
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
              <Switch
                checked={state.sirExtraPaidByCompany}
                onChange={(next) =>
                  update((prev) => ({ ...prev, sirExtraPaidByCompany: next }))
                }
                label="Sir Extra ka paisa company degi"
              />
              <div>
                <p className="text-xs font-extrabold text-white">
                  {state.sirExtraPaidByCompany ? "Haan — company degi" : "Nahi — Sir Extra khud denge"}
                </p>
                <p className="mt-0.5 text-[10px] font-medium text-slate-400">
                  {state.sirExtraPaidByCompany
                    ? "Sir Extra ki thali company bill mein judegi."
                    : "Sir Extra apni thali ka paisa khud denge."}
                </p>
              </div>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-500">
              Haan karne par Sir Extra ka bill company rate par company ke bill mein jod diya
              jayega.
            </p>
          </div>
        </div>
      </Card>

      {/* Monthly rates */}
      <Card className="animate-fade-up delay-2 overflow-hidden">
        <div className="flex flex-col gap-3 p-4 sm:p-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-white">Har mahine ka rate</h3>
            <p className="mt-0.5 text-[11px] leading-relaxed font-medium text-slate-400">
              Bahar aur Sir Extra ka rate har mahine alag ho sakta hai. Company ka rate upar
              se lagta hai.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <p className="mb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Bahar rate
              </p>
              <NumberField
                value={applyBahar}
                onChange={(v) => setApplyBahar(v ?? 0)}
                prefix="₹"
                className="!w-[112px]"
                ariaLabel="Sab mahinon ka Bahar rate"
              />
            </div>
            <div>
              <p className="mb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Sir Extra rate
              </p>
              <NumberField
                value={applySir}
                onChange={(v) => setApplySir(v ?? 0)}
                prefix="₹"
                className="!w-[112px]"
                ariaLabel="Sab mahinon ka Sir Extra rate"
              />
            </div>
            <button type="button" className="btn btn-soft" onClick={applyAllRates}>
              <SlidersHorizontal size={14} />
              Sab par lagayein
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border-t border-white/[0.06]">
          <table className="w-full min-w-[560px] border-separate border-spacing-0 text-xs">
            <thead>
              <tr className="bg-white/[0.02]">
                <th className="border-b border-white/[0.07] px-4 py-3 text-left text-[10px] font-extrabold tracking-wider text-slate-400 uppercase sm:px-5">
                  Mahina
                </th>
                <th className="border-b border-white/[0.07] px-4 py-3 text-right text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={cn("h-2 w-2 rounded-full", TYPE_META.BAHAR.dot)} />
                    Bahar rate
                  </span>
                </th>
                <th className="border-b border-white/[0.07] px-4 py-3 text-right text-[10px] font-extrabold tracking-wider text-slate-400 uppercase sm:px-5">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={cn("h-2 w-2 rounded-full", TYPE_META.SIR_EXTRA.dot)} />
                    Sir Extra rate
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {MONTHS.map((info) => {
                const rates = state.months[info.key]?.rates ?? { bahar: 0, sirExtra: 0 };
                const isSelected = info.key === month;
                return (
                  <tr
                    key={info.key}
                    className={cn(
                      "transition-colors",
                      isSelected ? "bg-emerald-400/[0.05]" : "hover:bg-white/[0.02]",
                    )}
                  >
                    <td className="border-b border-white/[0.04] px-4 py-2.5 sm:px-5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "h-1.5 w-1.5 flex-none rounded-full",
                            isSelected ? "bg-emerald-400" : "bg-slate-600",
                          )}
                        />
                        <span
                          className={cn(
                            "num text-[12.5px] font-extrabold",
                            isSelected ? "text-emerald-200" : "text-slate-200",
                          )}
                        >
                          {info.label}
                        </span>
                        <span className="text-[10.5px] font-medium text-slate-500">
                          {info.monthName} {info.year}
                        </span>
                        {isSelected ? (
                          <span className="chip !px-2 !py-0 !text-[9px] !text-emerald-300">
                            Khula hua
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="border-b border-white/[0.04] px-4 py-2 text-right">
                      <div className="flex justify-end">
                        <NumberField
                          value={rates.bahar}
                          onChange={(v) => setRate(info.key, "bahar", v ?? 0)}
                          prefix="₹"
                          className="!w-[108px] !rounded-lg"
                          inputClassName="!py-1.5 !text-right !text-[12px]"
                          ariaLabel={`${info.label} Bahar rate`}
                        />
                      </div>
                    </td>
                    <td className="border-b border-white/[0.04] px-4 py-2 text-right sm:px-5">
                      <div className="flex items-center justify-end gap-2">
                        {state.sirExtraPaidByCompany ? (
                          <span className="chip !px-2 !py-0.5 !text-[9.5px]">
                            Company degi
                          </span>
                        ) : null}
                        <NumberField
                          value={rates.sirExtra}
                          onChange={(v) => setRate(info.key, "sirExtra", v ?? 0)}
                          prefix="₹"
                          className="!w-[108px] !rounded-lg"
                          inputClassName="!py-1.5 !text-right !text-[12px]"
                          ariaLabel={`${info.label} Sir Extra rate`}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="border-t border-white/[0.06] px-4 py-3 text-[10.5px] font-medium text-slate-500 sm:px-5">
          {monthCalc.label} ka Bahar rate {money(monthCalc.month.rates.bahar)} aur Sir Extra
          rate {money(monthCalc.month.rates.sirExtra)} hai.
        </div>
      </Card>

      {/* Formula guide */}
      <Card className="animate-fade-up delay-3 p-4 sm:p-5">
        <div className="mb-4">
          <h3 className="text-sm font-extrabold text-white">Formula Guide</h3>
          <p className="mt-0.5 text-[11px] font-medium text-slate-400">
            Har number kaise banta hai — simple Hinglish mein.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {FORMULAS.map((f, i) => (
            <div key={f.title} className="glass-inner rounded-2xl p-3.5">
              <div className="flex items-start gap-2.5">
                <span className="num flex h-6 w-6 flex-none items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-400/[0.08] text-[10px] font-extrabold text-emerald-300">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white">{f.title}</p>
                  <pre
                    className="mt-1.5 overflow-x-auto rounded-lg border border-white/[0.06] bg-black/25 px-3 py-2 text-[10.5px] leading-relaxed font-medium whitespace-pre-wrap text-emerald-200/90"
                    style={{ fontFamily: "var(--font-jetbrains), ui-monospace, monospace" }}
                  >
                    {f.formula}
                  </pre>
                  {f.note ? (
                    <p className="mt-1.5 text-[10.5px] leading-relaxed font-medium text-slate-400">
                      {f.note}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Data / backup */}
      <Card className="animate-fade-up delay-4 p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-white">Data aur Backup</h3>
            <p className="mt-0.5 text-[11px] leading-relaxed font-medium text-slate-400">
              Data server par <span className="font-mono text-slate-300">data/mess-hisab.json</span>{" "}
              mein save hota hai. Excel workbook jaisi file bhi nikal sakte hain.
            </p>
          </div>
          <span className="chip">
            <Database size={12} className="text-emerald-300" />
            {state.people.length} log • 13 mahine
          </span>
        </div>

        {pendingImport && pendingYear ? (
          <div className="glass-inner mb-3 flex flex-wrap items-center gap-3 rounded-2xl border-sky-400/25 bg-sky-400/[0.06] p-4">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl border border-sky-400/25 bg-sky-400/10 text-sky-300">
              <Info size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-white">Import ready hai — pakka karein</p>
              <p className="num mt-0.5 text-[11px] font-medium text-slate-300">
                {pendingImport.people.length} log • 13 mahine • Aakhri bacha paisa{" "}
                {money(pendingYear.total.remainingCash)} • Kul thali{" "}
                {pendingYear.total.kulThali}. Import karne par abhi ka data replace ho jayega.
              </p>
            </div>
            <div className="flex flex-none items-center gap-2">
              <button type="button" className="btn btn-primary btn-sm" onClick={confirmImport}>
                Haan, import karein
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setPendingImport(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}

        {importError ? (
          <div className="mb-3 flex items-start gap-2.5 rounded-2xl border border-rose-400/25 bg-rose-400/[0.07] px-4 py-3 text-[11.5px] font-semibold text-rose-200">
            <CircleAlert size={15} className="mt-0.5 flex-none text-rose-300" />
            {importError}
          </div>
        ) : null}

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <ActionCard
            icon={<FileSpreadsheet size={17} className="text-emerald-300" />}
            title="Excel file"
            text="Summary, Setting, Log aur 13 mahine ki sheets — workbook jaisa format. Numbers ke saath download hoti hai."
          >
            <a href="/api/export" download className="btn btn-primary btn-sm">
              <Download size={14} />
              Excel download
            </a>
          </ActionCard>

          <ActionCard
            icon={<FileJson size={17} className="text-sky-300" />}
            title="JSON backup"
            text="Poora data ek JSON file mein. Kabhi bhi wapas import kar sakte hain — log, haazri, paid aur finance sab."
          >
            <button type="button" className="btn btn-ghost btn-sm" onClick={downloadJson}>
              <Download size={14} />
              Backup download
            </button>
          </ActionCard>

          <ActionCard
            icon={<Upload size={17} className="text-amber-300" />}
            title="JSON import"
            text="Purana backup file chunein. Pehle summary dikhegi, phir aap confirm karne par data load hoga."
          >
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFile}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setImportError(null);
                fileRef.current?.click();
              }}
            >
              <Upload size={14} />
              File chunein
            </button>
          </ActionCard>

          <ActionCard
            icon={<Sparkles size={17} className="text-violet-300" />}
            title="Shuru se shuru karein"
            text="Demo data wapas layein, ya sab blank karke apna asli hisab shuru karein. Blank karne par sab log aur entry hat jayegi."
          >
            <ConfirmButton
              className="btn btn-ghost btn-sm"
              confirmClassName="ring-2 ring-emerald-400/40"
              confirmText="Haan, demo load karein"
              onConfirm={loadDemo}
            >
              <Sparkles size={14} />
              Demo load karein
            </ConfirmButton>
            <ConfirmButton
              className="btn btn-danger btn-sm"
              confirmClassName="ring-2 ring-rose-400/50"
              confirmText="Haan, sab blank karein"
              onConfirm={resetBlank}
            >
              <Trash2 size={14} />
              Reset to blank
            </ConfirmButton>
          </ActionCard>
        </div>

        <p className="mt-4 flex items-start gap-2 text-[10.5px] leading-relaxed font-medium text-slate-500">
          <Info size={13} className="mt-0.5 flex-none" />
          Tip: Mahine ke aakhir mein ek baar JSON backup le lein. Isse data surakshit rehta
          hai aur doosre computer par bhi khol sakte hain.
        </p>
      </Card>
    </div>
  );
}
