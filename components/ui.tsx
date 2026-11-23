"use client";

import { Loader2, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = {
  primary: "bg-brand-action text-white hover:bg-brand-action/90",
  secondary: "bg-brand-soft text-brand hover:bg-brand-soft/70",
  outline: "border bg-surface text-foreground hover:bg-background",
  ghost: "text-foreground hover:bg-background",
  danger: "bg-destructive-action text-white hover:bg-destructive-action/90",
} as const;

const buttonSizes = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-xs gap-2",
  lg: "h-12 px-6 text-xs gap-2",
  icon: "size-9",
} as const;

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  disabled,
  ...props
}: ComponentProps<"button"> & {
  variant?: keyof typeof buttonVariants;
  size?: keyof typeof buttonSizes;
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4",
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 aria-hidden="true" className="motion-safe:animate-spin" />}
      {children}
    </button>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-lg border bg-surface px-3 text-xs outline-none placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/35 disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "min-h-20 w-full rounded-lg border bg-surface px-3 py-2 text-xs outline-none placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/35",
        className,
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-xs font-medium text-subtle-foreground">
        {label}
      </label>
      {children}
      {hint && <p className="text-meta text-muted-foreground">{hint}</p>}
    </div>
  );
}

const badgeTones = {
  neutral: "bg-background text-subtle-foreground",
  brand: "bg-brand-soft text-brand",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-destructive-soft text-destructive",
} as const;

export type BadgeTone = keyof typeof badgeTones;

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-meta font-medium whitespace-nowrap",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 role="status" aria-label="Loading" className={cn("size-5 motion-safe:animate-spin text-muted-foreground", className)} />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      {icon && <div className="mb-1 flex size-12 items-center justify-center rounded-lg bg-brand-soft text-brand [&_svg]:size-5">{icon}</div>}
      <p className="text-xs font-semibold">{title}</p>
      {description && <p className="max-w-64 text-xs leading-relaxed text-muted-foreground">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Centered modal on desktop, bottom sheet on small screens. */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  footerClassName,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  footerClassName?: string;
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  if (!open) return null;
  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-xl bg-surface text-foreground shadow-xl backdrop:bg-dialog-backdrop sm:inset-0 sm:m-auto sm:max-w-lg sm:rounded-xl",
        className,
      )}
    >
      <div className="flex max-h-[92dvh] min-w-0 flex-col">
        <div className="flex items-start justify-between gap-4 border-b px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-section font-semibold wrap-anywhere">{title}</h2>
            {description && <p className="mt-1 text-meta text-muted-foreground wrap-anywhere">{description}</p>}
          </div>
          <button type="button" onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-background" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto px-4 py-4 sm:px-6">{children}</div>
        {footer && (
          <div
            className={cn(
              "flex flex-wrap justify-end gap-2 border-t bg-dialog-footer px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6",
              footerClassName,
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}

export function ScrollableFilters({
  label,
  selection,
  children,
}: {
  label: string;
  selection: string | null;
  children: ReactNode;
}) {
  const row = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (row.current) row.current.scrollLeft = 0;
  }, [selection]);

  return (
    <div
      ref={row}
      role="group"
      aria-label={label}
      className="scrollbar-hide -m-1 flex gap-1.5 overflow-x-auto overflow-y-hidden p-1 [&>button]:max-w-none [&>button]:shrink-0 [&>button]:whitespace-nowrap"
    >
      {children}
    </div>
  );
}

export function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-9 max-w-full rounded-md border px-2.5 py-1 text-xs font-medium wrap-anywhere transition-colors focus-visible:border-brand focus-visible:bg-brand-soft focus-visible:text-brand focus-visible:-outline-offset-2",
        active ? "border-brand bg-brand-soft text-brand" : "bg-surface text-subtle-foreground hover:border-brand/45",
      )}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  label,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; title?: string }[];
  className?: string;
}) {
  return (
    <div className={cn("inline-flex rounded-lg border bg-background p-0.5", className)} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          aria-label={o.title}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex p-1 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface [&_svg]:size-4",
            value === o.value && "bg-surface text-brand shadow-sm",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Logo({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <svg
      width="26"
      height="24"
      viewBox="0 0 26 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M21.1938 4.43363L21.2421 4.6568C21.2685 4.78334 21.2831 7.79953 21.2748 11.3631C21.2669 14.9295 21.2667 17.9839 21.2736 18.1498L21.2857 18.4511L21.548 18.1498C21.9946 17.6352 22.6963 16.5353 23.0425 15.8083C23.7181 14.3879 24.1959 12.4665 24.2008 11.1509C24.2018 10.7934 24.2233 10.3422 24.2492 10.1496L24.2976 9.79962H26L25.9988 10.8387C25.9953 13.6193 25.1504 16.2778 23.5443 18.5645C22.8993 19.4821 21.4448 20.9523 20.5312 21.6097C18.9727 22.7317 16.8756 23.5901 14.9523 23.8939C13.8104 24.0742 11.3791 24.0163 10.342 23.7841C7.7704 23.2088 5.78205 22.1591 3.99533 20.4316C1.63658 18.1513 0.183256 14.9945 0.0246023 11.8119C-0.0189692 10.9418 -0.0150482 10.9094 0.122541 10.9692C0.202049 11.0032 0.591145 11.0475 0.988266 11.0667L1.71011 11.1009L1.76089 11.7533C1.91856 13.7698 2.70397 15.9127 3.85266 17.4571L4.31091 18.0742L4.3496 11.6863L8.43157 11.7265L8.47026 21.3475L9.10989 21.5804C9.91206 21.8733 10.406 22.0006 10.4762 21.9317C10.5056 21.902 10.533 18.8967 10.5378 15.2534C10.5427 11.6099 10.5518 8.5186 10.5572 8.38251L10.5669 8.13738H14.8375V15.1266C14.8375 20.6646 14.8568 22.1144 14.9306 22.1158C15.0682 22.1143 15.9925 21.8637 16.6173 21.6597L17.1602 21.4829V4.43363H21.1938Z"
        fill="white"
      />
      <path
        d="M15.0249 0.0127768L15.0454 0.278638C15.0626 0.51333 14.1414 5.00566 14.0576 5.09462C14.014 5.13907 13.6094 4.91988 12.9464 4.49217L12.3672 4.11898L11.6115 4.67998C9.9467 5.91612 7.90547 7.01887 6.04236 7.69103C4.61782 8.20469 1.36331 9.03554 1.10918 8.9496C1.06662 8.93576 1.2641 8.8257 1.54809 8.70569C2.55583 8.27945 4.04438 7.54426 4.99527 7.00199C7.53909 5.5502 10.2746 3.40432 10.741 2.49577C10.857 2.26872 10.8544 2.25011 10.6443 1.93112C10.5248 1.74939 10.2894 1.46582 10.1219 1.30184C9.91772 1.10082 9.81722 0.937382 9.81722 0.803042C9.81722 0.605076 9.82696 0.601385 10.8474 0.431081C11.4139 0.336252 12.3841 0.198334 13.002 0.123755C13.6204 0.04921 14.3284 -0.00633108 14.5751 0.000581399L15.0249 0.0127768Z"
        fill="white"
      />
    </svg>
  );
}
