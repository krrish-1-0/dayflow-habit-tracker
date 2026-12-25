import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Clock, CornerDownLeft, Hash, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button, Input } from "./ui";
import { addNote, updateNote, type NoteDraft } from "../db";
import { isInverted, PRESET_ACTIVITIES } from "../lib/activities";
import { todayKey } from "../lib/util";
import type { Note } from "../types";
import { cn } from "../utils/cn";

const UNITS = ["reps", "pages", "km", "sets", "steps", "items"];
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

  /** Named preset activities first, then custom ones you've used before. */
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
      toast.error("Give it a name — e.g. Gym, Reading, No-Phone Work");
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
      toast.success(`Logged · ${name}`);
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

  const hasName = activity.trim().length > 0;
  const drift = hasName && isInverted(activity.trim());

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-[var(--surface)] shadow-[var(--shadow)] transition-colors",
        expanded ? "border-[var(--border-strong)]" : "border-[var(--border)] hover:border-[var(--border-strong)]",
      )}
      onKeyDown={onKeyDown}
    >
      {/* primary quick-capture bar */}
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <span
          className={cn(
            "flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-colors",
            hasName
              ? drift
                ? "bg-[var(--surface-2)] text-[var(--muted)]"
                : "bg-[var(--accent-soft)] text-[var(--accent)]"
              : "bg-[var(--surface-2)] text-[var(--muted)]",
          )}
          aria-hidden="true"
        >
          {hasName ? <Check size={12} strokeWidth={2.4} /> : <Plus size={12} strokeWidth={2.2} />}
        </span>

        <input
          value={activity}
          onChange={(e) => setActivity(e.target.value)}
          onFocus={() => setExpanded(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !expanded && hasName) {
              e.preventDefault();
              void save();
            }
          }}
          placeholder="Log a habit or note… (Gym, Book Reading, Deep work)"
          aria-label="Activity name"
          className="h-7 min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[var(--text)] placeholder:font-normal placeholder:text-[var(--muted)]/80 focus:outline-none"
        />

        {!expanded && (
          <button
            type="button"
            onClick={() => (hasName ? void save() : setExpanded(true))}
            className={cn(
              "inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2.5 text-[12px] font-medium transition-colors",
              hasName
                ? "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]",
            )}
          >
            {hasName ? (
              <>
                <CornerDownLeft size={12} /> Log
              </>
            ) : (
              <>
                Details <ChevronDown size={12} />
              </>
            )}
          </button>
        )}

        {editing && (
          <button
            type="button"
            onClick={onDone}
            aria-label="Cancel edit"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* progressive disclosure */}
      {expanded && (
        <div className="border-t border-[var(--border)] px-3 pb-3 pt-2.5">
          {/* quick suggestions */}
          {suggestions.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-1">
              {suggestions.map((s) => {
                const sDrift = isInverted(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setActivity(s)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                  >
                    <span
                      className={cn("h-1.5 w-1.5 rounded-full", sDrift ? "bg-[var(--muted)]/55" : "bg-[var(--accent)]/70")}
                    />
                    {s}
                  </button>
                );
              })}
            </div>
          )}

          {/* note body */}
          <textarea
            ref={areaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            placeholder="Optional details… 4 sets of 10 at 40kg, felt steady. Use #tags."
            aria-label="Note"
            className="w-full resize-none bg-transparent text-[13px] leading-6 text-[var(--text-2)] placeholder:text-[var(--muted)]/70 focus:outline-none"
          />

          {/* tracking controls */}
          <div className="mt-2 space-y-2 border-t border-[var(--border)] pt-2.5">
            {/* minutes */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="flex w-13 items-center gap-1 text-[11px] font-medium text-[var(--muted)]">
                <Clock size={12} /> Time
              </span>
              {MINUTES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMinutes(minutes === String(m) ? "" : String(m))}
                  className={cn(
                    "tnum h-7 rounded-md px-2 text-[11.5px] font-medium transition-colors",
                    minutes === String(m)
                      ? "bg-[var(--accent-soft)] text-[var(--accent-text)] ring-1 ring-inset ring-[var(--accent-border)]"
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
                className="tnum h-7 w-14 rounded-md border border-[var(--border)] bg-[var(--bg)] px-1.5 text-center text-[11.5px] text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            {/* amount */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="flex w-13 items-center gap-1 text-[11px] font-medium text-[var(--muted)]">
                <Hash size={12} /> Count
              </span>
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                inputMode="decimal"
                placeholder="0"
                aria-label="Amount"
                className="tnum h-7 w-16 rounded-md border border-[var(--border)] bg-[var(--bg)] px-1.5 text-center text-[11.5px] text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none"
              />
              {UNITS.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(unit === u ? "" : u)}
                  className={cn(
                    "h-7 rounded-md px-2 text-[11.5px] font-medium transition-colors",
                    unit === u
                      ? "bg-[var(--accent-soft)] text-[var(--accent-text)] ring-1 ring-inset ring-[var(--accent-border)]"
                      : "bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]",
                  )}
                >
                  {u}
                </button>
              ))}
            </div>

            {/* date + actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-label="Date"
                className="tnum h-8 min-h-8 w-36 bg-[var(--bg)] text-[12px]"
              />
              <div className="flex items-center gap-1.5">
                <span className="mr-1 hidden text-[11px] text-[var(--muted)] sm:inline">⌘↵ to save</span>
                {!editing && (
                  <Button variant="ghost" size="sm" onClick={reset}>
                    Collapse
                  </Button>
                )}
                <Button size="sm" onClick={() => void save()}>
                  {editing ? <Check size={13} strokeWidth={2.2} /> : <Plus size={13} strokeWidth={2.2} />}
                  {editing ? "Update" : "Log note"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
