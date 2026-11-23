"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ChevronDown, LayoutGrid, List, PackageSearch, Plus, Search, X } from "lucide-react";
import { useDeferredValue, useMemo, useState, useSyncExternalStore } from "react";
import type { CachedProduct } from "@/lib/db";
import { matchesSearch, priceRange, productImage, sortedVariants, variantStock } from "@/lib/products";
import { useSyncStatus } from "@/lib/sync";
import { formatMoney } from "@/lib/utils";
import { usePos } from "../pos-context";
import { Button, EmptyState, FilterChip, Input, ScrollableFilters, Segmented, Spinner } from "../ui";

type View = "grid" | "list";
type Sort = "name" | "price-asc" | "price-desc";
const VIEW_KEY = "cospread-pos:catalog-view";
const viewListeners = new Set<() => void>();

function readView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function useCatalogView(): [View, (v: View) => void] {
  const view = useSyncExternalStore(
    (l) => {
      viewListeners.add(l);
      return () => viewListeners.delete(l);
    },
    readView,
    () => "grid" as View,
  );
  const set = (v: View) => {
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {}
    viewListeners.forEach((l) => l());
  };
  return [view, set];
}

function PriceLabel({ product, currency }: { product: CachedProduct; currency?: string }) {
  const [min, max] = priceRange(product);
  return (
    <span>
      {formatMoney(min, currency)}
      {max > min && <span className="text-muted-foreground"> – {formatMoney(max, currency)}</span>}
    </span>
  );
}

function StockLabel({ product, locationId }: { product: CachedProduct; locationId: string | null }) {
  if (product.type === "SERVICE") return <span className="text-muted-foreground">Service</span>;
  const total = sortedVariants(product).reduce((sum, v) => sum + (variantStock(product, v, locationId) ?? 0), 0);
  if (total <= 0) return <span className="font-medium text-destructive">Out of stock</span>;
  if (product.stockThreshold && total <= product.stockThreshold) return <span className="font-medium text-warning">{total} left</span>;
  return <span className="text-muted-foreground">{total} in stock</span>;
}

function Thumb({ product, className }: { product: CachedProduct; className: string }) {
  const src = productImage(product);
  const [brokenSource, setBrokenSource] = useState<string>();
  if (!src || src === brokenSource) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" onError={() => setBrokenSource(src)} className={className} />
  );
}

