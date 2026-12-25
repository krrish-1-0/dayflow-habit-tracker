import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addNote, deleteNote, restoreNote } from "../db";
import { isInverted } from "../lib/activities";
import { fmtAmount, fmtMinutes, todayKey } from "../lib/util";
import type { Note } from "../types";
import { cn } from "../utils/cn";

const TRUNCATE_LEN = 220;

function Highlight({ text, query }: { text: string; query?: string }) {
  const q = query?.trim();
  if (!q) return <>{text}</>;
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === q.toLowerCase() ? <mark key={i}>{p}</mark> : <span key={i}>{p}</span>,
      )}
    </>
  );
}

export default function NoteCard({ note, query, onEdit }: { note: Note; query?: string; onEdit: (n: Note) => void }) {
  const [expandedText, setExpandedText] = useState(false);
  const drift = isInverted(note.activity);
  const isToday = note.date === todayKey();
  const isLong = note.text.length > TRUNCATE_LEN;
  const shownText = isLong && !expandedText ? `${note.text.slice(0, TRUNCATE_LEN).trimEnd()}…` : note.text;

  const remove = async () => {
    const removed = await deleteNote(note.id);
    if (!removed) return;
    toast.success("Note deleted", {
      action: { label: "Undo", onClick: () => void restoreNote(removed) },
    });
  };

  const repeat = async () => {
    await addNote({
      date: todayKey(),
      activity: note.activity,
      minutes: note.minutes,
      amount: note.amount,
      unit: note.unit,
      text: note.text,
      tags: note.tags,
    });
    toast.success(`Logged again · ${note.activity}`);
  };

  return (
    <article className="group relative flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 shadow-[var(--shadow)] transition-colors hover:border-[var(--border-strong)]">
      {/* calm check-in marker */}
      <span
        className={cn(
          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors",
          drift
            ? "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
            : isToday
              ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
              : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--accent)]/80",
        )}
        aria-hidden="true"
      >
        {drift ? <span className="h-1.5 w-1.5 rounded-full bg-[var(--muted)]" /> : <Check size={12.5} strokeWidth={2.5} />}
      </span>

      <div className="min-w-0 flex-1">
        {/* title + compact metrics row */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="text-[13.5px] font-medium text-[var(--text)]">
            <Highlight text={note.activity} query={query} />
          </h3>
          {note.minutes != null && note.minutes > 0 && (
            <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-2)]">
              {fmtMinutes(note.minutes)}
            </span>
          )}
          {note.amount != null && note.amount > 0 && (
            <span
              className={cn(
                "tnum rounded-md px-1.5 py-0.5 text-[11px] font-medium",
                drift
                  ? "bg-[var(--surface-2)] text-[var(--muted)]"
                  : "bg-[var(--accent-soft)] text-[var(--accent-text)]",
              )}
            >
              {fmtAmount(note.amount, note.unit)}
            </span>
          )}
          {drift && (
            <span className="rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--muted)]">
              drift
            </span>
          )}
        </div>

        {/* note body */}
        {note.text && (
          <div className="mt-1">
            <p className="whitespace-pre-wrap break-words text-[13px] leading-[1.55] text-[var(--text-2)]">
              <Highlight text={shownText} query={query} />
            </p>
            {isLong && (
              <button
                type="button"
                onClick={() => setExpandedText((v) => !v)}
                className="mt-1 inline-flex items-center gap-0.5 text-[11.5px] font-medium text-[var(--muted)] hover:text-[var(--text)]"
              >
                {expandedText ? (
                  <>
                    Show less <ChevronUp size={12} />
                  </>
                ) : (
                  <>
                    Read more <ChevronDown size={12} />
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {/* tags */}
        {note.tags.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {note.tags.map((t) => (
              <span
                key={t}
                className="rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[11px] text-[var(--muted)]"
              >
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* actions — quiet progressive disclosure */}
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 max-sm:opacity-100">
        <button
          type="button"
          onClick={() => void repeat()}
          aria-label="Repeat today"
          title="Repeat today"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
        >
          <Copy size={13.5} />
        </button>
        <button
          type="button"
          onClick={() => onEdit(note)}
          aria-label="Edit note"
          title="Edit"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
        >
          <Pencil size={13.5} />
        </button>
        <button
          type="button"
          onClick={() => void remove()}
          aria-label="Delete note"
          title="Delete"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
        >
          <Trash2 size={13.5} />
        </button>
      </div>
    </article>
  );
}
