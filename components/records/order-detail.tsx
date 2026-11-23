"use client";

import { Printer } from "lucide-react";
import { useState } from "react";
import {
  changeOrderStatus,
  ORDER_ACTION_LABELS,
  ORDER_NEXT_ACTIONS,
} from "@/lib/actions";
import type { LocalOrder } from "@/lib/db";
import type { OrderPaymentStatus, OrderStatus, OrderStatusAction } from "@/lib/types";
import { formatDateTime, formatMoney, humanize } from "@/lib/utils";
import { usePos } from "../pos-context";
import { Button, Modal, Textarea } from "../ui";
import {
  displayReference,
  ItemsTable,
  OrderStatusBadge,
  PaymentBadge,
  SyncBadge,
  SyncProblem,
} from "./shared";

const ORDER_STATUS_DETAIL: Record<OrderStatus, string> = {
  PENDING: "Waiting for confirmation.",
  CONFIRMED: "Confirmed and ready to start processing.",
  PROCESSING: "The order is being prepared.",
  READY: "Preparation is complete.",
  DISPATCHED: "The order is on its way to the customer.",
  DELIVERED: "Fulfilment is complete.",
  CANCELLED: "The order was cancelled.",
};

const PAYMENT_STATUS_DETAIL: Record<OrderPaymentStatus, string> = {
  UNPAID: "No payment has been recorded.",
  PARTIAL: "Part of the order total has been paid.",
  PAID: "Payment in full has been recorded.",
  REFUNDED: "A refund has been recorded.",
};