export function Catalog({ onPick }: { onPick: (product: CachedProduct) => void }) {
  const { db, session } = usePos();
  const sync = useSyncStatus();
  const [view, setView] = useCatalogView();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("name");
  const deferredQuery = useDeferredValue(query);

  const products = useLiveQuery(() => db.products.orderBy("name").toArray(), [db]);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products ?? []) if (p.category) map.set(p.category.id, p.category.name);
    return [...map].sort((a, b) => a[1].localeCompare(b[1]));
  }, [products]);

  const visible = useMemo(() => {
    let list = products ?? [];
    if (category) list = list.filter((p) => p.category?.id === category);
    if (deferredQuery.trim()) list = list.filter((p) => matchesSearch(p, deferredQuery));
    const available = list.filter((p) => p.variants?.length);
    if (sort === "name") return available;
    const direction = sort === "price-asc" ? 1 : -1;
    return available
      .map((product) => ({ product, price: priceRange(product)[0] }))
      .sort((a, b) => direction * (a.price - b.price))
      .map(({ product }) => product);
  }, [products, category, deferredQuery, sort]);

  const currency = session.currencyCode;
  const activeCategory = categories.find(([id]) => id === category);
  const orderedCategories = activeCategory
    ? [activeCategory, ...categories.filter(([id]) => id !== category)]
    : categories;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 space-y-3 border-b bg-surface px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h1 className="text-sm font-semibold tracking-tight">Product catalog</h1>
          <div className="relative">
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
              aria-label="Sort products"
              className="with-chevron h-9 w-32 cursor-pointer rounded-md border bg-surface pr-7 pl-2.5 text-xs font-medium text-subtle-foreground hover:bg-background focus:border-brand focus:bg-brand-soft focus:text-brand focus-visible:-outline-offset-2 focus:hover:bg-brand-soft sm:w-36"
            >
              <option value="name">Name A–Z</option>
              <option value="price-asc">Lowest price</option>
              <option value="price-desc">Highest price</option>
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products"
              type="search"
              className="pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
              aria-label="Search products"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1.5 text-muted-foreground hover:bg-background"
                aria-label="Clear search"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <Segmented
            label="Catalog view"
            value={view}
            onChange={setView}
            options={[
              { value: "grid", label: <LayoutGrid />, title: "Card view" },
              { value: "list", label: <List />, title: "List view" },
            ]}
          />
        </div>
        {categories.length > 0 && (
          <ScrollableFilters label="Product categories" selection={category}>
            <FilterChip active={category === null} onClick={() => setCategory(null)}>
              All products
            </FilterChip>
            {orderedCategories.map(([id, name]) => (
              <FilterChip key={id} active={category === id} onClick={() => setCategory(id)}>
                {name}
              </FilterChip>
            ))}
          </ScrollableFilters>
        )}
      </div>

      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-4 sm:px-6">
        {products === undefined ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : products.length === 0 ? (
          sync.syncing ? (
            <EmptyState icon={<Spinner />} title="Downloading products…" description="They'll stay available offline." />
          ) : (
            <EmptyState
              icon={<PackageSearch />}
              title="No products yet"
              description={
                sync.online
                  ? "Published products from your CoSpread dashboard will appear here."
                  : "Connect to the internet once to download your product catalog."
              }
            />
          )
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<Search />}
            title="No matching products"
            description="Try a different search or category."
            action={
              <Button size="sm" variant="outline" onClick={() => { setQuery(""); setCategory(null); }}>
                Clear filters
              </Button>
            }
          />
        ) : view === "grid" ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
            {visible.map((p) => (
              <button
                key={p.id}
                onClick={() => onPick(p)}
                className="group flex min-w-0 flex-col gap-2.5 rounded-xl border bg-surface p-2.5 text-left transition-colors hover:border-brand/55 focus-visible:-outline-offset-2 sm:p-3"
              >
                <div className="flex w-full min-w-0 items-start gap-2">
                  <Thumb product={p} className="size-8 shrink-0 rounded-md object-cover sm:size-9" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs leading-snug font-medium wrap-anywhere">{p.name}</p>
                    {p.sku && <p className="mt-0.5 truncate text-meta text-muted-foreground">{p.sku}</p>}
                  </div>
                </div>
                <div className="mt-auto flex w-full items-end justify-between gap-1.5">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold wrap-anywhere tabular-nums">
                      <PriceLabel product={p} currency={currency} />
                    </p>
                    <p className="mt-0.5 text-meta tabular-nums">
                      <StockLabel product={p} locationId={session.activeLocationId} />
                      {p.variants.length > 1 && <span className="text-muted-foreground"> · {p.variants.length} options</span>}
                    </p>
                  </div>
                  <Plus aria-hidden="true" className="mb-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-brand group-focus-visible:text-brand" />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="divide-y overflow-hidden rounded-xl border bg-surface">
            {visible.map((p) => (
              <button
                key={p.id}
                onClick={() => onPick(p)}
                className="flex w-full items-center gap-2 px-2.5 py-2.5 text-left hover:bg-brand-soft/60 focus-visible:-outline-offset-2 sm:gap-3 sm:px-3"
              >
                <Thumb product={p} className="size-9 shrink-0 rounded-md object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{p.name}</p>
                  <p className="truncate text-meta text-muted-foreground">
                    {[p.sku && `SKU ${p.sku}`, p.category?.name, p.variants.length > 1 && `${p.variants.length} options`]
                      .filter(Boolean)
                      .join(" · ") || p.description}
                  </p>
                  <p className="mt-0.5 text-meta tabular-nums"><StockLabel product={p} locationId={session.activeLocationId} /></p>
                </div>
                <span className="max-w-[38%] text-right text-xs font-semibold wrap-anywhere tabular-nums">
                  <PriceLabel product={p} currency={currency} />
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
