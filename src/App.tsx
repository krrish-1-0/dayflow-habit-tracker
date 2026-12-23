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
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-xl">
          <div className="mx-auto flex h-14 max-w-4xl items-center gap-2 px-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#5e6ad2] to-[#7c87eb] text-white shadow-sm">
              <NotebookPen size={15} />
            </span>
            <span className="text-[14px] font-semibold tracking-tight text-[var(--text)]">DayFlow</span>

            {/* desktop tabs */}
            <nav className="ml-4 hidden items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-0.5 sm:flex" aria-label="Main">
              {TABS.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    aria-current={tab === t.id ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-all",
                      tab === t.id
                        ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                        : "text-[var(--muted)] hover:text-[var(--text)]",
                    )}
                  >
                    <Icon size={14} strokeWidth={1.8} />
                    {t.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex-1" />

            <button
              onClick={() => update({ theme: dark ? "light" : "dark" })}
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 text-[var(--muted)] transition-colors hover:text-[var(--text)]"
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>

        {/* page */}
        <main key={tab} className="anim-rise mx-auto max-w-4xl px-4 pb-24 pt-6 sm:pb-12">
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
