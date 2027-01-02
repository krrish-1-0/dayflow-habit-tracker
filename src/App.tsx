import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowLeftRight, BarChart3, Check, Flame, Moon, NotebookPen, Settings as SettingsIcon, Sun } from "lucide-react";
import { Toaster, toast } from "sonner";
import { useNotes } from "./db";
import { usePrefs } from "./hooks";
import NotesPage from "./pages/NotesPage";
import { Button } from "./components/ui";
import { cn } from "./utils/cn";

const TrackPage = lazy(() => import("./pages/TrackPage"));
const ComparePage = lazy(() => import("./pages/ComparePage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

type Tab = "notes" | "compare" | "track" | "settings";

const TABS: { id: Tab; label: string; icon: typeof NotebookPen }[] = [
  { id: "notes", label: "Notes", icon: NotebookPen },
  { id: "compare", label: "Compare", icon: ArrowLeftRight },
  { id: "track", label: "Track", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

/* ---------------------------------------------------------------- errors */

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--bg)] p-8 text-center">
          <h1 className="page-title">Something went wrong</h1>
          <p className="max-w-sm text-[13px] text-[var(--muted)]">
            Your notes are safe in this browser. Reloading usually fixes it.
          </p>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </div>
      );
    }
    return this.props.children;
  }
}

function PageFallback() {
  return (
    <div className="space-y-4 py-6" role="status" aria-label="Loading view">
      <div className="h-7 w-40 animate-pulse rounded-lg bg-[var(--surface-2)]" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="h-20 animate-pulse rounded-xl bg-[var(--surface-2)]" />
        <div className="h-20 animate-pulse rounded-xl bg-[var(--surface-2)]" />
        <div className="h-20 animate-pulse rounded-xl bg-[var(--surface-2)]" />
        <div className="h-20 animate-pulse rounded-xl bg-[var(--surface-2)]" />
      </div>
      <div className="h-56 animate-pulse rounded-xl bg-[var(--surface-2)]" />
    </div>
  );
}

/* ---------------------------------------------------------------- app */

export default function App() {
  const notes = useNotes();
  const { prefs, update } = usePrefs();
  const [tab, setTab] = useState<Tab>("notes");
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));

  useEffect(() => {
    const sync = () => {
      const dark =
        prefs.theme === "dark" ||
        (prefs.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      setIsDark(dark);
    };
    sync();
    if (prefs.theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [prefs.theme]);

  // Power-user keyboard navigation: 1-4 tabs, / focus search, n focus composer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        setTab(TABS[Number(e.key) - 1].id);
      } else if (e.key === "/") {
        e.preventDefault();
        setTab("notes");
        requestAnimationFrame(() => {
          const search = document.querySelector<HTMLInputElement>('input[type="search"], input[placeholder*="Search" i]');
          search?.focus();
        });
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        setTab("notes");
        requestAnimationFrame(() => {
          const composer = document.querySelector<HTMLTextAreaElement>("textarea");
          composer?.focus();
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const safeNotes = notes ?? [];

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--accent-fg)]"
        >
          Skip to daily log
        </a>

        {/* Sunlit Linen / Twilight Slate Topbar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--chrome)]/92 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[860px] items-center justify-between gap-3 px-4">
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setTab("notes")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs">
                  <Check size={14} strokeWidth={2.7} aria-hidden="true" />
                </span>
                <span className="flex flex-col leading-none">
                  <span className="text-[14.5px] font-bold tracking-[-0.025em] text-[var(--text)]">
                    DayFlow
                  </span>
                  <span className="mt-0.5 hidden items-center gap-1 text-[10px] font-medium text-[var(--streak)] sm:inline-flex">
                    <Flame size={10} aria-hidden="true" />
                    Habit Studio
                  </span>
                </span>
              </button>

              {/* desktop tabs */}
              <nav className="hidden items-center gap-1 sm:flex" aria-label="Main">
                {TABS.map((t) => {
                  const Icon = t.icon;
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors",
                        active
                          ? "bg-[var(--accent-soft)] text-[var(--accent-text)] ring-1 ring-inset ring-[var(--accent-border)] font-semibold"
                          : "text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]",
                      )}
                    >
                      <Icon size={14} strokeWidth={active ? 2.2 : 1.75} aria-hidden="true" />
                      {t.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="https://my-website-profiles.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden h-9 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] font-medium text-[var(--muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)] sm:inline-flex"
                title="Return to Studio Hub"
              >
                <ArrowLeft size={12} aria-hidden="true" />
                Hub
              </a>
              <button
                type="button"
                onClick={() => update({ theme: isDark ? "light" : "dark" })}
                aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
                title={isDark ? "Light mode" : "Dark mode"}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              >
                {isDark ? <Sun size={15} strokeWidth={1.9} aria-hidden="true" /> : <Moon size={15} strokeWidth={1.9} aria-hidden="true" />}
              </button>
            </div>
          </div>
        </header>

        {/* page */}
        <main id="main-content" key={tab} className="anim-rise mx-auto max-w-[860px] px-4 pb-24 pt-6 sm:pb-14 sm:pt-8">
          {tab === "notes" && <NotesPage notes={safeNotes} />}
          {tab !== "notes" && (
            <Suspense fallback={<PageFallback />}>
              {tab === "compare" && <ComparePage notes={safeNotes} />}
              {tab === "track" && <TrackPage notes={safeNotes} />}
              {tab === "settings" && <SettingsPage notes={safeNotes} prefs={prefs} updatePrefs={update} />}
            </Suspense>
          )}
        </main>

        {/* mobile tabs */}
        <nav
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--border)] bg-[var(--chrome)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
          aria-label="Main mobile"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-[var(--accent-text)] font-semibold" : "text-[var(--muted)]",
                )}
              >
                {active && (
                  <span className="absolute inset-x-5 top-0 h-[2.5px] rounded-b-full bg-[var(--accent)]" />
                )}
                <Icon size={18} strokeWidth={active ? 2.1 : 1.7} aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </nav>

        <Toaster
          position="bottom-center"
          theme={isDark ? "dark" : "light"}
          toastOptions={{
            style: {
              fontSize: "13px",
              background: "var(--surface)",
              color: "var(--text)",
              border: "1px solid var(--border-strong)",
            },
          }}
        />
      </div>
    </ErrorBoundary>
  );
}

export { toast };
