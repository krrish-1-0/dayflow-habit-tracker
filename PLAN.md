# Redesign Plan — DayFlow Habit Tracker (`dayflow-habit-tracker`)

## 1. Visual Identity (`design-system/dayflow-habit-tracker/MASTER.md`)
- **Palette — Sunlit Morning Linen & Streak Amber / Habit Emerald**:
  - **Light mode (default):** Warm sunlit linen canvas (`#FDFBF5`), crisp elevated white cards (`#FFFFFF`), soft warm sand secondary surface (`#F5F0E4`), deep slate ink (`#0F172A`), muted slate (`#475569`), **Habit Emerald** primary CTA (`#047857` / `#065F46`, `> 5.4:1` contrast with `#FFFFFF`), and **Streak Amber** milestone accent (`#B45309` / `#D97706`).
  - **Dark mode:** Warm twilight obsidian (`#0D1117`), elevated slate-charcoal cards (`#151B24`), soft amber highlight (`#F59E0B`), luminous emerald completion (`#10B981`), crisp `#F8FAFC` ink.
- **Typography:** `Inter` + `JetBrains Mono` (`tabular-nums` strictly across all streaks, counts, charts, and timestamps), loaded non-blocking (`display=optional` + `media="print" onload="this.media='all'"`).

## 2. Architecture & Performance Upgrades (Zero Feature Loss)
- **Preserve 100% of storage & data:** IndexedDB `dayflow-notes` (Dexie v1) and `localStorage` key `dayflow-notes-prefs` remain completely untouched.
- **Eliminate monolithic single-file bundle:** Remove `viteSingleFile()` from `vite.config.ts` and configure clean `manualChunks` (`react`, `dexie`, `recharts`).
- **Route-level code splitting:** Lazy-load `TrackPage`, `ComparePage`, and `SettingsPage` with `React.lazy()` + `<Suspense>` so `recharts` never loads on initial paint.

## 3. Accessibility (WCAG 2.2 AA), SEO & Security
- Add skip-to-content link (`#main-content`), `scroll-margin-top: 72px` (`2.4.11`), `>= 40px` interactive targets (`2.5.8`), high-contrast focus rings (`2.4.13`), and clean keyboard shortcuts (`1–4`, `/`, `n`).
- Add canonical URL, `robots.txt`, `sitemap.xml`, OG/Twitter metadata, and `WebApplication` JSON-LD schema.
- Harden `vercel.json` with `Strict-Transport-Security`, `Permissions-Policy`, `Content-Security-Policy`, and immutable `Cache-Control` for `/assets/*`.
