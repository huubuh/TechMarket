export const reviewQueryKeys = {
  seller: (sellerId: string, scope: 'PERSONAL' | 'SHOP' = 'SHOP') =>
    ["seller-reviews", sellerId, scope] as const,
  rating: (sellerId: string, scope: 'PERSONAL' | 'SHOP') =>
    ["seller-rating", sellerId, scope] as const,
};
