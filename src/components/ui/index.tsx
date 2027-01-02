import { cn } from "../../utils/cn";
import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, useEffect, useRef } from "react";

/* ---------------------------------------------------------------- Button */

type Variant = "primary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]",
  outline: "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)]",
  ghost: "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]",
  danger: "border border-[var(--border)] bg-[var(--danger-soft)] text-[var(--danger)] hover:border-red-500/30",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 min-h-8 gap-1.5 px-2.5 text-[12px]",
  md: "h-9 min-h-9 gap-1.5 px-3.5 text-[13px]",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-lg font-medium",
        "transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface)]",
        "disabled:pointer-events-none disabled:opacity-45",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}

/* ---------------------------------------------------------------- Input */

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-9 min-h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text)]",
        "placeholder:text-[var(--muted)]/75 transition-colors hover:border-[var(--border-strong)]",
        "focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/15",
        className,
      )}
      {...props}
    />
  );
}

/* ---------------------------------------------------------------- Stat */

export function Stat({
  label,
  value,
  sub,
  icon,
  accent,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 shadow-[var(--shadow)]">
      <div className="flex items-center justify-between gap-2">
        <span className="stat-label truncate">{label}</span>
        {icon && (
          <span className={cn("shrink-0", accent ? "text-[var(--accent)]" : "text-[var(--muted)]")}>
            {icon}
          </span>
        )}
      </div>
      <p className={cn("stat-value tnum mt-1 truncate", accent && "text-[var(--accent-text)]")}>{value}</p>
      {sub && <p className="tnum mt-0.5 truncate text-[11px] text-[var(--muted)]">{sub}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- Segmented */

export function Segmented({
  options,
  value,
  onChange,
}: {
  options: { id: string; label: ReactNode }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          aria-pressed={value === o.id}
          className={cn(
            "min-h-7 rounded-md px-2.5 text-[12px] font-medium transition-colors",
            value === o.id
              ? "bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow)]"
              : "text-[var(--muted)] hover:text-[var(--text)]",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- EmptyState */

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/50 px-6 py-12 text-center">
      <h2 className="text-[13.5px] font-semibold text-[var(--text)]">{title}</h2>
      {hint && <p className="mt-1 max-w-xs text-[12.5px] leading-5 text-[var(--muted)]">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- Modal + Confirm */

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="anim-fade absolute inset-0 bg-black/50 backdrop-blur-[1px]" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        className="anim-slide-up relative z-10 w-full rounded-t-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[var(--shadow-lg)] sm:max-w-sm sm:rounded-xl"
      >
        <h2 className="mb-2 text-[15px] font-semibold text-[var(--text)]">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <p className="mb-5 text-[13px] leading-6 text-[var(--text-2)]">{message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant={danger ? "danger" : "primary"} size="sm" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
