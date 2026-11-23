"use client";

import { FileText, ImageOff, Minus, Plus, ShoppingBag, Trash2, UserRound } from "lucide-react";
import { clearCart, setLineQuantity } from "@/lib/actions";
import type { Cart } from "@/lib/db";
import { formatMoney, lineTotal } from "@/lib/utils";
import { usePos } from "../pos-context";
import { Button, EmptyState } from "../ui";
import { CartTabs } from "./cart-tabs";

export function CartPanel({
  carts,
  cart,
  onCheckout,
}: {
  carts: Cart[];
  cart: Cart | undefined;
  onCheckout: (mode: "order" | "invoice") => void;
}) {
  const { db, session } = usePos();
  const currency = session.currencyCode;
  const subtotal = cart ? lineTotal(cart.lines) : 0;
  const units = cart?.lines.reduce((n, l) => n + l.quantity, 0) ?? 0;

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      <div className="flex items-center gap-2 border-b px-4 py-4">
        <ShoppingBag aria-hidden="true" className="size-[18px] text-brand" />
        <h2 className="text-section font-semibold tracking-tight">Current sale</h2>
      </div>
      <CartTabs carts={carts} activeId={cart?.id} />

      {!cart || cart.lines.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-start justify-center overflow-y-auto">
          <EmptyState
            icon={<ShoppingBag />}
            title="Cart is empty"
            description="Select a product to start this sale."
          />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs text-muted-foreground">
            <span>
              {units} item{units === 1 ? "" : "s"}
              {cart.customer && (
                <span className="ml-2 inline-flex items-center gap-1 text-subtle-foreground">
                  <UserRound className="size-3.5" />
                  {cart.customer.firstName} {cart.customer.lastName}
                </span>
              )}
            </span>
            <button
              onClick={() => window.confirm("Remove all items from this cart?") && clearCart(db, cart.id)}
              className="inline-flex items-center gap-1 min-h-8 rounded-md px-2 hover:bg-background hover:text-destructive"
            >
              <Trash2 className="size-3.5" /> Clear
            </button>
          </div>

          <ul className="scrollbar-thin min-h-0 flex-1 divide-y overflow-y-auto px-4">
            {cart.lines.map((line) => (
              <li key={line.variantId} className="flex gap-3 py-3">
                <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-background text-muted-foreground">
                  {line.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={line.image} alt="" className="size-full object-cover" />
                  ) : (
                    <ImageOff className="size-4 opacity-50" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{line.name}</p>
                  <p className="truncate text-meta text-muted-foreground">
                    {[line.variantLabel, formatMoney(line.unitPrice, currency)].filter(Boolean).join(" · ")}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center rounded-lg border">
                      <button
                        className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-brand-soft hover:text-brand"
                        onClick={() => setLineQuantity(db, cart.id, line.variantId, line.quantity - 1)}
                        aria-label={line.quantity === 1 ? "Remove" : "Decrease"}
                      >
                        {line.quantity === 1 ? <Trash2 className="size-3.5" /> : <Minus className="size-3.5" />}
                      </button>
                      <input
                        value={line.quantity}
                        inputMode="numeric"
                        onChange={(e) => {
                          const q = parseInt(e.target.value.replace(/\D/g, ""), 10);
                          if (!Number.isNaN(q)) void setLineQuantity(db, cart.id, line.variantId, q);
                        }}
                        className="w-8 bg-transparent text-center text-xs font-semibold tabular-nums"
                        aria-label={`Quantity for ${line.name}`}
                      />
                      <button
                        className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-brand-soft hover:text-brand"
                        onClick={() => setLineQuantity(db, cart.id, line.variantId, line.quantity + 1)}
                        aria-label="Increase"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <span className="text-xs font-semibold tabular-nums">
                      {formatMoney(line.unitPrice * line.quantity, currency)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-3 border-t bg-background px-4 py-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-muted-foreground">Subtotal</span>
              <span className="text-sm font-semibold tabular-nums">{formatMoney(subtotal, currency)}</span>
            </div>
            <div className="grid grid-cols-[auto_1fr] gap-2">
              <Button variant="secondary" size="lg" onClick={() => onCheckout("invoice")} title="Create an invoice for this cart">
                <FileText /> Invoice
              </Button>
              <Button size="lg" onClick={() => onCheckout("order")}>
                Checkout
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
