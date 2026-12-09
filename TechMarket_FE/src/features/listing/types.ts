export interface NearbyListing {
  id: string;
  title: string;
  price: number;
  primaryImageUrl?: string;
  city: string;
  latitude?: number;
  longitude?: number;
}

export interface NearbySearch {
  latitude: number;
  longitude: number;
  radiusKm: number;
}

export interface CategorySpecField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'boolean';
  options?: string[];
  placeholder?: string;
}

export interface CategoryOption {
  id: number;
  name: string;
  slug: string;
  iconUrl?: string;
  sortOrder?: number;
  specTemplate?: { fields?: CategorySpecField[] };
  children?: CategoryOption[];
}

export function flattenCategories(categories: CategoryOption[]): CategoryOption[] {
  return categories.flatMap((category) =>
    category.children?.length
      ? flattenCategories(category.children)
      : [category],
  );
}

export type ListingSpecifications = Record<
  string,
  string | number | boolean | null | undefined
>;
