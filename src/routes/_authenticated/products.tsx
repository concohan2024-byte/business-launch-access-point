import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useSaveProduct } from "@/hooks/use-save-product";
import {
  categoriesQuery,
  COMPETITION_LEVELS,
  isCompetition,
  isSortKey,
  PAGE_SIZE,
  productsQuery,
  savedIdsQuery,
  SORTS,
} from "@/lib/products-data";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  competition: z.string().optional(),
  sort: z.string().optional(),
  page: z.number().default(1).catch(1),
});

export const Route = createFileRoute("/_authenticated/products")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Find products — Lets Evolve Together" },
      { name: "description", content: "Search winning products to add to your store." },
      { property: "og:title", content: "Find products — Lets Evolve Together" },
      { property: "og:description", content: "Search winning products to add to your store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProductsPage,
});

const ALL = "all";

function ProductsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user } = Route.useRouteContext();

  const filters = {
    q: search.q ?? "",
    category: search.category ?? null,
    competition: isCompetition(search.competition) ? search.competition : null,
    sort: isSortKey(search.sort) ? search.sort : ("trending" as const),
    page: Math.max(1, Math.floor(search.page)),
  };

  const products = useQuery(productsQuery(filters));
  const categories = useQuery(categoriesQuery());
  const savedIds = useQuery(savedIdsQuery(user.id));
  const save = useSaveProduct(user.id);

  // The box updates the address shortly after typing stops, so results follow what was typed.
  const [text, setText] = useState(filters.q);
  useEffect(() => {
    if (text === filters.q) return;
    const timer = setTimeout(() => {
      void navigate({
        to: ".",
        search: (prev) => ({ ...prev, q: text.trim() ? text : undefined, page: 1 }),
        replace: true,
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [text, filters.q, navigate]);

  const total = products.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(filters.q || filters.category || filters.competition);

  return (
    <div>
      <h1 className="text-3xl font-bold sm:text-4xl">Find winning products</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Search by name or idea, narrow it down, and save the ones you want to add to your store.
      </p>

      <div className="mt-6 grid gap-3 rounded-xl border bg-card p-4 shadow-card md:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search products"
            placeholder="Search products, e.g. lamp or pets"
            className="pl-9"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        <Select
          value={filters.category ?? ALL}
          onValueChange={(value) =>
            void navigate({
              to: ".",
              search: (prev) => ({ ...prev, category: value === ALL ? undefined : value, page: 1 }),
            })
          }
        >
          <SelectTrigger aria-label="Category" className="md:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {(categories.data ?? []).map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filters.competition ?? ALL}
          onValueChange={(value) =>
            void navigate({
              to: ".",
              search: (prev) => ({ ...prev, competition: value === ALL ? undefined : value, page: 1 }),
            })
          }
        >
          <SelectTrigger aria-label="Competition" className="md:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any competition</SelectItem>
            {COMPETITION_LEVELS.map((level) => (
              <SelectItem key={level} value={level}>
                {level.charAt(0).toUpperCase() + level.slice(1)} competition
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filters.sort}
          onValueChange={(value) =>
            void navigate({ to: ".", search: (prev) => ({ ...prev, sort: value, page: 1 }) })
          }
        >
          <SelectTrigger aria-label="Sort by" className="md:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SORTS).map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <p role="status">
          {products.isPending ? "Searching…" : `${total} ${total === 1 ? "product" : "products"} found`}
        </p>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setText("");
              void navigate({ to: ".", search: { page: 1 } });
            }}
          >
            Clear search
          </Button>
        )}
      </div>

      {products.isError ? (
        <div className="mt-6 rounded-xl border bg-card p-8 text-center">
          <p className="font-medium">We couldn't load the products.</p>
          <Button className="mt-4" onClick={() => void products.refetch()}>
            Try again
          </Button>
        </div>
      ) : products.isPending ? (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : products.data.products.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed bg-card p-10 text-center">
          <p className="text-lg font-semibold">No products match that search</p>
          <p className="mt-1 text-sm text-muted-foreground">Try a different word or clear the filters.</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.data.products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              saved={(savedIds.data ?? []).includes(product.id)}
              busy={save.isPending && save.variables.product.id === product.id}
              onToggleSave={(item, next) => save.mutate({ product: item, saved: next })}
            />
          ))}
        </div>
      )}

      {pageCount > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4">
          <Button
            variant="outline"
            disabled={filters.page <= 1}
            onClick={() =>
              void navigate({ to: ".", search: (prev) => ({ ...prev, page: filters.page - 1 }) })
            }
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {Math.min(filters.page, pageCount)} of {pageCount}
          </span>
          <Button
            variant="outline"
            disabled={filters.page >= pageCount}
            onClick={() =>
              void navigate({ to: ".", search: (prev) => ({ ...prev, page: filters.page + 1 }) })
            }
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
