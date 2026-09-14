import Dexie, { type Table } from "dexie";
import { useLiveQuery } from "dexie-react-hooks";
import type { Note } from "./types";
import { nowIso, uid } from "./lib/util";

class NotesDB extends Dexie {
  notes!: Table<Note, string>;
  constructor() {
    super("dayflow-notes");
    this.version(1).stores({ notes: "id, date, activity, createdAt, *tags" });
  }
}

export const db = new NotesDB();

/* ---------------------------------------------------------------- hooks */

/** All notes, newest day first. */
export function useNotes(): Note[] | undefined {
  return useLiveQuery(async () => {
    const all = await db.notes.toArray();
    return all.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, []);
}

/* ---------------------------------------------------------------- writes */

export type NoteDraft = Omit<Note, "id" | "createdAt" | "updatedAt">;

export async function addNote(draft: NoteDraft): Promise<Note> {
  const ts = nowIso();
  const note: Note = { ...draft, id: uid(), createdAt: ts, updatedAt: ts };
  await db.notes.add(note);
  return note;
}

export async function updateNote(note: Note): Promise<void> {
  await db.notes.put({ ...note, updatedAt: nowIso() });
}

export async function deleteNote(id: string): Promise<Note | undefined> {
  const existing = await db.notes.get(id);
  if (existing) await db.notes.delete(id);
  return existing;
}

export async function restoreNote(note: Note): Promise<void> {
  await db.notes.put(note);
}

export async function clearAllNotes(): Promise<void> {
  await db.notes.clear();
}

export async function importNotes(notes: Note[], mode: "merge" | "replace"): Promise<number> {
  if (mode === "replace") await db.notes.clear();
  const existing = new Set(await db.notes.toCollection().primaryKeys());
  const fresh = notes.filter((n) => !existing.has(n.id));
  await db.notes.bulkAdd(fresh);
  return fresh.length;
}
