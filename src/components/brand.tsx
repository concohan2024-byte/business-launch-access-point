import { Link } from "@tanstack/react-router";

export function Brand({ to = "/" }: { to?: "/" | "/products" }) {
  return (
    <Link to={to} className="font-display text-lg font-bold tracking-tight text-foreground">
      Lets Evolve <span className="rounded-md bg-highlight px-1.5 py-0.5">Together</span>
    </Link>
  );
}
