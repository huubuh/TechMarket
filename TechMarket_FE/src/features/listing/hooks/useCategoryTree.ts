import { useQuery } from "@tanstack/react-query";
import { listingApi } from "../services/listingApi";
import { listingQueryKeys } from "../queryKeys";
import type { CategoryOption } from "../types";

export function useCategoryTree() {
  const query = useQuery({
    queryKey: listingQueryKeys.categories,
    queryFn: async () => {
      const response = await listingApi.getCategories<CategoryOption[]>();
      return response.data ?? [];
    },
  });

  return {
    categories: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}
