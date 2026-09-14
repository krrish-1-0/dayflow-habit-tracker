/** A single thing you did — written as a note, tracked as data. */
export interface Note {
  id: string;
  /** yyyy-MM-dd */
  date: string;
  /** What you did, e.g. "Gym", "Reading", "Deep work" */
  activity: string;
  /** Optional time spent */
  minutes: number | null;
  /** Optional quantity, e.g. 40 reps / 25 pages / 5 km */
  amount: number | null;
  /** Unit for the amount */
  unit: string;
  /** The note itself */
  text: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Prefs {
  theme: "light" | "dark" | "system";
  lastBackupAt: string | null;
}
