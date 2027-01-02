# Audit — DayFlow Habit Tracker (`dayflow-habit-tracker`)

Date: January 2, 2027

## Baseline Lighthouse (Unmodified `backup-before-redesign`)
- **Performance:** `59`
- **Accessibility:** `98` (`heading-order` violation)
- **Best Practices:** `100`
- **SEO:** `91` (missing `robots.txt`, `sitemap.xml`, canonical URL)
- **FCP:** `2.7s` | **LCP:** `16.3s` | **TBT:** `470ms` | **CLS:** `0` | **Console Errors:** `0`
- **Screenshots:** `_audit/before/mobile-360.png`, `_audit/before/tablet-768.png`, `_audit/before/desktop-1440.png`

## Root Causes Identified
1. **2.93 MB `public/onboarding.png` + 2.65 MB `icon-192.png` + 2.07 MB `icon-512.png`**: Uncompressed multi-megabyte raster images caused a catastrophic **16.3s LCP** on mobile.
2. **Monolithic `vite-plugin-singlefile` bundle (`830.48 kB` inline HTML)**: Bundled `recharts` + all 4 tabs (`NotesPage`, `ComparePage`, `TrackPage`, `SettingsPage`) into a single uncacheable HTML document.
3. **Render-blocking Google Fonts**: Synchronous stylesheet `<link>` in `index.html`.
4. **Accessibility (`98`)**: Non-sequential heading hierarchy (`h1` skipped / out-of-order headings).
5. **Security & SEO**: Missing `Strict-Transport-Security`, `Permissions-Policy`, `Content-Security-Policy`, `robots.txt`, `sitemap.xml`, and `canonical`.

## Inventory Preserved 100%
- IndexedDB `dayflow-notes` (Dexie v1, table `notes: "id, date, activity, createdAt, *tags"`)
- `localStorage` key `dayflow-notes-prefs`
- All 4 tabs (`Notes`, `Compare`, `Track`, `Settings`), composer, search/filter, undo delete, JSON import/export, keyboard shortcuts (`1–4`, `/`, `n`), and dark/light theme toggle.
