import { Component, useState, type ReactNode } from "react";
import { ArrowLeftRight, BarChart3, Moon, NotebookPen, Settings as SettingsIcon, Sun } from "lucide-react";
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
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-8 text-center">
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
  const dark = document.documentElement.classList.contains("dark");

  if (!notes) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
        <div className="h-5 w-5 animate-pulse rounded-md bg-[var(--accent)]" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[var(--bg)]">
        {/* top bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
              <NotebookPen size={15} />
            </span>
            <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">DayFlow</span>

            {/* desktop tabs */}
            <nav className="ml-4 hidden items-center gap-0.5 sm:flex" aria-label="Main">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  aria-current={tab === t.id ? "page" : undefined}
                  className={cn(
                    "min-h-9 rounded-md px-2.5 text-[13px] font-medium transition-colors",
                    tab === t.id
                      ? "bg-[var(--surface-2)] text-[var(--text)]"
                      : "text-[var(--muted)] hover:text-[var(--text)]",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </nav>

            <div className="flex-1" />

            <button
              onClick={() => update({ theme: dark ? "light" : "dark" })}
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              className="flex h-9 w-9 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>

        {/* page */}
        <main className="mx-auto max-w-3xl px-4 pb-24 pt-5 sm:pb-10">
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
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
                  tab === t.id ? "text-[var(--accent)]" : "text-[var(--muted)]",
                )}
              >
                <Icon size={19} strokeWidth={1.6} />
                {t.label}
              </button>
            );
          })}
        </nav>

        <Toaster
          position="bottom-center"
          theme={dark ? "dark" : "light"}
          toastOptions={{ style: { fontSize: "13px" } }}
        />
      </div>
    </ErrorBoundary>
  );
}

export { toast };
