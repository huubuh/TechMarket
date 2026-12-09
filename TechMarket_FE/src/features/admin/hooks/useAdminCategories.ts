import { useQuery, useQueryClient } from '@tanstack/react-query';
import { listingApi } from '@/features/listing/services/listingApi';
import { listingQueryKeys } from '@/features/listing/queryKeys';
import type { CategoryOption } from '@/features/listing/types';
import { adminApi } from '../services/adminApi';
import type { CategoryReorderPayload, CategoryUpsertPayload } from '../types';

export function useAdminCategories() {
  const queryClient = useQueryClient();
  const categoriesQuery = useQuery({
    queryKey: listingQueryKeys.categories,
    queryFn: async () => {
      const response = await listingApi.getCategories<CategoryOption[]>();
      if (!response.success) {
        throw new Error(response.message || 'Không thể tải danh mục.');
      }
      return response.data ?? [];
    },
  });

  const saveCategory = async (
    categoryId: number | null,
    payload: CategoryUpsertPayload,
  ) => {
    const response = categoryId === null
      ? await adminApi.createCategory<CategoryOption>(payload)
      : await adminApi.updateCategory<CategoryOption>(categoryId, payload);

    if (!response.success) {
      throw new Error(response.message || 'Không thể lưu danh mục.');
    }

    await queryClient.invalidateQueries({ queryKey: listingQueryKeys.categories });
    return response.data;
  };

  const deleteCategory = async (categoryId: number) => {
    const response = await adminApi.deleteCategory(categoryId);
    if (!response.success) {
      throw new Error(response.message || 'Không thể xóa danh mục.');
    }
    await queryClient.invalidateQueries({ queryKey: listingQueryKeys.categories });
  };

  const reorderCategories = async (
    payload: CategoryReorderPayload,
    nextCategories: CategoryOption[],
  ) => {
    const previousCategories = queryClient.getQueryData<CategoryOption[]>(listingQueryKeys.categories);
    queryClient.setQueryData(listingQueryKeys.categories, nextCategories);

    try {
      const response = await adminApi.reorderCategories(payload);
      if (!response.success) {
        throw new Error(response.message || 'Không thể cập nhật thứ tự danh mục.');
      }
      await queryClient.invalidateQueries({ queryKey: listingQueryKeys.categories });
    } catch (reorderError) {
      queryClient.setQueryData(listingQueryKeys.categories, previousCategories);
      try {
        await queryClient.refetchQueries({ queryKey: listingQueryKeys.categories });
      } catch {
        // Giữ lại dữ liệu đã rollback nếu lần refetch cũng gặp lỗi mạng.
      }
      throw reorderError;
    }
  };

  return {
    categories: categoriesQuery.data ?? [],
    loading: categoriesQuery.isPending,
    error: categoriesQuery.error,
    refetch: categoriesQuery.refetch,
    saveCategory,
    deleteCategory,
    reorderCategories,
  };
}
