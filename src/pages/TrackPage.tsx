import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Flame, TrendingDown, TrendingUp } from "lucide-react";
import { EmptyState, Segmented, Stat } from "../components/ui";
import {
  activityColor,
  currentStreak,
  fmtAmount,
  fmtMinutes,
  lastDays,
  longestStreak,
  shortDate,
  sumMinutes,
} from "../lib/util";
import type { Note } from "../types";

type Range = "7" | "30" | "90";

export default function TrackPage({ notes }: { notes: Note[] }) {
  const [range, setRange] = useState<Range>("30");
  const days = useMemo(() => lastDays(Number(range)), [range]);
  const from = days[0];

  const inRange = useMemo(() => notes.filter((n) => n.date >= from), [notes, from]);

  /** Previous window of the same length, for comparison. */
  const prev = useMemo(() => {
    const len = days.length;
    const prevFrom = lastDays(len * 2)[0];
    return notes.filter((n) => n.date >= prevFrom && n.date < from);
  }, [notes, days.length, from]);

  const dayChart = useMemo(
    () =>
      days.map((d) => {
        const items = inRange.filter((n) => n.date === d);
        return { day: shortDate(d), notes: items.length, minutes: sumMinutes(items) };
      }),
    [days, inRange],
  );

  /** Per-activity rollup: notes, minutes, amount, streak, trend vs previous window. */
  const rows = useMemo(() => {
    const names = [...new Set(inRange.map((n) => n.activity))];
    return names
      .map((name) => {
        const mine = inRange.filter((n) => n.activity === name);
        const mineePrev = prev.filter((n) => n.activity === name);
        const minutes = sumMinutes(mine);
        const prevMinutes = sumMinutes(mineePrev);
        const amount = mine.reduce((s, n) => s + (n.amount ?? 0), 0);
        const unit = mine.find((n) => n.unit)?.unit ?? "";
        const dates = new Set(mine.map((n) => n.date));
        const delta =
          prevMinutes > 0
            ? Math.round(((minutes - prevMinutes) / prevMinutes) * 100)
            : minutes > 0 && mineePrev.length === 0
              ? null
              : 0;
        return {
          name,
          color: activityColor(name),
          count: mine.length,
          prevCount: mineePrev.length,
          minutes,
          amount,
          unit,
          days: dates.size,
          streak: currentStreak(dates),
          delta,
        };
      })
      .sort((a, b) => b.count - a.count || b.minutes - a.minutes);
  }, [inRange, prev]);

  const allDates = useMemo(() => new Set(notes.map((n) => n.date)), [notes]);
  const totalMinutes = sumMinutes(inRange);
  const maxCount = Math.max(1, ...rows.map((r) => r.count));

  if (notes.length === 0) {
    return (
      <div>
        <h1 className="page-title mb-4">Tracking</h1>
        <EmptyState title="Nothing to track yet" hint="Save a few notes and your progress, streaks and trends appear here automatically." />
      </div>
    );
  }

  return (
    <div>
      {/* header */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Tracking</h1>
          <p className="page-sub mt-0.5">
            {inRange.length} notes · {fmtMinutes(totalMinutes)} · last {range} days
          </p>
        </div>
        <Segmented
          value={range}
          onChange={(v) => setRange(v as Range)}
          options={[
            { id: "7", label: "7d" },
            { id: "30", label: "30d" },
            { id: "90", label: "90d" },
          ]}
        />
      </div>

      {/* stats */}
      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Notes" value={String(inRange.length)} sub={`in ${range} days`} />
        <Stat label="Time" value={fmtMinutes(totalMinutes)} sub="logged" />
        <Stat
          label="Streak"
          value={`${currentStreak(allDates)}d`}
          sub={`best ${longestStreak(allDates)}d`}
          icon={<Flame size={14} />}
          color="#f97316"
        />
        <Stat label="Activities" value={String(rows.length)} sub="tracked" />
      </div>

      {/* daily chart */}
      <div className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
        <p className="section-title mb-3">Notes per day</p>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dayChart} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 10 }} interval="preserveStartEnd" tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} tickLine={false} axisLine={false} width={28} />
              <Tooltip
                cursor={{ fill: "var(--surface-2)" }}
                formatter={(v, name) => (name === "minutes" ? fmtMinutes(Number(v)) : `${v} notes`)}
              />
              <Bar dataKey="notes" fill="var(--accent)" radius={[3, 3, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* per-activity progress */}
      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
        <div className="border-b border-[var(--border)] px-4 py-3">
          <p className="section-title">By activity</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Compared with the previous {range} days</p>
        </div>

        {rows.map((r) => (
          <div key={r.name} className="border-b border-[var(--border)] px-4 py-3 last:border-0">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color }} />
                <span className="truncate text-[13px] font-medium text-[var(--text)]">{r.name}</span>
                {r.streak > 1 && (
                  <span className="flex shrink-0 items-center gap-0.5 rounded bg-orange-500/10 px-1.5 py-0.5 text-[10px] font-medium text-orange-600">
                    <Flame size={9} /> {r.streak}d
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2.5 text-[11.5px] tabular-nums text-[var(--muted)]">
                <span className="font-medium text-[var(--text-2)]">{r.count}×</span>
                {r.minutes > 0 && <span>{fmtMinutes(r.minutes)}</span>}
                {r.amount > 0 && <span>{fmtAmount(r.amount, r.unit)}</span>}
                {r.delta !== null && r.delta !== 0 && (
                  <span className={r.delta > 0 ? "flex items-center gap-0.5 text-emerald-600" : "flex items-center gap-0.5 text-red-500"}>
                    {r.delta > 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                    {Math.abs(r.delta)}%
                  </span>
                )}
                {r.delta === null && <span className="text-emerald-600">new</span>}
              </div>
            </div>

            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{ width: `${(r.count / maxCount) * 100}%`, background: r.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
