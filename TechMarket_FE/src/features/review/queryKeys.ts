export const reviewQueryKeys = {
  seller: (sellerId: string, scope: 'PERSONAL' | 'SHOP' = 'SHOP') =>
    ["seller-reviews", sellerId, scope] as const,
};
