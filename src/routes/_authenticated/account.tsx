import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/products-data";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "My profile — Lets Evolve Together" },
      { name: "description", content: "Your name and store details." },
      { property: "og:title", content: "My profile — Lets Evolve Together" },
      { property: "og:description", content: "Your name and store details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const profile = useQuery(profileQuery(user.id));
  const [name, setName] = useState("");
  const [store, setStore] = useState("");

  useEffect(() => {
    if (profile.data) {
      setName(profile.data.display_name);
      setStore(profile.data.store_name);
    }
  }, [profile.data]);

  const saveProfile = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, display_name: name.trim(), store_name: store.trim() });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
      toast.success("Profile saved");
    },
    onError: () => toast.error("We couldn't save your profile. Please try again."),
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    saveProfile.mutate();
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-3xl font-bold sm:text-4xl">My profile</h1>
      <p className="mt-2 text-muted-foreground">Signed in as {user.email}</p>

      <form onSubmit={onSubmit} className="mt-6 space-y-5 rounded-xl border bg-card p-6 shadow-card">
        <div className="space-y-2">
          <Label htmlFor="display-name">Your name</Label>
          <Input
            id="display-name"
            value={name}
            maxLength={80}
            disabled={profile.isPending}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="store-name">Store name</Label>
          <Input
            id="store-name"
            value={store}
            maxLength={80}
            disabled={profile.isPending}
            onChange={(event) => setStore(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={profile.isPending || saveProfile.isPending}>
          {saveProfile.isPending ? "Saving…" : "Save profile"}
        </Button>
      </form>
    </div>
  );
}
