/** Profit per sale, in cents: what the store keeps after paying for the product. */
export function profitCents(costCents: number, priceCents: number): number {
  return priceCents - costCents;
}

/** Margin as a whole percentage of the selling price. 0 when the price is not positive. */
export function marginPercent(costCents: number, priceCents: number): number {
  if (priceCents <= 0) return 0;
  return Math.round(((priceCents - costCents) / priceCents) * 100);
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

/** "12.5" -> 1250. Returns null for anything that is not a non-negative amount. */
export function dollarsToCents(input: string): number | null {
  const value = Number(input.trim());
  if (input.trim() === "" || !Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

/** Strips characters that have a meaning in a search filter, so typed text is only ever text. */
export function cleanSearchTerm(input: string): string {
  return input.replace(/[%,()*\\"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}
