export const sellerQueryKeys = {
  shops: (keyword = '', page = 0) => ["seller-shops", keyword, page] as const,
  shop: (id: string) => ["seller-shop", id] as const,
  shopProducts: (shopId: string, isOwner: boolean) =>
    ["seller-shop-products", shopId, isOwner] as const,
  reviews: (id: string, scope: 'PERSONAL' | 'SHOP' = 'SHOP') =>
    ["seller-reviews", id, scope] as const,
  myRequest: (userId: string) => ["seller-request", userId] as const,
  dashboardListings: (userId: string, scope: 'PERSONAL' | 'SHOP') =>
    ["seller-dashboard-listings", userId, scope] as const,
};