export function OrderDetail({
  order,
  locationName,
}: {
  order: LocalOrder;
  locationName?: string;
}) {
  const { db, session } = usePos();
  const currency = session.currencyCode;
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");

  // A rejected order that never reached CoSpread can only be retried or discarded.
  const stuck = order.syncState === "failed" && !order.serverId;
  const actions = (stuck ? [] : ORDER_NEXT_ACTIONS[order.status]).filter(
    // Dispatch only makes sense for deliveries.
    (a) => a !== "dispatch" || order.type === "DELIVERY",
  );
  const forward = actions.filter((a) => a !== "cancel");
  const canPay =
    !stuck &&
    order.paymentStatus === "UNPAID" &&
    order.status !== "CANCELLED" &&
    order.status !== "DELIVERED";

  function run(action: OrderStatusAction, note?: string) {
    void changeOrderStatus(db, order.localId, action, note);
  }

  return (
    <div className="mx-auto max-w-3xl p-3 sm:p-6 xl:p-8">
      <article aria-label="Order details" className="overflow-hidden rounded-xl border bg-surface">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-4 py-4 sm:px-5">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold tracking-tight wrap-anywhere">
                Order {displayReference(order)}
              </h2>
              <SyncBadge state={order.syncState} />
            </div>
            <p className="text-meta text-muted-foreground wrap-anywhere">
              Created <time dateTime={order.createdAt}>{formatDateTime(order.createdAt)}</time>
              {locationName && ` · ${locationName}`}
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <Printer /> Print
          </Button>
        </header>

        {order.syncState === "failed" && (
          <div className="px-4 pb-4 sm:px-5">
            <SyncProblem kind="order" record={order} />
          </div>
        )}

        <div className="grid border-y sm:grid-cols-2">
          <section aria-label="Order status" className="flex min-w-0 flex-col border-b px-4 py-3 sm:border-r sm:border-b-0 sm:px-5">
            <div aria-live="polite" className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs font-semibold">Order status</h3>
                <OrderStatusBadge status={order.status} />
              </div>
              <p className="text-meta text-muted-foreground">{ORDER_STATUS_DETAIL[order.status]}</p>
            </div>
            {(forward.length > 0 || actions.includes("cancel")) && (
              <div className="mt-auto flex justify-between items-center gap-2 pt-3">
                {forward.map((action) => (
                  <Button key={action} size="sm" onClick={() => run(action)}>
                    {action === "confirm" ? "Confirm order" : ORDER_ACTION_LABELS[action]}
                  </Button>
                ))}
                {actions.includes("cancel") && (
                  <Button
                    size="sm"
                    variant="danger"
                    className="text-destructive"
                    onClick={() => setCancelling(true)}
                  >
                    {ORDER_ACTION_LABELS.cancel}
                  </Button>
                )}
              </div>
            )}
          </section>

          <section aria-label="Payment status" className="flex min-w-0 flex-col px-4 py-3 sm:px-5">
            <div aria-live="polite" className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs font-semibold">Payment status</h3>
                <PaymentBadge status={order.paymentStatus} />
              </div>
              <p className="text-meta text-muted-foreground">{PAYMENT_STATUS_DETAIL[order.paymentStatus]}</p>
            </div>
            {canPay && (
              <div className="mt-auto pt-3">
                <Button size="sm" variant="outline" onClick={() => run("paid")}>
                  {ORDER_ACTION_LABELS.paid}
                </Button>
              </div>
            )}
          </section>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-4 text-xs sm:px-5">
          <div>
            <dt className="text-meta text-muted-foreground">Customer</dt>
            <dd className="font-medium wrap-anywhere">
              {order.recipientFirstName} {order.recipientLastName}
            </dd>
          </div>
          <div>
            <dt className="text-meta text-muted-foreground">Fulfilment</dt>
            <dd className="font-medium wrap-anywhere">{humanize(order.type)}</dd>
          </div>
          {order.recipientPhone && (
            <div>
              <dt className="text-meta text-muted-foreground">Phone</dt>
              <dd className="wrap-anywhere">{order.recipientPhone}</dd>
            </div>
          )}
          {order.recipientEmail && (
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <dt className="text-meta text-muted-foreground">Email</dt>
              <dd className="wrap-anywhere">{order.recipientEmail}</dd>
            </div>
          )}
          {order.deliveryAddress && (
            <div className="col-span-2">
              <dt className="text-meta text-muted-foreground">Delivery address</dt>
              <dd className="wrap-anywhere">{order.deliveryAddress}</dd>
            </div>
          )}
          {order.note && (
            <div className="col-span-2">
              <dt className="text-meta text-muted-foreground">Note</dt>
              <dd className="whitespace-pre-line wrap-anywhere">{order.note}</dd>
            </div>
          )}
        </dl>

        <ItemsTable
          items={order.items}
          currency={currency}
          className="rounded-none border-x-0 border-b-0"
        />

        <div className="border-t bg-background/55 px-4 py-3 sm:px-5">
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-3 text-muted-foreground">
              <dt>Subtotal</dt>
              <dd className="text-right tabular-nums">{formatMoney(order.subtotal, currency)}</dd>
            </div>
            {order.deliveryFee > 0 && (
              <div className="flex justify-between gap-3 text-muted-foreground">
                <dt>Delivery</dt>
                <dd className="text-right tabular-nums">{formatMoney(order.deliveryFee, currency)}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3 border-t pt-2 font-semibold">
              <dt>Order total</dt>
              <dd className="text-right text-sm wrap-anywhere tabular-nums">{formatMoney(order.total, currency)}</dd>
            </div>
          </dl>
          {order.syncState !== "synced" && !order.serverId && (
            <p className="mt-2 text-meta text-muted-foreground">
              Totals are confirmed by CoSpread once the order syncs.
            </p>
          )}
        </div>
      </article>

      <Modal
        open={cancelling}
        onClose={() => setCancelling(false)}
        title={`Cancel ${displayReference(order)}?`}
        description="This can't be undone."
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelling(false)}>
              Keep order
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                run("cancel", reason);
                setCancelling(false);
                setReason("");
              }}
            >
              Cancel order
            </Button>
          </>
        }
      >
        <Textarea
          value={reason}
          maxLength={120}
          onChange={(e) => setReason(e.target.value)}
          aria-label="Cancellation reason"
          placeholder="Reason (optional, up to 120 characters)"
        />
      </Modal>
    </div>
  );
}
