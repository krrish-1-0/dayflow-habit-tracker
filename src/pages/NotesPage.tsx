import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import Composer from "../components/Composer";
import NoteCard from "../components/NoteCard";
import { EmptyState, Stat } from "../components/ui";
import { fmtMinutes, friendlyDate, sumMinutes, todayKey } from "../lib/util";
import type { Note } from "../types";
import { cn } from "../utils/cn";

export default function NotesPage({ notes }: { notes: Note[] }) {
  const [query, setQuery] = useState("");
  const [activityFilter, setActivityFilter] = useState<string | null>(null);
  const [editing, setEditing] = useState<Note | null>(null);

  const activities = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of notes) counts.set(n.activity, (counts.get(n.activity) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  }, [notes]);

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

  const today = notes.filter((n) => n.date === todayKey());
  const isFiltering = !!query.trim() || !!activityFilter;

  return (
    <div>
      {/* header */}
      <div className="mb-4">
        <h1 className="page-title">Notes</h1>
        <p className="page-sub mt-0.5">
          {notes.length} {notes.length === 1 ? "note" : "notes"} · {today.length} today
          {sumMinutes(today) > 0 && ` · ${fmtMinutes(sumMinutes(today))} tracked today`}
        </p>
      </div>

      {/* composer */}
      <div className="mb-4">
        <Composer notes={notes} editing={editing} onDone={() => setEditing(null)} />
      </div>

      {/* today snapshot */}
      {today.length > 0 && !isFiltering && (
        <div className="mb-4 grid grid-cols-3 gap-2.5">
          <Stat label="Today" value={String(today.length)} sub={today.length === 1 ? "note" : "notes"} />
          <Stat label="Time today" value={fmtMinutes(sumMinutes(today))} />
          <Stat label="Activities" value={String(new Set(today.map((n) => n.activity)).size)} sub="distinct" />
        </div>
      )}

      {/* search + filters */}
      {notes.length > 0 && (
        <div className="mb-4 space-y-2">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes, activities, #tags…"
              aria-label="Search notes"
              className="h-10 min-h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-9 pr-9 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/18"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {activities.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {activities.map(([name, count]) => (
                <button
                  key={name}
                  onClick={() => setActivityFilter(activityFilter === name ? null : name)}
                  className={cn(
                    "min-h-8 rounded-md border px-2 text-[11.5px] font-medium transition-colors",
                    activityFilter === name
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]",
                  )}
                >
                  {name}
                  <span className="ml-1 opacity-60">{count}</span>
                </button>
              ))}
              {activityFilter && (
                <button onClick={() => setActivityFilter(null)} className="min-h-8 px-2 text-[11.5px] font-medium text-[var(--muted)] underline hover:text-[var(--text)]">
                  Clear
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* list */}
      {notes.length === 0 ? (
        <EmptyState
          title="No notes yet"
          hint="Write what you did above — “Gym, 4 sets of 10” — and DayFlow starts tracking it for you."
        />
      ) : filtered.length === 0 ? (
        <EmptyState title="Nothing matches" hint="Try a different word, or clear the filters." />
      ) : (
        <div className="space-y-5">
          {days.map(([date, items]) => {
            const mins = sumMinutes(items);
            return (
              <section key={date}>
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <h2 className="text-[13px] font-semibold text-[var(--text)]">{friendlyDate(date)}</h2>
                  <span className="text-[11px] tabular-nums text-[var(--muted)]">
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
