import { useMemo, useRef, useState } from "react";
import { Download, ShieldCheck, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button, ConfirmDialog, Segmented } from "../components/ui";
import { clearAllNotes, importNotes } from "../db";
import { download, fmtMinutes, notesToCsv, nowIso, sumMinutes } from "../lib/util";
import type { Note, Prefs } from "../types";

export default function SettingsPage({
  notes,
  prefs,
  updatePrefs,
}: {
  notes: Note[];
  prefs: Prefs;
  updatePrefs: (p: Partial<Prefs>) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [pending, setPending] = useState<{ notes: Note[]; file: string } | null>(null);

  const distinctHabits = useMemo(() => new Set(notes.map((n) => n.activity)).size, [notes]);
  const totalTime = useMemo(() => sumMinutes(notes), [notes]);

  const exportJson = () => {
    download(
      `dayflow-notes-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify({ app: "DayFlow Notes", version: 1, exportedAt: nowIso(), notes }, null, 2),
      "application/json",
    );
    updatePrefs({ lastBackupAt: nowIso() });
    toast.success("Backup downloaded");
  };

  const exportCsv = () => {
    download(`dayflow-notes-${new Date().toISOString().slice(0, 10)}.csv`, notesToCsv(notes), "text/csv");
    updatePrefs({ lastBackupAt: nowIso() });
    toast.success("CSV downloaded");
  };

  const readFile = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as { notes?: Note[] };
      const list = Array.isArray(parsed.notes) ? parsed.notes : null;
      if (!list || list.some((n) => !n.id || !n.date || !n.activity)) {
        toast.error("That file doesn't look like a DayFlow backup");
        return;
      }
      setPending({ notes: list, file: file.name });
    } catch {
      toast.error("Could not read that file");
    }
  };

  const runImport = async (mode: "merge" | "replace") => {
    if (!pending) return;
    const added = await importNotes(pending.notes, mode);
    toast.success(
      mode === "merge" ? `${added} new notes added` : `Replaced with ${pending.notes.length} notes`,
    );
    setPending(null);
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="page-title">Settings</h1>
        <p className="page-sub tnum mt-0.5">
          {notes.length} {notes.length === 1 ? "entry" : "entries"} · {distinctHabits} habits · {fmtMinutes(totalTime)} stored locally
        </p>
      </header>

      {/* Appearance */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
        <p className="section-title mb-3">Appearance</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium text-[var(--text)]">Theme</p>
            <p className="text-[12px] text-[var(--muted)]">Choose light, dark, or match your system.</p>
          </div>
          <Segmented
            value={prefs.theme}
            onChange={(v) => updatePrefs({ theme: v as Prefs["theme"] })}
            options={[
              { id: "light", label: "Light" },
              { id: "dark", label: "Dark" },
              { id: "system", label: "System" },
            ]}
          />
        </div>
      </section>

      {/* Backup */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
        <p className="section-title mb-1.5">Backup & export</p>
        <p className="mb-3.5 text-[12.5px] leading-5 text-[var(--muted)]">
          Your notes live only in this browser. Clearing site data removes them — export a backup occasionally.
          {prefs.lastBackupAt && (
            <> Last backup {new Date(prefs.lastBackupAt).toLocaleDateString()}.</>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={exportJson} disabled={notes.length === 0}>
            <Download size={13.5} /> Export JSON
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={notes.length === 0}>
            <Download size={13.5} /> Export CSV
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void readFile(f);
              e.target.value = "";
            }}
          />
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload size={13.5} /> Import JSON
          </Button>
        </div>

        {pending && (
          <div className="mt-3.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] p-3">
            <p className="tnum text-[13px] font-medium text-[var(--text)]">
              {pending.notes.length} entries found in {pending.file}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void runImport("merge")}>
                Merge with mine
              </Button>
              <Button size="sm" variant="danger" onClick={() => void runImport("replace")}>
                Replace everything
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setPending(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Privacy */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
        <p className="section-title mb-2">
          <ShieldCheck size={13} className="text-[var(--accent)]" /> Privacy
        </p>
        <p className="text-[13px] leading-6 text-[var(--text-2)]">
          Everything you log stays on this device in IndexedDB. No accounts, no servers, no analytics, and full offline support.
        </p>
      </section>

      {/* Danger */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
        <p className="section-title mb-1.5">Danger zone</p>
        <p className="mb-3 text-[12.5px] text-[var(--muted)]">
          Permanently clear every note stored in this browser.
        </p>
        <Button variant="danger" size="sm" onClick={() => setWipeOpen(true)} disabled={notes.length === 0}>
          <Trash2 size={13.5} /> Delete all notes
        </Button>
      </section>

      <ConfirmDialog
        open={wipeOpen}
        title="Delete all notes?"
        message="Every note in this browser will be permanently removed. Export a backup first if you might want them back."
        confirmLabel="Delete everything"
        danger
        onCancel={() => setWipeOpen(false)}
        onConfirm={async () => {
          setWipeOpen(false);
          await clearAllNotes();
          toast.success("All notes deleted");
        }}
      />
    </div>
  );
}
