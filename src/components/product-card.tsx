import { Bookmark, BookmarkCheck, TrendingUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Product } from "@/lib/products-data";
import { formatMoney, marginPercent, profitCents } from "@/lib/product-math";

const competitionLabel = { low: "Low competition", medium: "Medium competition", high: "High competition" };

interface ProductCardProps {
  product: Product;
  saved: boolean;
  busy: boolean;
  onToggleSave: (product: Product, next: boolean) => void;
}

export function ProductCard({ product, saved, busy, onToggleSave }: ProductCardProps) {
  const margin = marginPercent(product.cost_cents, product.price_cents);
  const profit = profitCents(product.cost_cents, product.price_cents);

  return (
    <article
      data-testid="product-card"
      className="flex flex-col rounded-xl border bg-card p-5 shadow-card"
    >
      <div className="flex items-start justify-between gap-3">
        <Badge variant="secondary" className="font-medium">
          {product.category}
        </Badge>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-highlight px-2.5 py-1 text-xs font-semibold text-highlight-foreground">
          <TrendingUp className="size-3.5" aria-hidden="true" />
          Trend {product.trend_score}
        </span>
      </div>

      <h3 className="mt-4 text-lg font-semibold leading-snug">{product.name}</h3>
      <p className="mt-1.5 text-sm text-muted-foreground">{product.description}</p>

      <dl className="mt-5 grid grid-cols-3 gap-3 rounded-lg bg-muted p-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Cost</dt>
          <dd className="font-semibold">{formatMoney(product.cost_cents)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Sell for</dt>
          <dd className="font-semibold">{formatMoney(product.price_cents)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Profit</dt>
          <dd className="font-semibold">
            {formatMoney(profit)} <span className="font-normal text-muted-foreground">({margin}%)</span>
          </dd>
        </div>
      </dl>

      <p className="mt-3 text-xs text-muted-foreground">
        {product.monthly_orders.toLocaleString("en-US")} orders a month ·{" "}
        {competitionLabel[product.competition]}
      </p>

      <Button
        type="button"
        variant={saved ? "secondary" : "default"}
        className="mt-5 w-full"
        disabled={busy}
        aria-pressed={saved}
        onClick={() => onToggleSave(product, !saved)}
      >
        {saved ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
        {saved ? "Saved to my list" : "Save to my list"}
      </Button>
    </article>
  );
}
