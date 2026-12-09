export const shopQueryKeys = {
  shops: (keyword = '', page = 0) => ["seller-shops", keyword, page] as const,
  shopSuggestions: (provinceCount: number) => ["seller-shop-suggestions", provinceCount] as const,
  shop: (id: string) => ["seller-shop", id] as const,
  shopProducts: (shopId: string, isOwner: boolean) =>
    ["seller-shop-products", shopId, isOwner] as const,
  myRequest: (userId: string) => ["seller-request", userId] as const,
};
