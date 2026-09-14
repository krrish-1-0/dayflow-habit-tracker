import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Clock, Hash, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button, Input } from "./ui";
import { addNote, updateNote, type NoteDraft } from "../db";
import { PRESET_ACTIVITIES } from "../lib/activities";
import { activityColor, todayKey } from "../lib/util";
import type { Note } from "../types";
import { cn } from "../utils/cn";

const UNITS = ["reps", "pages", "km", "sets", "steps", "items"];

/** Quick minute presets — tap instead of typing. */
const MINUTES = [15, 30, 45, 60, 90];

export default function Composer({
  notes,
  editing,
  onDone,
}: {
  notes: Note[];
  editing?: Note | null;
  onDone?: () => void;
}) {
  const [activity, setActivity] = useState("");
  const [text, setText] = useState("");
  const [date, setDate] = useState(todayKey());
  const [minutes, setMinutes] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [unit, setUnit] = useState("");
  const [expanded, setExpanded] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  // Load the note being edited
  useEffect(() => {
    if (!editing) return;
    setActivity(editing.activity);
    setText(editing.text);
    setDate(editing.date);
    setMinutes(editing.minutes != null ? String(editing.minutes) : "");
    setAmount(editing.amount != null ? String(editing.amount) : "");
    setUnit(editing.unit);
    setExpanded(true);
  }, [editing]);

  // Grow the textarea with its content
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [text]);

  /** The 19 named activities first, then anything custom you've used before. */
  const suggestions = useMemo(() => {
    const q = activity.trim().toLowerCase();
    const counts = new Map<string, number>();
    for (const n of notes) counts.set(n.activity, (counts.get(n.activity) ?? 0) + 1);

    const presets = PRESET_ACTIVITIES.map((p) => p.name).filter(
      (name) => (!q || name.toLowerCase().includes(q)) && name.toLowerCase() !== q,
    );
    const presetLower = new Set(PRESET_ACTIVITIES.map((p) => p.name.toLowerCase()));
    const custom = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)
      .filter((name) => !presetLower.has(name.toLowerCase()))
      .filter((name) => (!q || name.toLowerCase().includes(q)) && name.toLowerCase() !== q);

    return [...presets, ...custom].slice(0, 8);
  }, [activity, notes]);

  const reset = () => {
    setActivity("");
    setText("");
    setDate(todayKey());
    setMinutes("");
    setAmount("");
    setUnit("");
    setExpanded(false);
  };

  const save = async () => {
    const name = activity.trim();
    if (!name) {
      toast.error("Give it a name — e.g. Gym, Reading, Deep work");
      return;
    }
    const tags = Array.from(text.matchAll(/#([\w-]+)/g)).map((m) => m[1]);
    const draft: NoteDraft = {
      date,
      activity: name,
      minutes: minutes.trim() ? Math.max(0, Number(minutes)) : null,
      amount: amount.trim() ? Number(amount) : null,
      unit: amount.trim() ? unit || "" : "",
      text: text.trim(),
      tags,
    };

    if (editing) {
      await updateNote({ ...editing, ...draft });
      toast.success("Note updated");
      onDone?.();
    } else {
      await addNote(draft);
      toast.success(`Saved · ${name}`);
      reset();
      onDone?.();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void save();
    }
  };

  const color = activity.trim() ? activityColor(activity.trim()) : "var(--border-strong)";

  return (
    <div
      className="overflow-hidden rounded-xl border bg-[var(--surface)] shadow-[var(--shadow)] transition-colors"
      style={{ borderColor: expanded ? color : "var(--border)" }}
      onKeyDown={onKeyDown}
    >
      {/* Activity name */}
      <div className="flex items-center gap-2.5 px-3 pt-3">
        <span
          className="h-6 w-1 shrink-0 rounded-full transition-colors"
          style={{ background: color }}
        />
        <input
          value={activity}
          onChange={(e) => setActivity(e.target.value)}
          onFocus={() => setExpanded(true)}
          placeholder="What did you do?  (Gym, Reading, Work…)"
          aria-label="Activity name"
          className="h-8 min-w-0 flex-1 bg-transparent text-[15px] font-semibold text-[var(--text)] placeholder:font-normal placeholder:text-[var(--muted)] focus:outline-none"
        />
        {editing && (
          <button onClick={onDone} aria-label="Cancel edit" className="text-[var(--muted)] hover:text-[var(--text)]">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Suggestions */}
      {expanded && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1 px-3 pt-2 pl-[1.375rem]">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => setActivity(s)}
              className="flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: activityColor(s) }} />
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Note body */}
      <div className="px-3 pl-[1.375rem] pt-2">
        <textarea
          ref={areaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setExpanded(true)}
          rows={expanded ? 2 : 1}
          placeholder="Add details… 4 sets of 10 at 40kg, felt strong. Use #tags."
          aria-label="Note"
          className="w-full resize-none bg-transparent text-[13px] leading-6 text-[var(--text-2)] placeholder:text-[var(--muted)]/80 focus:outline-none"
        />
      </div>

      {/* Tracking row */}
      {expanded && (
        <div className="space-y-2.5 px-3 pb-3 pl-[1.375rem] pt-1">
          {/* minutes */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="flex items-center gap-1 text-[11px] font-medium text-[var(--muted)]">
              <Clock size={12} /> Time
            </span>
            {MINUTES.map((m) => (
              <button
                key={m}
                onClick={() => setMinutes(minutes === String(m) ? "" : String(m))}
                className={cn(
                  "min-h-7 rounded-md px-2 text-[11px] font-medium transition-colors",
                  minutes === String(m)
                    ? "bg-[var(--accent)] text-white"
                    : "bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]",
                )}
              >
                {m}m
              </button>
            ))}
            <input
              value={minutes}
              onChange={(e) => setMinutes(e.target.value.replace(/[^\d]/g, ""))}
              inputMode="numeric"
              placeholder="min"
              aria-label="Minutes"
              className="h-7 w-14 rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 text-center text-[11px] tabular-nums text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {/* amount */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="flex items-center gap-1 text-[11px] font-medium text-[var(--muted)]">
              <Hash size={12} /> Count
            </span>
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
              inputMode="decimal"
              placeholder="0"
              aria-label="Amount"
              className="h-7 w-16 rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 text-center text-[11px] tabular-nums text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none"
            />
            {UNITS.map((u) => (
              <button
                key={u}
                onClick={() => setUnit(unit === u ? "" : u)}
                className={cn(
                  "min-h-7 rounded-md px-2 text-[11px] font-medium transition-colors",
                  unit === u
                    ? "bg-[var(--accent)] text-white"
                    : "bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]",
                )}
              >
                {u}
              </button>
            ))}
          </div>

          {/* date + save */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Date"
              className="h-8 w-36 text-[12px]"
            />
            <div className="flex items-center gap-2">
              <span className="hidden text-[11px] text-[var(--muted)] sm:inline">⌘↵ to save</span>
              {!editing && (
                <Button variant="ghost" size="sm" onClick={reset}>
                  Clear
                </Button>
              )}
              <Button size="sm" onClick={() => void save()}>
                {editing ? <Check size={14} /> : <Plus size={14} />}
                {editing ? "Update" : "Save note"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
