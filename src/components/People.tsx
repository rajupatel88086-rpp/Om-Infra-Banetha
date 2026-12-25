"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Pencil,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useApp } from "./app-context";
import {
  Avatar,
  Card,
  ConfirmButton,
  EmptyState,
  PERSON_TYPES,
  TYPE_META,
  TypeBadge,
} from "./ui";
import { cn } from "@/lib/cn";
import { money } from "@/lib/format";
import type { Person, PersonType } from "@/lib/types";

function newId(existing: Set<string>): string {
  let id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  while (existing.has(id)) {
    id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }
  return id;
}

export default function People() {
  const { state, monthCalc, update, toast } = useApp();
  const [name, setName] = useState("");
  const [type, setType] = useState<PersonType>("COMPANY");
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const calcById = useMemo(
    () => new Map(monthCalc.people.map((p) => [p.id, p])),
    [monthCalc.people],
  );

  const stats = useMemo(() => {
    const s = { total: state.people.length, active: 0, COMPANY: 0, BAHAR: 0, SIR_EXTRA: 0 };
    for (const p of state.people) {
      if (p.active) s.active += 1;
      s[p.type] += 1;
    }
    return s;
  }, [state.people]);

  const addPerson = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Naam likhna zaroori hai.");
      return;
    }
    if (
      state.people.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      setError("Ye naam pehle se list mein hai.");
      return;
    }
    setError(null);
    const id = newId(new Set(state.people.map((p) => p.id)));
    const person: Person = { id, name: trimmed, type, active: true };
    update((prev) => ({ ...prev, people: [...prev.people, person] }));
    setName("");
    toast(`${trimmed} list mein add ho gaya.`);
  };

  const updatePerson = (id: string, patch: Partial<Person>) => {
    update((prev) => ({
      ...prev,
      people: prev.people.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const removePerson = (person: Person) => {
    update((prev) => {
      const months = { ...prev.months };
      for (const key of Object.keys(months)) {
        const m = months[key];
        let attendance = m.attendance;
        let paid = m.paid;
        let changed = false;
        if (person.id in attendance) {
          attendance = { ...attendance };
          delete attendance[person.id];
          changed = true;
        }
        if (person.id in paid) {
          paid = { ...paid };
          delete paid[person.id];
          changed = true;
        }
        if (changed) months[key] = { ...m, attendance, paid };
      }
      return {
        ...prev,
        people: prev.people.filter((p) => p.id !== person.id),
        months,
      };
    });
    if (editingId === person.id) setEditingId(null);
    toast(`${person.name} ko list se hata diya.`, "info");
  };

  const startEdit = (p: Person) => {
    setEditingId(p.id);
    setEditName(p.name);
  };

  const saveEdit = (p: Person) => {
    const trimmed = editName.trim();
    if (!trimmed) {
      toast("Naam khali nahi ho sakta.", "error");
      return;
    }
    updatePerson(p.id, { name: trimmed });
    setEditingId(null);
    toast("Naam badal gaya.");
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="animate-fade-up">
        <p className="eyebrow">Log / Khane Wale</p>
        <h2 className="mt-1 text-[24px] leading-tight font-extrabold tracking-tight text-white sm:text-[28px]">
          Kaun kaun kha raha hai?
        </h2>
        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed font-medium text-slate-400">
          Ek hi baar naam add karein. Type ke hisab se rate aur bill apne aap lagta hai.
          Company ka paisa company deti hai; Bahar aur Sir Extra khud dete hain.
        </p>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="animate-fade-up delay-1 flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-200">
            <Users size={18} />
          </span>
          <div>
            <p className="num text-xl leading-none font-extrabold text-white">{stats.total}</p>
            <p className="mt-1 text-[10.5px] font-semibold text-slate-400">
              Total log • {stats.active} active
            </p>
          </div>
        </Card>
        {(["COMPANY", "BAHAR", "SIR_EXTRA"] as const).map((t, i) => {
          const meta = TYPE_META[t];
          return (
            <Card
              key={t}
              className={cn("animate-fade-up flex items-center gap-3 p-4", `delay-${i + 2}`)}
            >
              <span
                className={cn(
                  "flex h-10 w-10 flex-none items-center justify-center rounded-xl border text-sm font-extrabold",
                  meta.bg,
                  meta.border,
                  meta.text,
                )}
              >
                {stats[t]}
              </span>
              <div>
                <p className="text-xs font-extrabold text-white">{meta.label}</p>
                <p className="mt-0.5 text-[10.5px] font-semibold text-slate-400">
                  {t === "COMPANY"
                    ? `Rate ${money(state.companyRate)} / thali`
                    : t === "BAHAR"
                      ? `Rate ${money(monthCalc.month.rates.bahar)} / thali`
                      : state.sirExtraPaidByCompany
                        ? "Company paisa degi"
                        : `Rate ${money(monthCalc.month.rates.sirExtra)} / thali`}
                </p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add form */}
      <Card className="animate-fade-up delay-2 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-white">Naya khane wala add karein</h3>
            <p className="mt-0.5 text-[11px] font-medium text-slate-400">
              Naam, type chunein aur add karein. Baad mein bhi badal sakte hain.
            </p>
          </div>
        </div>
        <div className="mt-3.5 grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_170px_auto]">
          <div>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") addPerson();
              }}
              placeholder="Jaise: Ramesh Patel"
              aria-label="Naya khane wale ka naam"
              className={cn("input", error && "!border-rose-400/60")}
              maxLength={80}
            />
            {error ? (
              <p className="mt-1.5 text-[10.5px] font-semibold text-rose-300">{error}</p>
            ) : null}
          </div>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as PersonType)}
            aria-label="Type chunein"
            className="input select"
          >
            {PERSON_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_META[t].label}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-primary" onClick={addPerson}>
            <UserPlus size={15} />
            Add karein
          </button>
        </div>
      </Card>

      {/* People list */}
      <div className="space-y-2.5">
        {state.people.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Users size={20} />}
              title="List abhi khali hai"
              text="Upar naam aur type likh kar pehla khane wala add karein. Uske baad Daily Haazri mein thali bhar sakte hain."
            />
          </Card>
        ) : (
          state.people.map((p, i) => {
            const c = calcById.get(p.id);
            const thali = c?.thali ?? 0;
            const due = c?.due ?? 0;
            const editing = editingId === p.id;
            return (
              <div
                key={p.id}
                className={cn(
                  "glass card animate-fade-up flex flex-col gap-3.5 p-3.5 sm:p-4 lg:flex-row lg:items-center",
                  !p.active && "opacity-70",
                )}
                style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar name={p.name} type={p.type} size="lg" />
                  <div className="min-w-0 flex-1">
                    {editing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveEdit(p);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          autoFocus
                          aria-label={`${p.name} ka naya naam`}
                          className="input !max-w-[240px] !py-1.5"
                          maxLength={80}
                        />
                        <button
                          type="button"
                          className="icon-btn !border-emerald-400/25 !bg-emerald-400/10 !text-emerald-300"
                          aria-label="Naam save karein"
                          onClick={() => saveEdit(p)}
                        >
                          <Check size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label="Naam edit cancel karein"
                          onClick={() => setEditingId(null)}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-extrabold tracking-tight text-white">
                          {p.name}
                        </p>
                        <TypeBadge type={p.type} />
                        {!p.active ? (
                          <span className="chip !border-slate-400/20 !bg-slate-400/10 !py-0.5 !text-[9.5px] !text-slate-300">
                            Inactive
                          </span>
                        ) : null}
                      </div>
                    )}
                    <p className="num mt-1.5 text-[11px] font-medium text-slate-400">
                      <span className="font-bold text-slate-200">{monthCalc.label}</span>:{" "}
                      {thali} thali • Bill {money(c?.bill ?? 0)} • Baaki{" "}
                      <span
                        className={cn(
                          "font-bold",
                          due > 0 ? "text-rose-300" : "text-emerald-300",
                        )}
                      >
                        {money(due)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 lg:flex-none">
                  <select
                    value={p.type}
                    onChange={(e) => {
                      const next = e.target.value as PersonType;
                      updatePerson(p.id, { type: next });
                      toast(`${p.name} ab ${TYPE_META[next].label} hai.`);
                    }}
                    aria-label={`${p.name} ka type`}
                    className={cn(
                      "input select !w-[128px] !py-2 !text-[11.5px] !font-bold",
                      TYPE_META[p.type].text,
                    )}
                  >
                    {PERSON_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {TYPE_META[t].label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={p.active}
                    aria-label={`${p.name} active ya inactive`}
                    onClick={() => updatePerson(p.id, { active: !p.active })}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[11px] font-bold transition-colors",
                      p.active
                        ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300"
                        : "border-white/[0.07] bg-white/[0.03] text-slate-400",
                    )}
                  >
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        p.active ? "bg-emerald-400" : "bg-slate-500",
                      )}
                    />
                    {p.active ? "Active" : "Inactive"}
                  </button>

                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`${p.name} ka naam badlein`}
                    title="Naam badlein"
                    onClick={() => startEdit(p)}
                  >
                    <Pencil size={14} />
                  </button>

                  <ConfirmButton
                    className="icon-btn !border-rose-400/20 !bg-rose-400/[0.07] !text-rose-300 hover:!bg-rose-400/20"
                    confirmClassName="!w-auto !px-2.5 !ring-2 !ring-rose-400/50"
                    confirmText={<span className="px-1.5 text-[10px] font-bold">Pakka?</span>}
                    onConfirm={() => removePerson(p)}
                    title="List se hatayein"
                  >
                    <Trash2 size={14} />
                  </ConfirmButton>
                </div>
              </div>
            );
          })
        )}
      </div>

      {state.people.length > 0 ? (
        <p className="px-1 text-[10.5px] leading-relaxed font-medium text-slate-500">
          Tip: Inactive log purane mahinon ke hisab mein rehte hain, lekin naye mahinon ki
          haazri mein nahi dikhte. Naam hatane par uske saare mahinon ki haazri aur paid entry
          bhi hat jaati hai.
        </p>
      ) : null}
    </div>
  );
}
