import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { cleanSearchTerm } from "@/lib/product-math";

export type Product = Tables<"products">;
export type Competition = Product["competition"];

export const PAGE_SIZE = 12;
export const COMPETITION_LEVELS: Competition[] = ["low", "medium", "high"];
export const SORTS = {
  trending: "Most trending",
  orders: "Most orders",
  cost: "Lowest cost",
  newest: "Newest",
} as const;
export type SortKey = keyof typeof SORTS;

export function isSortKey(value: string | undefined): value is SortKey {
  return value !== undefined && value in SORTS;
}
export function isCompetition(value: string | undefined): value is Competition {
  return COMPETITION_LEVELS.some((level) => level === value);
}

export interface ProductFilters {
  q: string;
  category: string | null;
  competition: Competition | null;
  sort: SortKey;
  page: number;
}

async function fetchProducts(filters: ProductFilters) {
  let query = supabase.from("products").select("*", { count: "exact" });

  const term = cleanSearchTerm(filters.q);
  if (term) {
    query = query.or(
      `name.ilike.%${term}%,description.ilike.%${term}%,category.ilike.%${term}%`,
    );
  }
  if (filters.category) query = query.eq("category", filters.category);
  if (filters.competition) query = query.eq("competition", filters.competition);

  if (filters.sort === "orders") query = query.order("monthly_orders", { ascending: false });
  else if (filters.sort === "cost") query = query.order("cost_cents", { ascending: true });
  else if (filters.sort === "newest") query = query.order("created_at", { ascending: false });
  else query = query.order("trend_score", { ascending: false });
  query = query.order("id", { ascending: true });

  const from = (Math.max(1, filters.page) - 1) * PAGE_SIZE;
  const { data, error, count } = await query.range(from, from + PAGE_SIZE - 1);
  if (error) {
    // Asking for a page past the last one is an empty page, not a failure.
    if (error.code === "PGRST103") return { products: [] as Product[], total: 0 };
    throw new Error(error.message);
  }
  return { products: data, total: count ?? data.length };
}

export const productsQuery = (filters: ProductFilters) =>
  queryOptions({
    queryKey: ["products", "search", filters],
    queryFn: () => fetchProducts(filters),
    placeholderData: (previous) => previous,
  });

export const categoriesQuery = () =>
  queryOptions({
    queryKey: ["products", "categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("category").order("category");
      if (error) throw new Error(error.message);
      return [...new Set(data.map((row) => row.category))];
    },
  });

export const savedIdsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["saved", "ids", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("saved_products")
        .select("product_id")
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
      return data.map((row) => row.product_id);
    },
  });

export const savedProductsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["saved", "products", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("saved_products")
        .select("created_at, products(*)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data.flatMap((row) => (row.products ? [row.products] : []));
    },
  });

export async function setSaved(userId: string, productId: string, saved: boolean) {
  const result = saved
    ? await supabase.from("saved_products").insert({ user_id: userId, product_id: productId })
    : await supabase
        .from("saved_products")
        .delete()
        .eq("user_id", userId)
        .eq("product_id", productId);
  if (result.error) throw new Error(result.error.message);
}

export const rolesQuery = (userId: string) =>
  queryOptions({
    queryKey: ["roles", userId],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
      if (error) throw new Error(error.message);
      return data.map((row) => row.role);
    },
  });

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, store_name")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ?? { display_name: "", store_name: "" };
    },
  });
