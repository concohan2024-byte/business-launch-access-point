import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { setSaved, type Product } from "@/lib/products-data";

export function useSaveProduct(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ product, saved }: { product: Product; saved: boolean }) =>
      setSaved(userId, product.id, saved),
    onSuccess: (_result, { product, saved }) => {
      toast.success(saved ? `${product.name} saved to your list` : `${product.name} removed from your list`);
    },
    onError: () => toast.error("That didn't work. Please try again."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["saved"] }),
  });
}
