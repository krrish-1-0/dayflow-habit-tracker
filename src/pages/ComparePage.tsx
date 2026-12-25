import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Check, ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from "lucide-react";
import { EmptyState, Segmented } from "../components/ui";
import { GROUP_META, GROUP_ORDER, isInverted, presetFor, type GroupId } from "../lib/activities";
import {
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
        label: offset === 0 ? "This week" : `${shortDate(curStart)} – ${shortDate(shiftDate(curStart, 6))}`,
        shortLabel: `${shortDate(curStart)} – ${shortDate(shiftDate(curStart, 6))}`,
      },
      prev: {
        start: prevStart,
        end: shiftDate(prevStart, 6),
        label: offset === 0 ? "Last week" : `${shortDate(prevStart)} – ${shortDate(shiftDate(prevStart, 6))}`,
        shortLabel: `${shortDate(prevStart)} – ${shortDate(shiftDate(prevStart, 6))}`,
      },
    };
  }
  const d = new Date(`${today}T12:00:00`);
  const cm = new Date(d.getFullYear(), d.getMonth() + offset, 1);
  const pm = new Date(d.getFullYear(), d.getMonth() + offset - 1, 1);
  const endOf = (x: Date) => new Date(x.getFullYear(), x.getMonth() + 1, 0);
  const keyOf = (x: Date) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  return {
    cur: {
      start: keyOf(cm),
      end: keyOf(endOf(cm)),
      label: monthLabel(cm.getFullYear(), cm.getMonth()),
      shortLabel: monthLabel(cm.getFullYear(), cm.getMonth()),
    },
    prev: {
      start: keyOf(pm),
      end: keyOf(endOf(pm)),
      label: monthLabel(pm.getFullYear(), pm.getMonth()),
      shortLabel: monthLabel(pm.getFullYear(), pm.getMonth()),
    },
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

function PairedTooltip({
  active,
  payload,
  label,
  useMinutes,
  curLabel,
  prevLabel,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string; value?: number }>;
  label?: string;
  useMinutes: boolean;
  curLabel: string;
  prevLabel: string;
}) {
  if (!active || !payload?.length) return null;
  const fmt = (v: number) => (useMinutes ? fmtMinutes(v) : `${v} ${v === 1 ? "note" : "notes"}`);
  return (
    <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-[12px] shadow-[var(--shadow-lg)]">
      <p className="mb-1 font-medium text-[var(--text)]">{label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="tnum flex items-center justify-between gap-4 text-[11.5px]">
          <span className="flex items-center gap-1.5 text-[var(--muted)]">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: entry.dataKey === "cur" ? "var(--accent)" : "var(--bar-muted)" }}
            />
            {entry.dataKey === "cur" ? curLabel : prevLabel}
          </span>
          <span className="font-medium text-[var(--text)]">{fmt(Number(entry.value ?? 0))}</span>
        </div>
      ))}
    </div>
  );
}

/* ================================================================ page */

