import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSaveProduct } from "@/hooks/use-save-product";
import { savedProductsQuery } from "@/lib/products-data";

export const Route = createFileRoute("/_authenticated/saved")({
  head: () => ({
    meta: [
      { title: "My list — Lets Evolve Together" },
      { name: "description", content: "The products you saved to add to your store." },
      { property: "og:title", content: "My list — Lets Evolve Together" },
      { property: "og:description", content: "The products you saved to add to your store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SavedPage,
});

function SavedPage() {
  const { user } = Route.useRouteContext();
  const saved = useQuery(savedProductsQuery(user.id));
  const save = useSaveProduct(user.id);

  return (
    <div>
      <h1 className="text-3xl font-bold sm:text-4xl">My list</h1>
      <p className="mt-2 text-muted-foreground">Products you saved to add to your store.</p>

      {saved.isError ? (
        <div className="mt-6 rounded-xl border bg-card p-8 text-center">
          <p className="font-medium">We couldn't load your list.</p>
          <Button className="mt-4" onClick={() => void saved.refetch()}>
            Try again
          </Button>
        </div>
      ) : saved.isPending ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : saved.data.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed bg-card p-10 text-center">
          <p className="text-lg font-semibold">Nothing saved yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Save products while you search and they will show up here.
          </p>
          <Button asChild className="mt-5">
            <Link to="/products">Find products</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {saved.data.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              saved
              busy={save.isPending && save.variables.product.id === product.id}
              onToggleSave={(item, next) => save.mutate({ product: item, saved: next })}
            />
          ))}
        </div>
      )}
    </div>
  );
}
