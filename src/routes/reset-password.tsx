import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — Lets Evolve Together" },
      { name: "description", content: "Choose a new password for your Lets Evolve Together account." },
      { property: "og:title", content: "Set a new password — Lets Evolve Together" },
      { property: "og:description", content: "Choose a new password for your Lets Evolve Together account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fromLink = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (fromLink && session)) setState("ready");
    });
    void supabase.auth.getSession().then(({ data: current }) => {
      setState((prev) => (prev === "ready" ? prev : current.session && fromLink ? "ready" : prev));
    });
    const timer = setTimeout(() => setState((prev) => (prev === "checking" ? "invalid" : prev)), 4000);
    return () => {
      data.subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (password.length < 8) {
      toast.error("Choose a password with at least 8 characters.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated");
    await navigate({ to: "/products" });
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto w-full max-w-6xl px-4 py-5">
        <Brand />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-6">
        <div className="w-full max-w-md rounded-2xl border bg-card p-7 shadow-card">
          <h1 className="text-2xl font-bold">Set a new password</h1>
          {state === "checking" && <p className="mt-3 text-sm text-muted-foreground">Checking your link…</p>}
          {state === "invalid" && (
            <div className="mt-3 space-y-4 text-sm text-muted-foreground">
              <p>This link has expired or was already used. Ask for a new one from the sign-in page.</p>
              <Button asChild>
                <Link to="/auth">Go to sign in</Link>
              </Button>
            </div>
          )}
          {state === "ready" && (
            <form onSubmit={onSubmit} className="mt-5 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" className="h-10 w-full" disabled={busy}>
                {busy ? "Saving…" : "Save new password"}
              </Button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
