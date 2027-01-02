# Research — DayFlow Habit Tracker (`dayflow-habit-tracker`)

Date: January 2, 2027

## Category Benchmarks
1. **Streaks** ([streaks.app](https://streaks.app/)) — High-clarity daily completion status, immediate streak feedback, tactile completion without cluttered chrome, and strict visual restraint.
2. **Habitify** ([habitify.me](https://habitify.me/)) — Time-of-day grouping (Morning / Afternoon / Evening), calm quantitative trend charts, and frictionless daily logging.
3. **Sunsama / Open Sunsama** ([opensunsama.com/blog/best-habit-tracker-task-management](https://opensunsama.com/blog/best-habit-tracker-task-management)) — Calm, intentional daily reflection pairing quick notes with habit momentum rather than punitive gamification.

## 2026–2027 Technical & Accessibility Standards
- **Core Web Vitals** ([web.dev/articles/defining-core-web-vitals-thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds)): LCP `<= 2.5s`, INP `<= 200ms`, CLS `<= 0.1`.
- **WCAG 2.2 AA** ([w3.org/TR/WCAG22](https://www.w3.org/TR/WCAG22/)): `2.4.11 Focus Not Obscured (Minimum)`, `2.5.7 Dragging Movements` (single-pointer/keyboard parity), `2.5.8 Target Size (Minimum >= 24x24px; 40–44px mobile touch comfort)`, `2.4.13 Focus Appearance` (`>= 2px` high-contrast ring).
- **Performance & Security Craft**: Keep `recharts` off the initial critical path via `React.lazy()` + Vite chunk splitting (avoiding `vite-plugin-singlefile` monolithic HTML), serve non-blocking fonts, keep IndexedDB (`Dexie`) local-first without sync `localStorage` blocking, and enforce strict CSP + HSTS + Permissions-Policy headers in `vercel.json`.
