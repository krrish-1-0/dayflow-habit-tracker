import { Component, useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowLeftRight, BarChart3, Check, Moon, NotebookPen, Settings as SettingsIcon, Sun } from "lucide-react";
import { Toaster, toast } from "sonner";
import { useNotes } from "./db";
import { usePrefs } from "./hooks";
import NotesPage from "./pages/NotesPage";
import TrackPage from "./pages/TrackPage";
import ComparePage from "./pages/ComparePage";
import SettingsPage from "./pages/SettingsPage";
import { Button } from "./components/ui";
import { cn } from "./utils/cn";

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

  if (!notes) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
        <div className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        {/* quiet top bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
          <div className="mx-auto flex h-13 max-w-[840px] items-center justify-between gap-3 px-4">
            <div className="flex items-center gap-5">
              <button
                onClick={() => setTab("notes")}
                className="flex items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-inset ring-[var(--accent-border)]">
                  <Check size={13} strokeWidth={2.5} />
                </span>
                <span className="text-[14px] font-semibold tracking-[-0.02em] text-[var(--text)]">
                  DayFlow
                </span>
              </button>

              {/* desktop tabs */}
              <nav className="hidden items-center gap-0.5 sm:flex" aria-label="Main">
                {TABS.map((t) => {
                  const Icon = t.icon;
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setTab(t.id)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-colors",
                        active
                          ? "bg-[var(--surface-2)] text-[var(--text)]"
                          : "text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]",
                      )}
                    >
                      <Icon size={13.5} strokeWidth={active ? 2 : 1.7} />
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
                rel="noreferrer"
                className="hidden sm:inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11.5px] font-medium text-[var(--muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                title="Return to Studio Hub"
              >
                <ArrowLeft size={12} />
                Hub
              </a>
              <button
              onClick={() => update({ theme: isDark ? "light" : "dark" })}
              aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
              title={isDark ? "Light mode" : "Dark mode"}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
            >
              {isDark ? <Sun size={14} strokeWidth={1.8} /> : <Moon size={14} strokeWidth={1.8} />}
            </button>
            </div>
          </div>
        </header>

        {/* page */}
        <main key={tab} className="anim-rise mx-auto max-w-[840px] px-4 pb-24 pt-6 sm:pb-14 sm:pt-8">
          {tab === "notes" && <NotesPage notes={notes} />}
          {tab === "compare" && <ComparePage notes={notes} />}
          {tab === "track" && <TrackPage notes={notes} />}
          {tab === "settings" && <SettingsPage notes={notes} prefs={prefs} updatePrefs={update} />}
        </main>

        {/* mobile tabs */}
        <nav
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--border)] bg-[var(--surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
          aria-label="Main mobile"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors",
                  active ? "text-[var(--accent-text)]" : "text-[var(--muted)]",
                )}
              >
                {active && (
                  <span className="absolute inset-x-5 top-0 h-[2px] rounded-b-full bg-[var(--accent)]" />
                )}
                <Icon size={18} strokeWidth={active ? 2 : 1.6} />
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