export default function ComparePage({ notes }: { notes: Note[] }) {
  const [kind, setKind] = useState<Kind>("day");
  const [offset, setOffset] = useState(0);

  const { cur, prev } = useMemo(() => periodRange(kind, offset), [kind, offset]);
  const curNotes = useMemo(() => inRange(notes, cur), [notes, cur]);
  const prevNotes = useMemo(() => inRange(notes, prev), [notes, prev]);

  const curMin = minutesOf(curNotes);
  const prevMin = minutesOf(prevNotes);
  const useMinutes = curMin + prevMin > 0;
  const curV = useMinutes ? curMin : curNotes.length;
  const prevV = useMinutes ? prevMin : prevNotes.length;
  const headline = delta(curV, prevV);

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
      (g) => ({
        group: g,
        names: byGroup
          .get(g)!
          .sort((a, b) => rollUp(curNotes, b).count - rollUp(curNotes, a).count || a.localeCompare(b)),
      }),
    );
    if (byGroup.has("other")) ordered.push({ group: "other", names: byGroup.get("other")!.sort() });
    return ordered;
  }, [curNotes, prevNotes]);

  const chart = useMemo(() => {
    if (kind === "day") return null;
    const data: { label: string; cur: number; prev: number }[] = [];
    if (kind === "week") {
      const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      for (let i = 0; i < 7; i++) {
        const curDay = shiftDate(cur.start, i);
        const prevDay = shiftDate(prev.start, i);
        data.push({
          label: days[i],
          cur: useMinutes
            ? minutesOf(curNotes.filter((n) => n.date === curDay))
            : curNotes.filter((n) => n.date === curDay).length,
          prev: useMinutes
            ? minutesOf(prevNotes.filter((n) => n.date === prevDay))
            : prevNotes.filter((n) => n.date === prevDay).length,
        });
      }
    } else {
      const curB = Array(6).fill(0) as number[];
      const prevB = Array(6).fill(0) as number[];
      for (const n of curNotes) {
        const di = new Date(`${n.date}T12:00:00`).getDate();
        curB[Math.min(5, Math.floor((di - 1) / 7))] += useMinutes ? (n.minutes ?? 0) : 1;
      }
      for (const n of prevNotes) {
        const di = new Date(`${n.date}T12:00:00`).getDate();
        prevB[Math.min(5, Math.floor((di - 1) / 7))] += useMinutes ? (n.minutes ?? 0) : 1;
      }
      for (let i = 0; i < 6; i++) data.push({ label: `Wk ${i + 1}`, cur: curB[i], prev: prevB[i] });
    }
    return data;
  }, [kind, cur, prev, curNotes, prevNotes, useMinutes]);

  const bothEmpty = curNotes.length === 0 && prevNotes.length === 0;

  return (
    <div className="space-y-4">
      {/* header */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Compare</h1>
          <p className="page-sub tnum mt-0.5">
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
              type="button"
              onClick={() => setOffset((o) => o - 1)}
              aria-label="Earlier period"
              className="flex h-8 w-8 items-center justify-center rounded-l-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="h-4 w-px bg-[var(--border)]" />
            <button
              type="button"
              onClick={() => setOffset((o) => Math.min(0, o + 1))}
              disabled={offset === 0}
              aria-label="Later period"
              className="flex h-8 w-8 items-center justify-center rounded-r-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)] disabled:opacity-30"
            >
              <ChevronRight size={14} />
            </button>
          </div>
          {offset !== 0 && (
            <button
              type="button"
              onClick={() => setOffset(0)}
              className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11.5px] font-medium text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
            >
              Current
            </button>
          )}
        </div>
      </header>

      {notes.length === 0 ? (
        <EmptyState
          title="Nothing to compare yet"
          hint="Log a few entries first — then this view compares today to yesterday, this week to last week, and this month to last month."
        />
      ) : bothEmpty ? (
        <EmptyState
          title="Nothing logged in these periods"
          hint="Move to another period or log some notes for these days."
        />
      ) : (
        <>
          {/* headline card */}
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="stat-label">{useMinutes ? "Time tracked" : "Entries"}</p>
                <p className="tnum mt-1 text-[30px] font-semibold leading-9 tracking-[-0.03em] text-[var(--text)]">
                  {useMinutes ? fmtMinutes(curV) : curV}
                </p>
                <p className="tnum mt-0.5 text-[12px] text-[var(--muted)]">
                  {useMinutes ? fmtMinutes(prevV) : prevV} in the previous {kind}
                </p>
              </div>
              <DeltaBadge pct={headline.pct} isNew={headline.isNew} invert={false} big />
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500"
                  style={{ width: `${curV === 0 ? 0 : Math.max(2, (curV / Math.max(1, curV, prevV)) * 100)}%` }}
                />
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full bg-[var(--bar-muted)] transition-[width] duration-500"
                  style={{ width: `${prevV === 0 ? 0 : Math.max(2, (prevV / Math.max(1, curV, prevV)) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between pt-0.5 text-[11px] text-[var(--muted)]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--accent)]" /> {cur.label}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--bar-muted)]" /> {prev.label}
                </span>
              </div>
            </div>
          </section>

          {/* day: side-by-side lists */}
          {kind === "day" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <DayList title={prev.label} notes={prevNotes} active={false} />
              <DayList title={cur.label} notes={curNotes} active />
            </div>
          )}

          {/* week / month: paired bar chart */}
          {chart && (
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="section-title">{kind === "week" ? "Day by day" : "Week by week"}</p>
                <div className="flex items-center gap-3 text-[11px] text-[var(--muted)]">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                    {cur.label}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--bar-muted)]" />
                    {prev.label}
                  </span>
                </div>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barCategoryGap="30%" barGap={3}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={28} allowDecimals={false} />
                    <Tooltip
                      cursor={{ fill: "var(--surface-2)" }}
                      content={<PairedTooltip useMinutes={useMinutes} curLabel={cur.label} prevLabel={prev.label} />}
                    />
                    <Bar dataKey="cur" fill="var(--accent)" radius={[3, 3, 0, 0]} maxBarSize={16} />
                    <Bar dataKey="prev" fill="var(--bar-muted)" radius={[3, 3, 0, 0]} maxBarSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {/* grouped per-activity rows */}
          <div className="space-y-3">
            {rows.map(({ group, names }) => (
              <section
                key={group}
                className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]"
              >
                <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
                    {group === "other" ? "Other" : GROUP_META[group].label}
                  </p>
                  <span className="tnum text-[10.5px] text-[var(--muted)]">{names.length}</span>
                </div>
                {names.map((name) => (
                  <CompareRow
                    key={name}
                    name={name}
                    cur={rollUp(curNotes, name)}
                    prev={rollUp(prevNotes, name)}
                    kind={kind}
                  />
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
          <span
            className={cn(
              "h-2 w-2 shrink-0 rounded-full",
              invert ? "bg-[var(--muted)]/55" : "bg-[var(--accent)]",
            )}
          />
          <span className="truncate text-[13.5px] font-medium text-[var(--text)]">{name}</span>
          {cur.amount > 0 && (
            <span className="tnum shrink-0 rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--muted)]">
              {fmtAmount(cur.amount, cur.unit)}
            </span>
          )}
        </div>
        <DeltaBadge pct={d.pct} isNew={d.isNew} invert={invert} />
      </div>

      <div className="mt-2 space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-500",
                invert ? "bg-[var(--muted)]/55" : "bg-[var(--accent)]",
              )}
              style={{ width: `${curV === 0 ? 0 : Math.max(2, (curV / max) * 100)}%` }}
            />
          </div>
          <span className="tnum w-24 shrink-0 text-right text-[11.5px] font-medium text-[var(--text)]">
            {fmt(curV)}{" "}
            {useMin && cur.count > 0 && <span className="font-normal text-[var(--muted)]">· {cur.count}×</span>}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div
              className="h-full rounded-full bg-[var(--bar-muted)] transition-[width] duration-500"
              style={{ width: `${prevV === 0 ? 0 : Math.max(2, (prevV / max) * 100)}%` }}
            />
          </div>
          <span className="tnum w-24 shrink-0 text-right text-[11.5px] text-[var(--muted)]">
            {fmt(prevV)} {useMin && prev.count > 0 && <span>· {prev.count}×</span>}
          </span>
        </div>
      </div>

      {kind !== "day" && prev.count > 0 && cur.count === 0 && (
        <p className="mt-1.5 text-[11px] text-[var(--muted)]">Not logged this {kind}</p>
      )}
    </div>
  );
}

function DeltaBadge({
  pct,
  isNew,
  invert,
  big,
}: {
  pct: number | null;
  isNew: boolean;
  invert: boolean;
  big?: boolean;
}) {
  if (isNew) {
    return (
      <span
        className={cn(
          "shrink-0 rounded-md font-medium",
          invert
            ? "bg-[var(--surface-2)] text-[var(--muted)]"
            : "bg-[var(--accent-soft)] text-[var(--accent-text)]",
          big ? "px-2.5 py-1 text-[13px]" : "px-1.5 py-0.5 text-[10.5px]",
        )}
      >
        new
      </span>
    );
  }
  if (pct === null || pct === 0) {
    return (
      <span
        className={cn(
          "shrink-0 rounded-md bg-[var(--surface-2)] font-medium text-[var(--muted)]",
          big ? "px-2.5 py-1 text-[13px]" : "px-1.5 py-0.5 text-[10.5px]",
        )}
      >
        flat
      </span>
    );
  }
  const up = pct > 0;
  const good = invert ? !up : up;
  return (
    <span
      className={cn(
        "tnum inline-flex shrink-0 items-center gap-0.5 rounded-md font-semibold",
        big ? "px-2.5 py-1 text-[13px]" : "px-1.5 py-0.5 text-[10.5px]",
        good
          ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
          : "bg-[var(--danger-soft)] text-[var(--danger)]",
      )}
    >
      {up ? <TrendingUp size={big ? 13 : 10.5} /> : <TrendingDown size={big ? 13 : 10.5} />}
      {up ? "+" : ""}
      {pct}%
    </span>
  );
}

function DayList({ title, notes, active }: { title: string; notes: Note[]; active: boolean }) {
  const total = minutesOf(notes);
  return (
    <section className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
        <p className={cn("text-[12.5px] font-semibold", active ? "text-[var(--text)]" : "text-[var(--muted)]")}>
          {title}
        </p>
        <p className="tnum text-[11px] text-[var(--muted)]">
          {notes.length} {notes.length === 1 ? "note" : "notes"}
          {total > 0 && ` · ${fmtMinutes(total)}`}
        </p>
      </div>
      {notes.length === 0 ? (
        <p className="px-4 py-6 text-center text-[12px] text-[var(--muted)]">Nothing logged</p>
      ) : (
        notes.map((n) => {
          const drift = isInverted(n.activity);
          return (
            <div
              key={n.id}
              className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-2.5 last:border-0"
            >
              <span
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm",
                  active && !drift
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "bg-[var(--surface-2)] text-[var(--muted)]",
                )}
              >
                {drift ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--muted)]" />
                ) : (
                  <Check size={10} strokeWidth={2.6} />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--text)]">
                {n.activity}
              </span>
              <span className="tnum shrink-0 text-[11px] text-[var(--muted)]">
                {n.minutes != null && n.minutes > 0 && fmtMinutes(n.minutes)}
                {n.amount != null && n.amount > 0 && `${n.minutes ? " · " : ""}${fmtAmount(n.amount, n.unit)}`}
              </span>
            </div>
          );
        })
      )}
    </section>
  );
}
