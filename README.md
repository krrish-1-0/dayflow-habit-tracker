# DayFlow — notes that track themselves

Write a quick note about what you did. DayFlow turns those notes into streaks, totals and trends.

No timers. No goals to configure. No setup. Just notes.

## How it works

1. **Write a note** — name the thing you did ("Gym", "Reading", "Client work") and add details in plain text.
2. **Optionally add numbers** — tap `30m`, or type a count with a unit (`40 reps`, `25 pages`, `5 km`).
3. **That's it** — the Tracking tab shows your streaks, totals, per-activity progress and whether you're doing more or less than the period before.

Type `#tags` anywhere in a note and they're picked up automatically.

## Four tabs

| Tab | What's there |
| --- | --- |
| **Notes** | The composer (with your 19 named activities as one-tap suggestions), notes grouped by day, search, and a filter chip per activity |
| **Compare** | Today vs yesterday, this week vs last week, this month vs last month — a headline delta, paired bars per activity, side-by-side task lists (day) or day-by-day charts (week/month). Navigate backwards with the arrows to compare any two adjacent periods |
| **Track** | Streak, totals, notes-per-day chart, and a per-activity breakdown with % change vs the previous period |
| **Settings** | Theme, JSON/CSV export, import, delete all |

The named activities (Gym, Walk, Book Reading, Business Work, …) have fixed colors and are grouped on the Compare page (Fitness, Health, Digital discipline, Business, Learning, Life & rest, Drift). For drift-type activities, an *increase* is shown red and a *decrease* green — more of those is not improvement.

## Setup

```bash
npm install    # install dependencies
npm run dev    # http://localhost:5173
npm run build  # production build → dist/
```

## Where your notes live

- Notes are stored in **IndexedDB** (database `dayflow-notes`) in this browser only.
- Theme preference is stored in **localStorage** (`dayflow-notes-prefs`).

> ⚠️ Clearing your browser data deletes your notes. Export a JSON backup from **Settings → Backup** now and then. Importing lets you either add the notes to what's already there, or replace everything.

## Privacy

No account, no server, no tracking, no ads. Works offline and can be installed as an app.

## Tech

React · TypeScript · Vite · Tailwind CSS · Dexie (IndexedDB) · Recharts · Lucide · sonner
