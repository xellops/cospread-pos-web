"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ReceiptText } from "lucide-react";
import { useMemo, useState } from "react";
import { usePos } from "@/components/pos-context";
import {
  displayReference,
  ListToolbar,
  MasterDetail,
  OrderStatusBadge,
  PaymentBadge,
  SyncBadge,
} from "@/components/records/shared";
import { OrderDetail } from "@/components/records/order-detail";
import { EmptyState, FilterChip, Spinner } from "@/components/ui";
import type { OrderStatus } from "@/lib/types";
import { cn, formatDateTime, formatMoney, humanize } from "@/lib/utils";

type StatusFilter = OrderStatus | "ALL" | "UNSYNCED";

const STATUS_FILTERS: Exclude<StatusFilter, "ALL">[] = [
  "UNSYNCED",
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "READY",
  "DISPATCHED",
  "DELIVERED",
  "CANCELLED",
];

export default function OrdersPage() {
  const { db, session } = usePos();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [hereOnly, setHereOnly] = useState(Boolean(session.activeLocationId));
  const [selected, setSelected] = useState<string | null>(null);

  const orders = useLiveQuery(() => db.orders.orderBy("createdAt").reverse().toArray(), [db]);
  const locations = useLiveQuery(() => db.locations.toArray(), [db], []);
  const locationName = (id: string | null) => locations.find((l) => l.id === id)?.name;

  const visible = useMemo(() => {
    let list = orders ?? [];
    if (hereOnly && session.activeLocationId) {
      list = list.filter((o) => !o.businessLocationId || o.businessLocationId === session.activeLocationId);
    }
    if (status === "UNSYNCED") list = list.filter((o) => o.syncState !== "synced");
    else if (status !== "ALL") list = list.filter((o) => o.status === status);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((o) =>
        [displayReference(o), o.recipientFirstName, o.recipientLastName, o.recipientEmail, o.recipientPhone]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    return list;
  }, [orders, status, query, hereOnly, session.activeLocationId]);

  const current = orders?.find((o) => o.localId === selected) ?? null;
  const statusFilters: StatusFilter[] = status === "ALL"
    ? ["ALL", ...STATUS_FILTERS]
    : ["ALL", status, ...STATUS_FILTERS.filter((filter) => filter !== status)];

  const list = (
    <>
      <ListToolbar
        title="Orders"
        count={orders ? visible.length : undefined}
        query={query}
        onQuery={setQuery}
        placeholder="Search reference or customer"
        scrollableFilterSelection={status}
        filters={
          <>
            {statusFilters.map((filter) => (
              <FilterChip
                key={filter}
                active={status === filter}
                onClick={() => setStatus(filter)}
              >
                {filter === "ALL"
                  ? "All"
                  : filter === "UNSYNCED"
                    ? "Not synced"
                    : humanize(filter)}
              </FilterChip>
            ))}
            {session.activeLocationId && !session.assignedLocationId && (
              <FilterChip
                active={hereOnly}
                onClick={() => setHereOnly((v) => !v)}
              >
                {hereOnly
                  ? `At ${locationName(session.activeLocationId) ?? "this location"}`
                  : "All locations"}
              </FilterChip>
            )}
          </>
        }
      />
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
        {orders === undefined ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<ReceiptText />}
            title={orders.length ? "No orders match" : "No orders yet"}
            description={
              orders.length
                ? "Try a different filter."
                : "Orders you create, and recent orders from CoSpread, show up here."
            }
          />
        ) : (
          <ul className="divide-y">
            {visible.map((o) => (
              <li key={o.localId}>
                <button
                  onClick={() => setSelected(o.localId)}
                  aria-pressed={selected === o.localId}
                  className={cn(
                    "grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 px-4 py-3 text-left transition-colors hover:bg-background focus-visible:-outline-offset-2 sm:px-6",
                    selected === o.localId &&
                      "bg-brand-soft hover:bg-brand-soft",
                  )}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="min-w-0 text-xs font-semibold wrap-anywhere">
                        {displayReference(o)}
                      </span>
                      <SyncBadge state={o.syncState} />
                    </div>
                    <p className="text-meta text-muted-foreground wrap-anywhere">
                      {o.recipientFirstName} {o.recipientLastName} ·{" "}
                      {formatDateTime(o.createdAt)}
                    </p>
                  </div>
                  <span className="flex max-w-[36vw] flex-col items-end gap-1 text-right">
                    <span className="text-xs font-semibold wrap-anywhere tabular-nums">
                      {formatMoney(o.total, session.currencyCode)}
                    </span>
                    <PaymentBadge status={o.paymentStatus} />
                  </span>

                  <div className="flex flex-wrap justify-between gap-1 mt-2">
                    <span className="inline-flex items-center gap-1.5">
                      Order status <OrderStatusBadge status={o.status} />
                    </span>
                  </div>

                  {/* <span className="col-span-2 mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      Order status <OrderStatusBadge status={o.status} />
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      Payment <PaymentBadge status={o.paymentStatus} />
                    </span>
                  </span> */}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );

  return (
    <MasterDetail
      list={list}
      detail={current ? <OrderDetail order={current} locationName={locationName(current.businessLocationId)} /> : null}
      onCloseDetail={() => setSelected(null)}
    />
  );
}
