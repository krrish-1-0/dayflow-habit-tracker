import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronDown, ChevronUp, Flame, TrendingDown, TrendingUp } from "lucide-react";
import { EmptyState, Segmented, Stat } from "../components/ui";
import { isInverted } from "../lib/activities";
import {
  currentStreak,
  fmtAmount,
  fmtMinutes,
  friendlyDate,
  lastDays,
  longestStreak,
  shortDate,
  sumMinutes,
} from "../lib/util";
import type { Note } from "../types";
import { cn } from "../utils/cn";

type Range = "7" | "30" | "90";
type ChartMetric = "notes" | "minutes";

function ChartTooltip({
  active,
  payload,
  label,
  metric,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
  metric: ChartMetric;
}) {
  if (!active || !payload?.length) return null;
  const val = Number(payload[0]?.value ?? 0);
  return (
    <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-[12px] shadow-[var(--shadow-lg)]">
      <p className="font-medium text-[var(--text)]">{label}</p>
      <p className="tnum text-[var(--muted)]">
        {metric === "minutes" ? fmtMinutes(val) : `${val} ${val === 1 ? "note" : "notes"}`}
      </p>
    </div>
  );
}

export default function TrackPage({ notes }: { notes: Note[] }) {
  const [range, setRange] = useState<Range>("30");
  const [metric, setMetric] = useState<ChartMetric>("notes");
  const [openRow, setOpenRow] = useState<string | null>(null);

  const days = useMemo(() => lastDays(Number(range)), [range]);
  const from = days[0];
  const inRange = useMemo(() => notes.filter((n) => n.date >= from), [notes, from]);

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

  // 12-week (84-day) calm emerald heatmap data
  const heat = useMemo(() => {
    const all84 = lastDays(84);
    const byDate = new Map<string, { count: number; minutes: number }>();
    for (const n of notes) {
      const cur = byDate.get(n.date) ?? { count: 0, minutes: 0 };
      cur.count++;
      cur.minutes += n.minutes ?? 0;
      byDate.set(n.date, cur);
    }
    const max = Math.max(1, ...all84.map((d) => byDate.get(d)?.count ?? 0));
    const cells = all84.map((d) => {
      const info = byDate.get(d) ?? { count: 0, minutes: 0 };
      let level = 0;
      if (info.count > 0) {
        const ratio = info.count / max;
        if (ratio >= 0.75) level = 4;
        else if (ratio >= 0.5) level = 3;
        else if (ratio >= 0.25) level = 2;
        else level = 1;
      }
      return { date: d, count: info.count, minutes: info.minutes, level };
    });
    const activeDays = cells.filter((c) => c.count > 0).length;
    // Arrange into 12 columns × 7 rows (oldest left, newest right)
    const weeks: typeof cells[] = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return { weeks, activeDays };
  }, [notes]);

  const last14 = useMemo(() => lastDays(14), []);

  /** Per-activity rollup: notes, minutes, amount, streak, best streak, trend, 14-day dots. */
  const rows = useMemo(() => {
    const names = [...new Set(inRange.map((n) => n.activity))];
    return names
      .map((name) => {
        const mine = inRange.filter((n) => n.activity === name);
        const mineAll = notes.filter((n) => n.activity === name);
        const minePrev = prev.filter((n) => n.activity === name);
        const minutes = sumMinutes(mine);
        const prevMinutes = sumMinutes(minePrev);
        const amount = mine.reduce((s, n) => s + (n.amount ?? 0), 0);
        const unit = mine.find((n) => n.unit)?.unit ?? "";
        const dates = new Set(mineAll.map((n) => n.date));
        const drift = isInverted(name);
        const useMin = minutes + prevMinutes > 0;
        const curV = useMin ? minutes : mine.length;
        const prevV = useMin ? prevMinutes : minePrev.length;
        const delta =
          prevV > 0
            ? Math.round(((curV - prevV) / prevV) * 100)
            : curV > 0 && minePrev.length === 0
              ? null
              : 0;
        return {
          name,
          drift,
          count: mine.length,
          prevCount: minePrev.length,
          minutes,
          avgMinutes: mine.length > 0 && minutes > 0 ? Math.round(minutes / mine.length) : 0,
          amount,
          unit,
          activeDays: new Set(mine.map((n) => n.date)).size,
          streak: currentStreak(dates),
          best: longestStreak(dates),
          recentDots: last14.map((d) => dates.has(d)),
          delta,
        };
      })
      .sort((a, b) => b.count - a.count || b.minutes - a.minutes);
  }, [inRange, prev, notes, last14]);

  const allDates = useMemo(() => new Set(notes.map((n) => n.date)), [notes]);
  const totalMinutes = sumMinutes(inRange);
  const maxCount = Math.max(1, ...rows.map((r) => r.count));
  const curStreak = currentStreak(allDates);

  if (notes.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="page-title">Tracking</h1>
        <EmptyState
          title="Nothing to track yet"
          hint="Log a few entries and your heatmap, streaks, and progress trends appear here automatically."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* header */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Tracking</h1>
          <p className="page-sub tnum mt-0.5">
            {inRange.length} {inRange.length === 1 ? "entry" : "entries"} · {fmtMinutes(totalMinutes)} · last {range} days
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
      </header>

      {/* calm KPI row */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Entries" value={String(inRange.length)} sub={`in ${range} days`} />
        <Stat label="Time" value={fmtMinutes(totalMinutes)} sub="logged" />
        <Stat
          label="Streak"
          value={`${curStreak}d`}
          sub={`best ${longestStreak(allDates)}d`}
          icon={<Flame size={13.5} />}
          accent={curStreak > 0}
        />
        <Stat label="Habits" value={String(rows.length)} sub="active" />
      </section>

      {/* 12-week consistency heatmap */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <p className="section-title">12-week consistency</p>
          <span className="tnum text-[11.5px] text-[var(--muted)]">
            {heat.activeDays} / 84 active days
          </span>
        </div>
        <div className="overflow-x-auto pb-1">
          <div className="inline-grid grid-flow-col gap-1.5">
            {heat.weeks.map((week, wi) => (
              <div key={wi} className="grid grid-rows-7 gap-1.5">
                {week.map((c) => (
                  <div
                    key={c.date}
                    title={`${friendlyDate(c.date)} · ${c.count} ${c.count === 1 ? "entry" : "entries"}${c.minutes > 0 ? ` · ${fmtMinutes(c.minutes)}` : ""}`}
                    className="h-3.5 w-3.5 rounded-[4px] transition-opacity hover:opacity-80 sm:h-4 sm:w-4"
                    style={{ background: `var(--heat-${c.level})` }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-2.5 flex items-center justify-end gap-1.5 text-[10.5px] text-[var(--muted)]">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lv) => (
            <span
              key={lv}
              className="h-2.5 w-2.5 rounded-[2px]"
              style={{ background: `var(--heat-${lv})` }}
            />
          ))}
          <span>More</span>
        </div>
      </section>

      {/* daily bar chart */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="section-title">Daily activity</p>
          <Segmented
            value={metric}
            onChange={(v) => setMetric(v as ChartMetric)}
            options={[
              { id: "notes", label: "Notes" },
              { id: "minutes", label: "Time" },
            ]}
          />
        </div>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dayChart} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 10 }}
                interval="preserveStartEnd"
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 10 }}
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                width={30}
              />
              <Tooltip cursor={{ fill: "var(--surface-2)" }} content={<ChartTooltip metric={metric} />} />
              <Bar
                dataKey={metric}
                fill="var(--accent)"
                radius={[4, 4, 0, 0]}
                maxBarSize={20}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* per-activity streak rows with progressive disclosure */}
      <section className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
        <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
          <p className="section-title">By habit</p>
          <p className="text-[11.5px] text-[var(--muted)]">vs previous {range} days</p>
        </div>

        {rows.map((r) => {
          const isOpen = openRow === r.name;
          const goodDelta = r.delta === null ? !r.drift : r.drift ? r.delta < 0 : r.delta > 0;
          return (
            <div key={r.name} className="border-b border-[var(--border)] last:border-0">
              <button
                type="button"
                onClick={() => setOpenRow(isOpen ? null : r.name)}
                aria-expanded={isOpen}
                className="w-full px-4 py-3 text-left transition-colors hover:bg-[var(--surface-hover)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full",
                        r.drift ? "bg-[var(--muted)]/55" : "bg-[var(--accent)]",
                      )}
                    />
                    <span className="truncate text-[13.5px] font-medium text-[var(--text)]">{r.name}</span>
                    {r.streak > 1 && !r.drift && (
                      <span className="tnum inline-flex shrink-0 items-center gap-0.5 rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--accent-text)]">
                        <Flame size={9.5} /> {r.streak}d
                      </span>
                    )}
                    {r.drift && (
                      <span className="rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                        drift
                      </span>
                    )}
                  </div>

                  <div className="tnum flex shrink-0 items-center gap-2.5 text-[11.5px] text-[var(--muted)]">
                    <span className="font-medium text-[var(--text-2)]">{r.count}×</span>
                    {r.minutes > 0 && <span>{fmtMinutes(r.minutes)}</span>}
                    {r.amount > 0 && <span>{fmtAmount(r.amount, r.unit)}</span>}
                    {r.delta !== null && r.delta !== 0 && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 font-medium",
                          goodDelta ? "text-[var(--accent-text)]" : "text-[var(--danger)]",
                        )}
                      >
                        {r.delta > 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                        {Math.abs(r.delta)}%
                      </span>
                    )}
                    {r.delta === null && (
                      <span className={cn("font-medium", r.drift ? "text-[var(--muted)]" : "text-[var(--accent-text)]")}>
                        new
                      </span>
                    )}
                    {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </div>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-500",
                      r.drift ? "bg-[var(--muted)]/50" : "bg-[var(--accent)]",
                    )}
                    style={{ width: `${(r.count / maxCount) * 100}%` }}
                  />
                </div>
              </button>

              {isOpen && (
                <div className="anim-fade border-t border-[var(--border)] bg-[var(--bg)]/60 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="tnum flex flex-wrap gap-x-5 gap-y-1 text-[11.5px] text-[var(--muted)]">
                      <span>
                        Best streak: <strong className="font-semibold text-[var(--text)]">{r.best}d</strong>
                      </span>
                      <span>
                        Active days: <strong className="font-semibold text-[var(--text)]">{r.activeDays}</strong>
                      </span>
                      {r.avgMinutes > 0 && (
                        <span>
                          Avg session: <strong className="font-semibold text-[var(--text)]">{fmtMinutes(r.avgMinutes)}</strong>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1" title="Last 14 days">
                      <span className="mr-1 text-[10.5px] text-[var(--muted)]">14d</span>
                      {r.recentDots.map((hit, idx) => (
                        <span
                          key={idx}
                          className={cn(
                            "h-2 w-2 rounded-[2px]",
                            hit
                              ? r.drift
                                ? "bg-[var(--muted)]/60"
                                : "bg-[var(--accent)]"
                              : "bg-[var(--surface-3)]",
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
