export interface CategoryGroupItem {
  id: string;
  name: string;
  orderIndex: number;
}

export interface ProductSection<T> {
  id: string;
  title: string;
  products: T[];
}

/**
 * Agrupa produtos por categoria respeitando `orderIndex`.
 * Categorias sem produtos são ocultadas e itens sem categoria vão para "Outros".
 * Retorna `hasCategories: false` quando não há nenhuma categoria com produtos
 * (mantendo o layout clássico da vitrine).
 */
export function buildCategorySections<
  T extends { categoryId?: string | null },
>(
  categories: CategoryGroupItem[] | undefined | null,
  products: T[]
): {
  hasCategories: boolean;
  sections: ProductSection<T>[];
} {
  const sortedCategories = [...(categories ?? [])].sort(
    (a, b) => a.orderIndex - b.orderIndex
  );

  if (sortedCategories.length === 0 || products.length === 0) {
    return { hasCategories: false, sections: [] };
  }

  const knownCategoryIds = new Set(sortedCategories.map((c) => c.id));
  const byCategory = new Map<string, T[]>();
  const uncategorized: T[] = [];

  for (const product of products) {
    if (product.categoryId && knownCategoryIds.has(product.categoryId)) {
      const list = byCategory.get(product.categoryId);
      if (list) list.push(product);
      else byCategory.set(product.categoryId, [product]);
    } else {
      uncategorized.push(product);
    }
  }

  const sections: ProductSection<T>[] = [];
  for (const cat of sortedCategories) {
    const items = byCategory.get(cat.id);
    if (items && items.length > 0) {
      sections.push({
        id: cat.id,
        title: cat.name,
        products: items,
      });
    }
  }

  if (sections.length === 0) {
    return { hasCategories: false, sections: [] };
  }

  if (uncategorized.length > 0) {
    sections.push({
      id: 'OTHER',
      title: 'Outros',
      products: uncategorized,
    });
  }

  return { hasCategories: true, sections };
}
