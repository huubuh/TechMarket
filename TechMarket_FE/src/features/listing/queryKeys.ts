export const listingQueryKeys = {
  categories: ["listing-categories"] as const,
  lists: ["listings", "list"] as const,
  latest: (limit: number) => ["listings", "list", "latest", limit] as const,
  list: (params: string) => ["listings", "list", params] as const,
  facets: (params: string) => ["listings", "facets", params] as const,
  detail: (id: string) => ["listings", "detail", id] as const,
  nearby: (latitude: number, longitude: number, radiusKm: number) =>
    ["listings", "nearby-shops", latitude, longitude, radiusKm] as const,
  mine: (userId: string, scope: 'PERSONAL' | 'SHOP') =>
    ["seller-dashboard-listings", userId, scope] as const,
};
