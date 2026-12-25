import { useMemo, useState } from "react";
import { Check, Flame, Search, X } from "lucide-react";
import Composer from "../components/Composer";
import NoteCard from "../components/NoteCard";
import { EmptyState, Stat } from "../components/ui";
import { isInverted } from "../lib/activities";
import { currentStreak, fmtMinutes, friendlyDate, longestStreak, sumMinutes, todayKey } from "../lib/util";
import type { Note } from "../types";
import { cn } from "../utils/cn";

function todayHeading(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}

export default function NotesPage({ notes }: { notes: Note[] }) {
  const [query, setQuery] = useState("");
  const [activityFilter, setActivityFilter] = useState<string | null>(null);
  const [editing, setEditing] = useState<Note | null>(null);

  const todayStr = todayKey();
  const today = useMemo(() => notes.filter((n) => n.date === todayStr), [notes, todayStr]);
  const todayMinutes = useMemo(() => sumMinutes(today), [today]);
  const todayHabits = useMemo(() => new Set(today.map((n) => n.activity)), [today]);
  const allDates = useMemo(() => new Set(notes.map((n) => n.date)), [notes]);
  const streak = useMemo(() => currentStreak(allDates), [allDates]);
  const bestStreak = useMemo(() => longestStreak(allDates), [allDates]);

  const activities = useMemo(() => {
    const map = new Map<string, { count: number; dates: Set<string> }>();
    for (const n of notes) {
      const entry = map.get(n.activity) ?? { count: 0, dates: new Set<string>() };
      entry.count++;
      entry.dates.add(n.date);
      map.set(n.activity, entry);
    }
    return [...map.entries()]
      .map(([name, info]) => ({
        name,
        count: info.count,
        streak: currentStreak(info.dates),
        doneToday: info.dates.has(todayStr),
        drift: isInverted(name),
      }))
      .sort((a, b) => Number(b.doneToday) - Number(a.doneToday) || b.streak - a.streak || b.count - a.count)
      .slice(0, 10);
  }, [notes, todayStr]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (activityFilter && n.activity !== activityFilter) return false;
      if (!q) return true;
      return (
        n.activity.toLowerCase().includes(q) ||
        n.text.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q)) ||
        n.date.includes(q)
      );
    });
  }, [notes, query, activityFilter]);

  /** Group notes by day, newest first. */
  const days = useMemo(() => {
    const map = new Map<string, Note[]>();
    for (const n of filtered) {
      const arr = map.get(n.date) ?? [];
      arr.push(n);
      map.set(n.date, arr);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  return (
    <div className="space-y-5">
      {/* quiet studio header */}
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[11.5px] font-medium text-[var(--muted)]">{todayHeading()}</p>
          <h1 className="page-title mt-0.5">Daily Log</h1>
        </div>
        {notes.length > 0 && (
          <p className="tnum text-[12px] text-[var(--muted)]">
            {notes.length} {notes.length === 1 ? "entry" : "entries"} total
          </p>
        )}
      </header>

      {/* clean quick-note capture */}
      <Composer notes={notes} editing={editing} onDone={() => setEditing(null)} />

      {/* calm KPI summary row */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" aria-label="Today summary">
        <Stat
          label="Streak"
          value={`${streak}d`}
          sub={`best ${bestStreak}d`}
          icon={<Flame size={13.5} />}
          accent={streak > 0}
        />
        <Stat
          label="Today"
          value={String(today.length)}
          sub={today.length === 1 ? "entry logged" : "entries logged"}
        />
        <Stat
          label="Time today"
          value={fmtMinutes(todayMinutes)}
          sub={todayMinutes > 0 ? "tracked" : "none yet"}
        />
        <Stat
          label="Habits today"
          value={String(todayHabits.size)}
          sub={activities.length > 0 ? `of ${activities.length} active` : "distinct"}
        />
      </section>

      {/* scannable habit streak chips + search */}
      {notes.length > 0 && (
        <section className="space-y-2.5" aria-label="Filters">
          {activities.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {activities.map((a) => {
                const selected = activityFilter === a.name;
                return (
                  <button
                    key={a.name}
                    type="button"
                    onClick={() => setActivityFilter(selected ? null : a.name)}
                    aria-pressed={selected}
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11.5px] font-medium transition-colors",
                      selected
                        ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-2)] hover:border-[var(--border-strong)] hover:text-[var(--text)]",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-3.5 w-3.5 items-center justify-center rounded-sm",
                        a.doneToday
                          ? a.drift
                            ? "bg-[var(--surface-2)] text-[var(--muted)]"
                            : "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border border-[var(--border-strong)]",
                      )}
                      aria-hidden="true"
                    >
                      {a.doneToday && !a.drift && <Check size={9.5} strokeWidth={2.8} />}
                      {a.doneToday && a.drift && <span className="h-1 w-1 rounded-full bg-[var(--muted)]" />}
                    </span>
                    <span>{a.name}</span>
                    {a.streak > 1 && !a.drift ? (
                      <span className="tnum text-[10.5px] font-semibold text-[var(--accent-text)]">
                        {a.streak}d
                      </span>
                    ) : (
                      <span className="tnum text-[10.5px] text-[var(--muted)]">{a.count}</span>
                    )}
                  </button>
                );
              })}
              {activityFilter && (
                <button
                  type="button"
                  onClick={() => setActivityFilter(null)}
                  className="h-7 px-1.5 text-[11.5px] font-medium text-[var(--muted)] hover:text-[var(--text)]"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes, habits, #tags…"
              aria-label="Search notes"
              className="h-9 min-h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8.5 pr-8.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]/75 transition-colors hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/15"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </section>
      )}

      {/* chronological day feed */}
      {notes.length === 0 ? (
        <EmptyState
          title="No entries yet"
          hint="Write what you did above — e.g. “Gym” or “Book Reading” — and DayFlow builds your streaks, totals, and trends automatically."
        />
      ) : filtered.length === 0 ? (
        <EmptyState title="Nothing matches" hint="Try another search term or clear your active filter." />
      ) : (
        <div className="space-y-6">
          {days.map(([date, items]) => {
            const mins = sumMinutes(items);
            return (
              <section key={date}>
                <div className="mb-2 flex items-baseline justify-between gap-2 px-0.5">
                  <h2 className="text-[12.5px] font-semibold text-[var(--text)]">{friendlyDate(date)}</h2>
                  <span className="tnum text-[11px] text-[var(--muted)]">
                    {items.length} {items.length === 1 ? "note" : "notes"}
                    {mins > 0 && ` · ${fmtMinutes(mins)}`}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.map((n) => (
                    <NoteCard key={n.id} note={n} query={query} onEdit={setEditing} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
