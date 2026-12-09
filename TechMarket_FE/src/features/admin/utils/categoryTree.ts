import type { CategoryOption } from '@/features/listing/types';

export interface FlatCategoryOption {
  category: CategoryOption;
  depth: number;
}

export interface CategoryReorderResult {
  categories: CategoryOption[];
  parentId: number | null;
  categoryIds: number[];
}

export function flattenCategoryTree(
  categories: CategoryOption[],
  depth = 0,
): FlatCategoryOption[] {
  return categories.flatMap((category) => [
    { category, depth },
    ...(category.children?.length
      ? flattenCategoryTree(category.children, depth + 1)
      : []),
  ]);
}

export function collectDescendantIds(category: CategoryOption): Set<number> {
  const ids = new Set<number>();
  for (const child of category.children ?? []) {
    ids.add(child.id);
    for (const descendantId of collectDescendantIds(child)) {
      ids.add(descendantId);
    }
  }
  return ids;
}

export function collectCategoryKeys(categories: CategoryOption[]): string[] {
  return categories.flatMap((category) => [
    String(category.id),
    ...(category.children?.length ? collectCategoryKeys(category.children) : []),
  ]);
}

function reorderSiblingLevel(
  categories: CategoryOption[],
  parentId: number | null,
  draggedId: number,
  targetId: number,
  dropPosition: -1 | 1,
): { categories: CategoryOption[]; parentId: number | null; categoryIds: number[] } | null {
  const draggedIndex = categories.findIndex((category) => category.id === draggedId);
  const targetIndex = categories.findIndex((category) => category.id === targetId);

  if (draggedIndex >= 0 && targetIndex >= 0) {
    const withoutDragged = categories.filter((category) => category.id !== draggedId);
    const targetIndexAfterRemoval = withoutDragged.findIndex((category) => category.id === targetId);
    const insertionIndex = dropPosition === -1
      ? targetIndexAfterRemoval
      : targetIndexAfterRemoval + 1;
    const reordered = [...withoutDragged];
    reordered.splice(insertionIndex, 0, categories[draggedIndex]);

    const changed = reordered.some((category, index) => category.id !== categories[index]?.id);
    return changed
      ? { categories: reordered, parentId, categoryIds: reordered.map((category) => category.id) }
      : null;
  }

  return null;
}

export function reorderCategoryTree(
  categories: CategoryOption[],
  draggedId: number,
  targetId: number,
  dropPosition: -1 | 1,
): CategoryReorderResult | null {
  if (draggedId === targetId) return null;

  const reorderAtLevel = (
    nodes: CategoryOption[],
    parentId: number | null,
  ): CategoryReorderResult | null => {
    const result = reorderSiblingLevel(nodes, parentId, draggedId, targetId, dropPosition);
    if (result) return result;

    for (const node of nodes) {
      if (!node.children?.length) continue;

      const childResult = reorderAtLevel(node.children, node.id);
      if (!childResult) continue;

      return {
        categories: nodes.map((current) =>
          current.id === node.id
            ? { ...current, children: childResult.categories }
            : current,
        ),
        parentId: childResult.parentId,
        categoryIds: childResult.categoryIds,
      };
    }

    return null;
  };

  return reorderAtLevel(categories, null);
}

export function slugifyCategoryName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}
