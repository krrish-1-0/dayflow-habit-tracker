import type { Note } from "../types";
import { presetFor } from "./activities";

/* ---------------------------------------------------------------- ids */

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const nowIso = () => new Date().toISOString();

/* ---------------------------------------------------------------- dates */

export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const todayKey = () => toDateKey(new Date());

export function shiftDate(key: string, days: number): string {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

/** Last n day keys, oldest first, ending today. */
export function lastDays(n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(shiftDate(todayKey(), -i));
  return out;
}

/** "Today", "Yesterday", or "Mon, 12 May" */
export function friendlyDate(key: string): string {
  if (key === todayKey()) return "Today";
  if (key === shiftDate(todayKey(), -1)) return "Yesterday";
  const d = new Date(`${key}T12:00:00`);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export function shortDate(key: string): string {
  const d = new Date(`${key}T12:00:00`);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/* ---------------------------------------------------------------- format */

export function fmtMinutes(min: number): string {
  if (!min) return "0m";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function fmtAmount(n: number, unit: string): string {
  const v = Number.isInteger(n) ? n : Math.round(n * 10) / 10;
  return unit ? `${v} ${unit}` : String(v);
}

/* ---------------------------------------------------------------- stats */

export function sumMinutes(notes: Note[]): number {
  return notes.reduce((s, n) => s + (n.minutes ?? 0), 0);
}

/** Consecutive days ending today (or yesterday) that have at least one note. */
export function currentStreak(dates: Set<string>): number {
  let streak = 0;
  let cursor = todayKey();
  if (!dates.has(cursor)) {
    cursor = shiftDate(cursor, -1);
    if (!dates.has(cursor)) return 0;
  }
  while (dates.has(cursor)) {
    streak++;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}

export function longestStreak(dates: Set<string>): number {
  const sorted = [...dates].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    run = prev && shiftDate(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** Stable pleasant colour derived from the activity name. */
const PALETTE = [
  "#5e6ad2", "#0ea5e9", "#10b981", "#f59e0b", "#f97316",
  "#ef4444", "#ec4899", "#8b5cf6", "#14b8a6", "#64748b",
];

export function activityColor(name: string): string {
  const preset = presetFor(name);
  if (preset) return preset.color;
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

/* ---------------------------------------------------------------- files */

export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const esc = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function notesToCsv(notes: Note[]): string {
  const head = ["date", "activity", "minutes", "amount", "unit", "note", "tags"];
  const rows = notes.map((n) => [n.date, n.activity, n.minutes ?? "", n.amount ?? "", n.unit, n.text, n.tags.join(" ")]);
  return [head, ...rows].map((r) => r.map(esc).join(",")).join("\n");
}
