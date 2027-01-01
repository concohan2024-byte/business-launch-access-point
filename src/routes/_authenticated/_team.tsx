import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

// Team-only pages. The database refuses product changes from anyone else regardless.
export const Route = createFileRoute("/_authenticated/_team")({
  beforeLoad: ({ context }) => {
    if (!context.isTeam) throw redirect({ to: "/products" });
  },
  component: () => <Outlet />,
});
