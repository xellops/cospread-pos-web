"use client";

import { useLiveQuery } from "dexie-react-hooks";
import {
  ChevronDown,
  CloudOff,
  FileText,
  LogOut,
  MapPin,
  ReceiptText,
  RefreshCw,
  ShoppingCart,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { reauthenticate, signOut } from "@/lib/auth";
import { updateSession } from "@/lib/session";
import { syncNow, useSyncStatus } from "@/lib/sync";
import { cn } from "@/lib/utils";
import { usePos } from "./pos-context";
import { InvoiceCreationFeedback } from "./records/invoice-creation-feedback";
import { ThemePicker } from "./theme";
import { Button, Logo, Modal } from "./ui";

const NAV = [
  { href: "/pos", label: "Sell", icon: ShoppingCart },
  { href: "/orders", label: "Orders", icon: ReceiptText },
  { href: "/invoices", label: "Invoices", icon: FileText },
] as const;

function relativeTime(ts: number) {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

function SyncIndicator() {
  const { db } = usePos();
  const status = useSyncStatus();
  const pending = useLiveQuery(() => db.outbox.where("status").equals("queued").count(), [db], 0);
  const failed = useLiveQuery(() => db.outbox.where("status").equals("failed").count(), [db], 0);

  let icon = <CheckCircle2 className="text-success" />;
  let label = status.lastSyncedAt ? `Synced ${relativeTime(status.lastSyncedAt)}` : "Not synced yet";
  let tone = "text-subtle-foreground";

  if (!status.online) {
    icon = <CloudOff className="text-warning" />;
    label = pending ? `Offline · ${pending} waiting` : "Offline";
    tone = "text-warning";
  } else if (status.syncing) {
    icon = <RefreshCw className="motion-safe:animate-spin text-brand" />;
    label = pending ? `Syncing ${pending}…` : "Syncing…";
  } else if (failed) {
    icon = <AlertTriangle className="text-destructive" />;
    label = `${failed} failed to sync`;
    tone = "text-destructive";
  } else if (pending) {
    icon = <RefreshCw className="text-brand" />;
    label = `${pending} waiting to sync`;
  }

  return (
    <button
      onClick={() => void syncNow()}
      aria-label={`${label}. Sync now`}
      title={status.lastError ?? "Sync now"}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-2 rounded-md border bg-surface px-3 text-xs font-semibold transition-colors hover:bg-background [&_svg]:size-4",
        tone,
      )}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function LocationPicker() {
  const { db, session } = usePos();
  const locations = useLiveQuery(() => db.locations.toArray(), [db], []);
  const assignedId = session.assignedLocationId;
  const assigned = locations.find((location) => location.id === assignedId);
  const options = assignedId ? locations.filter((location) => location.id === assignedId) : locations;

  if (!options.length) return null;

  return (
    <div
      className="relative inline-flex min-w-0 shrink-0 sm:max-w-48"
      title={assigned ? "You're assigned to this location" : "Location for new orders"}
    >
      <MapPin aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 size-4 -translate-1/2 text-muted-foreground sm:left-2.5 sm:translate-x-0" />
      <select
        aria-label={assigned ? "Assigned sale location" : "Sale location"}
        value={assignedId ?? session.activeLocationId ?? ""}
        onChange={(e) => {
          if (!assignedId) updateSession({ activeLocationId: e.target.value || null });
        }}
        className={cn(
          "with-chevron location-select h-8 w-8 min-w-0 cursor-pointer truncate rounded-md border bg-surface text-xs font-medium text-transparent hover:bg-background focus:border-brand focus:bg-brand-soft focus-visible:-outline-offset-2 focus:hover:bg-brand-soft sm:w-auto sm:max-w-full sm:pr-8 sm:pl-8 sm:text-subtle-foreground sm:focus:text-brand",
          assigned && "sm:hidden",
        )}
      >
        {options.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>
      {assigned ? (
        <span className="hidden h-8 min-w-0 truncate rounded-md border bg-surface pr-2.5 pl-8 text-xs leading-[30px] font-medium text-subtle-foreground sm:block">
          {assigned.name}
        </span>
      ) : (
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2.5 hidden size-3.5 -translate-y-1/2 text-muted-foreground sm:block" />
      )}
    </div>
  );
}

function UserMenu() {
  const { db, session } = usePos();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const pending = useLiveQuery(() => db.outbox.count(), [db], 0);
  const initials = `${session.user.firstName[0] ?? ""}${session.user.lastName[0] ?? ""}`.toUpperCase();

  function doSignOut() {
    signOut();
    router.replace("/login");
  }

  return (
    <>
      <button
        onClick={() => setConfirming(true)}
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand hover:bg-brand/15"
        aria-label="Account settings"
        title={`${session.user.firstName} ${session.user.lastName} · ${session.user.email}`}
      >
        {initials || "?"}
      </button>
      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        aria-label="Account and sign out"
        title={`${session.user.firstName} ${session.user.lastName}`}
        description={`${session.user.email} · ${session.businessName}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              Stay signed in
            </Button>
            <Button variant="danger" onClick={doSignOut}>
              <LogOut /> Sign out
            </Button>
          </>
        }
      >
        {pending > 0 ? (
          <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">
            {pending} change{pending === 1 ? "" : "s"} haven&apos;t synced yet. They stay on this device and will sync the
            next time anyone signs in to {session.businessName} here.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">Everything on this device is synced.</p>
        )}
      </Modal>
    </>
  );
}

function ReauthPrompt() {
  const { session } = usePos();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  if (!session.needsReauth) return null;

  async function submit() {
    setLoading(true);
    try {
      await reauthenticate(password);
      setPassword("");
      toast.success("Signed in again. Syncing…");
      void syncNow();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to sign in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => {}}
      title="Your session expired"
      description={`Enter the password for ${session.user.email} to keep syncing. Your carts and unsynced orders are safe.`}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              signOut();
              router.replace("/login");
            }}
          >
            Switch account
          </Button>
          <Button loading={loading} onClick={submit} disabled={!password}>
            Continue
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          placeholder="Password"
          className="h-8 w-full rounded-lg border px-3 text-xs outline-none focus:border-brand"
        />
      </form>
    </Modal>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { session } = usePos();

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <nav aria-label="Point of sale" className="pos-nav order-last flex shrink-0 gap-1 bg-rail px-2 pt-2 md:order-first md:w-24 md:flex-col md:gap-2 md:px-3 md:pt-0">
        <div className="hidden h-[4.5rem] items-center justify-center md:flex">
          <Logo className="h-5 brightness-0 invert" />
        </div>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-md text-xs font-medium text-rail-muted transition-colors hover:bg-rail-active hover:text-white focus-visible:outline-white md:min-h-16 md:flex-none",
                active && "bg-rail-active text-white",
              )}
            >
              <Icon aria-hidden="true" className="size-[18px]" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center gap-2 border-b bg-surface px-4 py-2.5 sm:h-[4.5rem] sm:gap-3 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold" title={session.businessName}>{session.businessName}</p>
          </div>
          <LocationPicker />
          <SyncIndicator />
          <ThemePicker />
          <UserMenu />
        </header>
        <main className="min-h-0 flex-1">{children}</main>
      </div>

      <ReauthPrompt />
      <InvoiceCreationFeedback />
    </div>
  );
}
