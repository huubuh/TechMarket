export type ShopResolution = 'activated' | 'suspended' | 'missing' | 'error';

export type ScopeIssue = 'SHOP_MISSING' | 'SHOP_SUSPENDED' | 'SHOP_UNAVAILABLE' | 'INVALID_SCOPE';

export const SCOPE_ISSUE_MESSAGES: Record<ScopeIssue, string> = {
  SHOP_MISSING: 'Bạn chưa có cửa hàng hoạt động để quản lý.',
  SHOP_SUSPENDED: 'Cửa hàng đang bị đình chỉ. Bạn vẫn có thể xử lý các đơn đã nhận.',
  SHOP_UNAVAILABLE: 'Không thể tải cửa hàng đang hoạt động. Vui lòng thử lại.',
  INVALID_SCOPE: 'Phạm vi quản lý không hợp lệ.',
};

export function scopeIssueFromShopResolution(result: Exclude<ShopResolution, 'activated'>): ScopeIssue {
  if (result === 'missing') return 'SHOP_MISSING';
  if (result === 'suspended') return 'SHOP_SUSPENDED';
  return 'SHOP_UNAVAILABLE';
}
