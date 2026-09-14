import { Copy, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addNote, deleteNote, restoreNote } from "../db";
import { activityColor, fmtAmount, fmtMinutes, initials, todayKey } from "../lib/util";
import type { Note } from "../types";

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
  const color = activityColor(note.activity);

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
    toast.success(`Repeated · ${note.activity}`);
  };

  return (
    <div className="group relative flex gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-[var(--shadow)] transition-colors hover:border-[var(--border-strong)]">
      {/* activity badge */}
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
        style={{ background: color }}
        aria-hidden="true"
      >
        {initials(note.activity)}
      </span>

      <div className="min-w-0 flex-1">
        {/* title row */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="text-[13px] font-semibold text-[var(--text)]">
            <Highlight text={note.activity} query={query} />
          </h3>
          {note.minutes != null && note.minutes > 0 && (
            <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--text-2)]">
              {fmtMinutes(note.minutes)}
            </span>
          )}
          {note.amount != null && note.amount > 0 && (
            <span
              className="rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums"
              style={{ background: `${color}1f`, color }}
            >
              {fmtAmount(note.amount, note.unit)}
            </span>
          )}
        </div>

        {/* note text */}
        {note.text && (
          <p className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-6 text-[var(--text-2)]">
            <Highlight text={note.text} query={query} />
          </p>
        )}

        {/* tags */}
        {note.tags.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {note.tags.map((t) => (
              <span key={t} className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[11px] text-[var(--muted)]">
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* actions */}
      <div className="flex shrink-0 items-start gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 max-sm:opacity-100">
        <button
          onClick={repeat}
          aria-label="Repeat today"
          title="Repeat today"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
        >
          <Copy size={14} />
        </button>
        <button
          onClick={() => onEdit(note)}
          aria-label="Edit note"
          title="Edit"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
        >
          <Pencil size={14} />
        </button>
        <button
          onClick={() => void remove()}
          aria-label="Delete note"
          title="Delete"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-red-500/10 hover:text-red-600"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
