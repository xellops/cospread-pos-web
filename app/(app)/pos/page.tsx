"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ShoppingCart } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Catalog } from "@/components/pos/catalog";
import { CartPanel } from "@/components/pos/cart-panel";
import { CheckoutDialog } from "@/components/pos/checkout-dialog";
import { VariantPicker } from "@/components/pos/variant-picker";
import { usePos } from "@/components/pos-context";
import { ACTIVE_CART_KEY, addToCart, createCart } from "@/lib/actions";
import { getMeta, type CachedProduct } from "@/lib/db";
import { productImage, sortedVariants, variantLabel } from "@/lib/products";
import type { ProductVariant } from "@/lib/types";
import { cn, formatMoney, lineTotal } from "@/lib/utils";

export default function PosPage() {
  const { db, session } = usePos();
  const carts = useLiveQuery(() => db.carts.orderBy("position").toArray(), [db]);
  const activeId = useLiveQuery(() => getMeta<string>(db, ACTIVE_CART_KEY), [db]);
  const [picking, setPicking] = useState<CachedProduct | null>(null);
  const [checkout, setCheckout] = useState<"order" | "invoice" | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const cartTrigger = useRef<HTMLButtonElement>(null);
  const backToCatalog = useRef<HTMLButtonElement>(null);
  const restoreCartTrigger = useRef(false);

  useLayoutEffect(() => {
    if (cartOpen) backToCatalog.current?.focus();
    else if (restoreCartTrigger.current) cartTrigger.current?.focus();
  }, [cartOpen]);

  const cart = carts?.find((c) => c.id === activeId) ?? carts?.[0];

  // Always keep at least one cart open (the ref stops a double create in dev Strict Mode).
  const creating = useRef(false);
  useEffect(() => {
    if (!carts || carts.length > 0 || creating.current) return;
    creating.current = true;
    void createCart(db).finally(() => {
      creating.current = false;
    });
  }, [carts, db]);

  async function add(product: CachedProduct, variant: ProductVariant, quantity = 1) {
    if (!cart) return;
    await addToCart(
      db,
      cart.id,
      {
        variantId: variant.id,
        productId: product.id,
        name: product.name,
        variantLabel: product.variants.length > 1 ? variantLabel(variant) : null,
        sku: product.sku,
        unitPrice: Number(variant.price) || 0,
        image: productImage(product),
      },
      quantity,
    );
    toast.success(`Added ${product.name}`, { duration: 1200, position: "bottom-center" });
  }

  function pick(product: CachedProduct) {
    const variants = sortedVariants(product);
    if (variants.length === 1) void add(product, variants[0]);
    else setPicking(product);
  }

  const units = cart?.lines.reduce((n, l) => n + l.quantity, 0) ?? 0;

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <div className={cn("min-h-0 min-w-0 flex-1 lg:block", cartOpen && "hidden")}>
        <Catalog onPick={pick} />
      </div>

      <aside
        aria-label="Sale cart"
        className={cn(
          "min-h-0 min-w-0 flex-1 flex-col bg-surface lg:w-[clamp(20rem,31%,26rem)] lg:flex-none lg:border-l",
          cartOpen ? "flex" : "hidden lg:flex",
        )}
      >
        <div className="flex items-center justify-end border-b px-4 py-2 lg:hidden">
          <button ref={backToCatalog} onClick={() => setCartOpen(false)} className="min-h-10 rounded-md px-2 text-xs font-medium text-brand hover:bg-brand-soft">
            Back to products
          </button>
        </div>
        <div className="min-h-0 flex-1">
          <CartPanel carts={carts ?? []} cart={cart} onCheckout={setCheckout} />
        </div>
      </aside>

      <button
        ref={cartTrigger}
        onClick={() => {
          restoreCartTrigger.current = true;
          setCartOpen(true);
        }}
        className={cn("m-2 min-h-11 shrink-0 items-center justify-between gap-2 rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white tabular-nums lg:hidden", cartOpen ? "hidden" : "flex")}
      >
        <span className="flex items-center gap-2">
          <ShoppingCart className="size-4" />
          Cart ({units})
        </span>
        <span className="text-right text-sm wrap-anywhere">{formatMoney(cart ? lineTotal(cart.lines) : 0, session.currencyCode)}</span>
      </button>

      {picking && (
        <VariantPicker
          product={picking}
          onClose={() => setPicking(null)}
          onAdd={(variant, qty) => {
            void add(picking, variant, qty);
            setPicking(null);
          }}
        />
      )}
      {checkout && cart && (
        <CheckoutDialog
          cart={cart}
          mode={checkout}
          onClose={() => {
            setCheckout(null);
            setCartOpen(false);
          }}
        />
      )}
    </div>
  );
}
