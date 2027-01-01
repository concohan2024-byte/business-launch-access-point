import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { COMPETITION_LEVELS, isCompetition, type Competition, type Product } from "@/lib/products-data";
import { dollarsToCents, formatMoney, marginPercent } from "@/lib/product-math";

export const Route = createFileRoute("/_authenticated/_team/manage")({
  head: () => ({
    meta: [
      { title: "Manage products — Lets Evolve Together" },
      { name: "description", content: "Add, edit and remove products in the catalogue." },
      { property: "og:title", content: "Manage products — Lets Evolve Together" },
      { property: "og:description", content: "Add, edit and remove products in the catalogue." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ManagePage,
});

const MANAGE_PAGE_SIZE = 25;

interface FormState {
  name: string;
  category: string;
  description: string;
  cost: string;
  price: string;
  trend: string;
  orders: string;
  competition: Competition;
}

const emptyForm: FormState = {
  name: "",
  category: "",
  description: "",
  cost: "",
  price: "",
  trend: "50",
  orders: "0",
  competition: "medium",
};

function toForm(product: Product): FormState {
  return {
    name: product.name,
    category: product.category,
    description: product.description,
    cost: (product.cost_cents / 100).toFixed(2),
    price: (product.price_cents / 100).toFixed(2),
    trend: String(product.trend_score),
    orders: String(product.monthly_orders),
    competition: product.competition,
  };
}

/** Returns the row to save, or a message saying what to fix. */
function readForm(form: FormState) {
  const name = form.name.trim();
  const category = form.category.trim();
  const cost = dollarsToCents(form.cost);
  const price = dollarsToCents(form.price);
  const trend = Number(form.trend);
  const orders = Number(form.orders);
  if (!name) return { error: "Give the product a name." };
  if (!category) return { error: "Give the product a category." };
  if (cost === null) return { error: "Enter the cost as an amount, such as 4.50." };
  if (price === null || price <= 0) return { error: "Enter the selling price as an amount above 0." };
  if (!Number.isInteger(trend) || trend < 0 || trend > 100)
    return { error: "Trend score is a whole number from 0 to 100." };
  if (!Number.isInteger(orders) || orders < 0)
    return { error: "Monthly orders is a whole number, 0 or more." };
  return {
    row: {
      name: name.slice(0, 120),
      category: category.slice(0, 60),
      description: form.description.trim().slice(0, 600),
      cost_cents: cost,
      price_cents: price,
      trend_score: trend,
      monthly_orders: orders,
      competition: form.competition,
    },
  };
}

function ManagePage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [removing, setRemoving] = useState<Product | null>(null);

  const list = useQuery({
    queryKey: ["products", "manage", page],
    queryFn: async () => {
      const from = (page - 1) * MANAGE_PAGE_SIZE;
      const { data, error, count } = await supabase
        .from("products")
        .select("*", { count: "exact" })
        .order("name")
        .order("id")
        .range(from, from + MANAGE_PAGE_SIZE - 1);
      if (error) {
        if (error.code === "PGRST103") return { products: [] as Product[], total: 0 };
        throw new Error(error.message);
      }
      return { products: data, total: count ?? data.length };
    },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["products"] });

  const saveProduct = useMutation({
    mutationFn: async (row: NonNullable<ReturnType<typeof readForm>["row"]>) => {
      const result =
        editing && editing !== "new"
          ? await supabase.from("products").update(row).eq("id", editing.id).select("id")
          : await supabase.from("products").insert(row).select("id");
      if (result.error) throw new Error(result.error.message);
      if (result.data.length === 0) throw new Error("Not allowed");
    },
    onSuccess: async () => {
      await refresh();
      toast.success(editing === "new" ? "Product added" : "Product updated");
      setEditing(null);
    },
    onError: () => toast.error("We couldn't save the product. Please try again."),
  });

  const removeProduct = useMutation({
    mutationFn: async (product: Product) => {
      const { data, error } = await supabase.from("products").delete().eq("id", product.id).select("id");
      if (error) throw new Error(error.message);
      if (data.length === 0) throw new Error("Not allowed");
    },
    onSuccess: async () => {
      await Promise.all([refresh(), queryClient.invalidateQueries({ queryKey: ["saved"] })]);
      toast.success("Product removed");
      setRemoving(null);
    },
    onError: () => toast.error("We couldn't remove the product. Please try again."),
  });

  function open(target: Product | "new") {
    setForm(target === "new" ? emptyForm : toForm(target));
    setEditing(target);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = readForm(form);
    if (result.error !== undefined) {
      toast.error(result.error);
      return;
    }
    saveProduct.mutate(result.row);
  }

  const set = (key: keyof FormState) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }));
  const total = list.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / MANAGE_PAGE_SIZE));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Manage products</h1>
          <p className="mt-2 text-muted-foreground">
            What customers can find. {list.data ? `${total} in the catalogue.` : ""}
          </p>
        </div>
        <Button onClick={() => open("new")}>
          <Plus aria-hidden="true" />
          Add product
        </Button>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border bg-card shadow-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Cost</TableHead>
              <TableHead className="text-right">Sell for</TableHead>
              <TableHead className="text-right">Margin</TableHead>
              <TableHead className="text-right">Trend</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.isPending ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  Loading…
                </TableCell>
              </TableRow>
            ) : list.isError ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center">
                  We couldn't load the products.{" "}
                  <Button variant="link" onClick={() => void list.refetch()}>
                    Try again
                  </Button>
                </TableCell>
              </TableRow>
            ) : list.data.products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  No products yet. Add the first one.
                </TableCell>
              </TableRow>
            ) : (
              list.data.products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="font-medium">{product.name}</TableCell>
                  <TableCell>{product.category}</TableCell>
                  <TableCell className="text-right">{formatMoney(product.cost_cents)}</TableCell>
                  <TableCell className="text-right">{formatMoney(product.price_cents)}</TableCell>
                  <TableCell className="text-right">
                    {marginPercent(product.cost_cents, product.price_cents)}%
                  </TableCell>
                  <TableCell className="text-right">{product.trend_score}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${product.name}`}
                      onClick={() => open(product)}
                    >
                      <Pencil aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${product.name}`}
                      onClick={() => setRemoving(product)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {pageCount > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {pageCount}
          </span>
          <Button variant="outline" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(next) => !next && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Add product" : "Edit product"}</DialogTitle>
            <DialogDescription>Customers see these details when they search.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="p-name">Name</Label>
              <Input id="p-name" value={form.name} onChange={(e) => set("name")(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-category">Category</Label>
              <Input
                id="p-category"
                value={form.category}
                onChange={(e) => set("category")(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-description">Description</Label>
              <Textarea
                id="p-description"
                rows={3}
                value={form.description}
                onChange={(e) => set("description")(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="p-cost">Cost ($)</Label>
                <Input
                  id="p-cost"
                  inputMode="decimal"
                  value={form.cost}
                  onChange={(e) => set("cost")(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-price">Selling price ($)</Label>
                <Input
                  id="p-price"
                  inputMode="decimal"
                  value={form.price}
                  onChange={(e) => set("price")(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-trend">Trend score (0–100)</Label>
                <Input
                  id="p-trend"
                  inputMode="numeric"
                  value={form.trend}
                  onChange={(e) => set("trend")(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-orders">Monthly orders</Label>
                <Input
                  id="p-orders"
                  inputMode="numeric"
                  value={form.orders}
                  onChange={(e) => set("orders")(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-competition">Competition</Label>
              <Select
                value={form.competition}
                onValueChange={(value) => {
                  if (isCompetition(value)) setForm((prev) => ({ ...prev, competition: value }));
                }}
              >
                <SelectTrigger id="p-competition">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COMPETITION_LEVELS.map((level) => (
                    <SelectItem key={level} value={level}>
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveProduct.isPending}>
                {saveProduct.isPending ? "Saving…" : "Save product"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={removing !== null} onOpenChange={(next) => !next && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Customers will no longer find it, and it disappears from their saved lists. This can't be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              disabled={removeProduct.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (removing) removeProduct.mutate(removing);
              }}
            >
              Remove product
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
