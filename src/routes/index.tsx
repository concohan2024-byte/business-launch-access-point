import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bookmark, Search, TrendingUp } from "lucide-react";
import { useEffect } from "react";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lets Evolve Together — find winning products for your store" },
      {
        name: "description",
        content: "Lets Evolve Together helps new store owners find winning products: search, compare profit and trends, and save your shortlist.",
      },
      { property: "og:title", content: "Lets Evolve Together — find winning products for your store" },
      {
        property: "og:description",
        content: "Search winning products, compare profit and trends, and save the ones you want to sell.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  { icon: Search, title: "Search", text: "Look up product ideas by name, category or how crowded the market is." },
  { icon: TrendingUp, title: "Compare", text: "See cost, selling price, profit and how fast each product is trending." },
  { icon: Bookmark, title: "Save", text: "Keep a shortlist of the products you want to add to your store." },
];

function Index() {
  const navigate = useNavigate();
  const { session, ready } = useSession();
  const signedIn = ready && session !== null;

  // Sign-in with Google or Lovable returns here; carry on to the products.
  useEffect(() => {
    if (signedIn && window.sessionStorage.getItem("continue-after-sign-in") === "1") {
      window.sessionStorage.removeItem("continue-after-sign-in");
      void navigate({ to: "/products", replace: true });
    }
  }, [signedIn, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5">
        <Brand />
        {signedIn ? (
          <Button asChild>
            <Link to="/products">Open my products</Link>
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link to="/auth">Sign in</Link>
          </Button>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20">
        <section className="py-14 sm:py-24">
          <p className="inline-block rounded-full bg-highlight px-3 py-1 text-sm font-semibold text-highlight-foreground">
            For new store owners
          </p>
          <h1 className="mt-5 max-w-3xl text-5xl font-extrabold leading-[1.02] sm:text-7xl">
            Find the products worth selling.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Lets Evolve Together shows you winning products with the numbers that matter, so you can
            stock your store with confidence.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to={signedIn ? "/products" : "/auth"}>
                {signedIn ? "Find products" : "Get started"}
              </Link>
            </Button>
          </div>
        </section>

        <section aria-label="How it works" className="grid gap-5 md:grid-cols-3">
          {steps.map((step, index) => (
            <div key={step.title} className="rounded-2xl border bg-card p-6 shadow-card">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-display text-3xl font-bold text-border">0{index + 1}</span>
              </div>
              <h2 className="mt-5 text-xl font-semibold">{step.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{step.text}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
