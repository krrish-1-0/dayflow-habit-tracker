import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from "lucide-react";
import { EmptyState, Segmented } from "../components/ui";
import { GROUP_META, GROUP_ORDER, isInverted, presetFor, type GroupId } from "../lib/activities";
import {
  activityColor,
  fmtAmount,
  fmtMinutes,
  friendlyDate,
  shiftDate,
  shortDate,
  todayKey,
} from "../lib/util";
import type { Note } from "../types";
import { cn } from "../utils/cn";

/* ================================================================ periods */

type Kind = "day" | "week" | "month";

interface Range {
  start: string;
  end: string;
  label: string;
  shortLabel: string;
}

function weekStart(key: string): string {
  const d = new Date(`${key}T12:00:00`);
  const dow = (d.getDay() + 6) % 7; // Monday = 0
  return shiftDate(key, -dow);
}

function monthLabel(y: number, m: number): string {
  return new Date(y, m, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

/** The current period and the directly-adjacent previous period, shifted by `offset`. */
export function periodRange(kind: Kind, offset: number): { cur: Range; prev: Range } {
  const today = todayKey();
  if (kind === "day") {
    const curStart = shiftDate(today, offset);
    const prevStart = shiftDate(curStart, -1);
    return {
      cur: { start: curStart, end: curStart, label: friendlyDate(curStart), shortLabel: shortDate(curStart) },
      prev: { start: prevStart, end: prevStart, label: friendlyDate(prevStart), shortLabel: shortDate(prevStart) },
    };
  }
  if (kind === "week") {
    const ws = weekStart(today);
    const curStart = shiftDate(ws, offset * 7);
    const prevStart = shiftDate(curStart, -7);
    return {
      cur: {
        start: curStart,
        end: shiftDate(curStart, 6),
        label: "This week",
        shortLabel: `${shortDate(curStart)} – ${shortDate(shiftDate(curStart, 6))}`,
      },
      prev: {
        start: prevStart,
        end: shiftDate(prevStart, 6),
        label: "Last week",
        shortLabel: `${shortDate(prevStart)} – ${shortDate(shiftDate(prevStart, 6))}`,
      },
    };
  }
  // month
  const d = new Date(`${today}T12:00:00`);
  const cm = new Date(d.getFullYear(), d.getMonth() + offset, 1);
  const pm = new Date(d.getFullYear(), d.getMonth() + offset - 1, 1);
  const endOf = (x: Date) => new Date(x.getFullYear(), x.getMonth() + 1, 0);
  const keyOf = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  return {
    cur: { start: keyOf(cm), end: keyOf(endOf(cm)), label: monthLabel(cm.getFullYear(), cm.getMonth()), shortLabel: monthLabel(cm.getFullYear(), cm.getMonth()) },
    prev: { start: keyOf(pm), end: keyOf(endOf(pm)), label: monthLabel(pm.getFullYear(), pm.getMonth()), shortLabel: monthLabel(pm.getFullYear(), pm.getMonth()) },
  };
}

const inRange = (notes: Note[], r: Range) => notes.filter((n) => n.date >= r.start && n.date <= r.end);

/* ================================================================ rollup */

interface Roll {
  count: number;
  minutes: number;
  amount: number;
  unit: string;
}

function rollUp(notes: Note[], activity: string): Roll {
  const mine = notes.filter((n) => n.activity === activity);
  return {
    count: mine.length,
    minutes: mine.reduce((s, n) => s + (n.minutes ?? 0), 0),
    amount: mine.reduce((s, n) => s + (n.amount ?? 0), 0),
    unit: mine.find((n) => n.unit)?.unit ?? "",
  };
}

const minutesOf = (notes: Note[]) => notes.reduce((s, n) => s + (n.minutes ?? 0), 0);

function delta(cur: number, prev: number): { pct: number | null; isNew: boolean } {
  if (prev === 0) return { pct: null, isNew: cur > 0 };
  return { pct: Math.round(((cur - prev) / prev) * 100), isNew: false };
}

/* ================================================================ page */

export default function ComparePage({ notes }: { notes: Note[] }) {
  const [kind, setKind] = useState<Kind>("day");
  const [offset, setOffset] = useState(0);

  const { cur, prev } = useMemo(() => periodRange(kind, offset), [kind, offset]);
  const curNotes = useMemo(() => inRange(notes, cur), [notes, cur]);
  const prevNotes = useMemo(() => inRange(notes, prev), [notes, prev]);

  // headline metric: minutes if tracked, otherwise note count
  const curMin = minutesOf(curNotes);
  const prevMin = minutesOf(prevNotes);
  const useMinutes = curMin + prevMin > 0;
  const curV = useMinutes ? curMin : curNotes.length;
  const prevV = useMinutes ? prevMin : prevNotes.length;
  const headline = delta(curV, prevV);

  // per-activity rows, grouped
  const rows = useMemo(() => {
    const names = [...new Set([...curNotes, ...prevNotes].map((n) => n.activity))];
    const byGroup = new Map<GroupId | "other", typeof names>();
    for (const name of names) {
      const g = presetFor(name)?.group ?? "other";
      const arr = byGroup.get(g) ?? [];
      arr.push(name);
      byGroup.set(g, arr);
    }
    const ordered: { group: GroupId | "other"; names: string[] }[] = GROUP_ORDER.filter((g) => byGroup.has(g)).map(
      (g) => ({ group: g, names: byGroup.get(g)!.sort((a, b) => rollUp(curNotes, b).count - rollUp(curNotes, a).count || a.localeCompare(b)) }),
    );
    if (byGroup.has("other")) ordered.push({ group: "other", names: byGroup.get("other")!.sort() });
    return ordered;
  }, [curNotes, prevNotes]);

  // paired chart for week / month
  const chart = useMemo(() => {
    if (kind === "day") return null;
    const labels: string[] = [];
    const data: { label: string; cur: number; prev: number }[] = [];
    if (kind === "week") {
      for (let i = 0; i < 7; i++) {
        const curDay = shiftDate(cur.start, i);
        const prevDay = shiftDate(prev.start, i);
        labels.push(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]);
        data.push({
          label: labels[i],
          cur: useMinutes ? minutesOf(curNotes.filter((n) => n.date === curDay)) : curNotes.filter((n) => n.date === curDay).length,
          prev: useMinutes ? minutesOf(prevNotes.filter((n) => n.date === prevDay)) : prevNotes.filter((n) => n.date === prevDay).length,
        });
      }
    } else {
      const buckets = [
        { cur: Array(6).fill(0) as number[], prev: Array(6).fill(0) as number[] },
      ][0];
      for (const n of curNotes) {
        const di = new Date(`${n.date}T12:00:00`).getDate();
        buckets.cur[Math.min(5, Math.floor((di - 1) / 7))] += useMinutes ? n.minutes ?? 0 : 1;
      }
      for (const n of prevNotes) {
        const di = new Date(`${n.date}T12:00:00`).getDate();
        buckets.prev[Math.min(5, Math.floor((di - 1) / 7))] += useMinutes ? n.minutes ?? 0 : 1;
      }
      for (let i = 0; i < 6; i++) data.push({ label: `Wk ${i + 1}`, cur: buckets.cur[i], prev: buckets.prev[i] });
    }
    return data;
  }, [kind, cur, prev, curNotes, prevNotes, useMinutes]);

  const bothEmpty = curNotes.length === 0 && prevNotes.length === 0;

  return (
    <div className="space-y-4">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Compare</h1>
          <p className="page-sub mt-0.5">
            <span className="font-medium text-[var(--text-2)]">{cur.shortLabel}</span>
            <span className="mx-1.5 text-[var(--border-strong)]">vs</span>
            {prev.shortLabel}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Segmented
            value={kind}
            onChange={(v) => {
              setKind(v as Kind);
              setOffset(0);
            }}
            options={[
              { id: "day", label: "Day" },
              { id: "week", label: "Week" },
              { id: "month", label: "Month" },
            ]}
          />
          <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            <button
              onClick={() => setOffset((o) => o - 1)}
              aria-label="Earlier period"
              className="flex h-9 w-9 items-center justify-center rounded-l-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="h-5 w-px bg-[var(--border)]" />
            <button
              onClick={() => setOffset((o) => Math.min(0, o + 1))}
              disabled={offset === 0}
              aria-label="Later period"
              className="flex h-9 w-9 items-center justify-center rounded-r-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)] disabled:opacity-30"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>

      {notes.length === 0 ? (
        <EmptyState title="Nothing to compare yet" hint="Save a few notes first — then this page shows how today compares to yesterday, this week to last week, and this month to last month." />
      ) : bothEmpty ? (
        <EmptyState title="Nothing logged in these two periods" hint="Nothing was logged on either side of this comparison. Move forward, or log some notes for these days." />
      ) : (
        <>
          {/* headline */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="stat-label">{useMinutes ? "Time tracked" : "Notes"}</p>
                <p className="mt-1.5 text-[30px] font-semibold leading-8 tabular-nums tracking-tight text-[var(--text)]">
                  {useMinutes ? fmtMinutes(curV) : curV}
                </p>
                <p className="mt-1 text-[12px] tabular-nums text-[var(--muted)]">
                  {useMinutes ? fmtMinutes(prevV) : prevV} in the previous {kind === "day" ? "day" : kind}
                </p>
              </div>
              <DeltaBadge pct={headline.pct} isNew={headline.isNew} invert={false} big />
            </div>
            {/* paired bar */}
            <div className="mt-4 space-y-1.5">
              <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500"
                  style={{ width: `${Math.max(2, (curV / Math.max(1, Math.max(curV, prevV))) * 100)}%` }}
                />
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full bg-[var(--surface-3)] transition-[width] duration-500"
                  style={{ width: `${Math.max(2, (prevV / Math.max(1, Math.max(curV, prevV))) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10.5px] text-[var(--muted)]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--accent)]" /> {cur.label}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--surface-3)]" /> {prev.label}
                </span>
              </div>
            </div>
          </div>

          {/* day: side-by-side task lists */}
          {kind === "day" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <DayList title={prev.label} notes={prevNotes} tint="muted" />
              <DayList title={cur.label} notes={curNotes} tint="accent" />
            </div>
          )}

          {/* week / month: paired rhythm chart */}
          {chart && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
              <div className="mb-3 flex items-center justify-between">
                <p className="section-title">{kind === "week" ? "Day by day" : "Week by week"}</p>
                <div className="flex items-center gap-3 text-[10.5px] text-[var(--muted)]">
                  <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[var(--accent)]" />{cur.label}</span>
                  <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[var(--surface-3)]" />{prev.label}</span>
                </div>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} margin={{ top: 2, right: 4, left: -18, bottom: 0 }} barCategoryGap="28%" barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={26} allowDecimals={false} />
                    <Tooltip
                      cursor={{ fill: "var(--surface-2)" }}
                      formatter={(v, name) =>
                        useMinutes ? [fmtMinutes(Number(v)), name === "cur" ? cur.label : prev.label] : [`${v} notes`, name === "cur" ? cur.label : prev.label]
                      }
                    />
                    <Bar dataKey="cur" fill="var(--accent)" radius={[3, 3, 0, 0]} maxBarSize={16} />
                    <Bar dataKey="prev" fill="var(--surface-3)" radius={[3, 3, 0, 0]} maxBarSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* per-activity rows, grouped */}
          <div className="space-y-4">
            {rows.map(({ group, names }) => (
              <section key={group} className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
                <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: group === "other" ? "var(--muted)" : GROUP_META[group].color }}
                  />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
                    {group === "other" ? "Everything else" : GROUP_META[group].label}
                  </p>
                </div>
                {names.map((name) => (
                  <CompareRow key={name} name={name} cur={rollUp(curNotes, name)} prev={rollUp(prevNotes, name)} kind={kind} />
                ))}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ================================================================ pieces */

function CompareRow({ name, cur, prev, kind }: { name: string; cur: Roll; prev: Roll; kind: Kind }) {
  const color = activityColor(name);
  const invert = isInverted(name);

  const useMin = cur.minutes + prev.minutes > 0;
  const curV = useMin ? cur.minutes : cur.count;
  const prevV = useMin ? prev.minutes : prev.count;
  const max = Math.max(1, curV, prevV);
  const d = delta(curV, prevV);

  const fmt = (v: number) => (useMin ? fmtMinutes(v) : `${v}×`);

  return (
    <div className="border-b border-[var(--border)] px-4 py-3 last:border-0">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
          <span className="truncate text-[13px] font-medium text-[var(--text)]">{name}</span>
          {cur.amount > 0 && (
            <span className="shrink-0 rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-[var(--muted)]">
              {fmtAmount(cur.amount, cur.unit)}
            </span>
          )}
        </div>
        <DeltaBadge pct={d.pct} isNew={d.isNew} invert={invert} />
      </div>

      <div className="mt-2 space-y-1">
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{ width: `${Math.max(1.5, (curV / max) * 100)}%`, background: color }}
            />
          </div>
          <span className="w-24 shrink-0 text-right text-[11.5px] font-medium tabular-nums text-[var(--text)]">
            {fmt(curV)} {useMin && <span className="font-normal text-[var(--muted)]">· {cur.count}×</span>}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div
              className="h-full rounded-full bg-[var(--surface-3)] transition-[width] duration-500"
              style={{ width: `${Math.max(1.5, (prevV / max) * 100)}%` }}
            />
          </div>
          <span className="w-24 shrink-0 text-right text-[11.5px] tabular-nums text-[var(--muted)]">
            {fmt(prevV)} {useMin && prev.count > 0 && <span>· {prev.count}×</span>}
          </span>
        </div>
      </div>

      {kind !== "day" && prev.count > 0 && cur.count === 0 && (
        <p className="mt-1.5 text-[11px] text-[var(--muted)]">Didn't show up this {kind === "week" ? "week" : "month"}</p>
      )}
    </div>
  );
}

function DeltaBadge({ pct, isNew, invert, big }: { pct: number | null; isNew: boolean; invert: boolean; big?: boolean }) {
  if (isNew) {
    return (
      <span className={cn("shrink-0 rounded-md bg-emerald-500/10 font-medium text-emerald-600", big ? "px-2.5 py-1.5 text-sm" : "px-1.5 py-0.5 text-[10.5px]")}>
        new
      </span>
    );
  }
  if (pct === null || pct === 0) {
    return (
      <span className={cn("shrink-0 rounded-md bg-[var(--surface-2)] font-medium text-[var(--muted)]", big ? "px-2.5 py-1.5 text-sm" : "px-1.5 py-0.5 text-[10.5px]")}>
        unchanged
      </span>
    );
  }
  const up = pct > 0;
  const good = invert ? !up : up;
  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-0.5 rounded-md font-semibold tabular-nums",
        big ? "px-2.5 py-1.5 text-sm" : "px-1.5 py-0.5 text-[10.5px]",
        good ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-500",
      )}
    >
      {up ? <TrendingUp size={big ? 14 : 11} /> : <TrendingDown size={big ? 14 : 11} />}
      {up ? "+" : ""}
      {pct}%
    </span>
  );
}

function DayList({ title, notes, tint }: { title: string; notes: Note[]; tint: "accent" | "muted" }) {
  const total = minutesOf(notes);
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
        <p className={cn("text-[12px] font-semibold", tint === "accent" ? "text-[var(--accent)]" : "text-[var(--muted)]")}>{title}</p>
        <p className="text-[11px] tabular-nums text-[var(--muted)]">
          {notes.length} {notes.length === 1 ? "note" : "notes"}
          {total > 0 && ` · ${fmtMinutes(total)}`}
        </p>
      </div>
      {notes.length === 0 ? (
        <p className="px-4 py-6 text-center text-[12px] text-[var(--muted)]">Nothing logged</p>
      ) : (
        notes.map((n) => (
          <div key={n.id} className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-2.5 last:border-0">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: activityColor(n.activity) }} />
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--text)]">{n.activity}</span>
            <span className="shrink-0 text-[11px] tabular-nums text-[var(--muted)]">
              {n.minutes != null && n.minutes > 0 && fmtMinutes(n.minutes)}
              {n.amount != null && n.amount > 0 && `${n.minutes ? " · " : ""}${fmtAmount(n.amount, n.unit)}`}
            </span>
          </div>
        ))
      )}
    </div>
  );
}
