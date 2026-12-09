export interface SellerRequestPayload {
  shopName: string;
  provinceCode: string;
  districtCode: string;
  wardCode: string;
  addressDetail: string;
  description: string;
  contactPhone: string;
}

export interface SellerRequestFiles {
  avatar?: File | null;
}

export interface SellerRequestData extends SellerRequestPayload {
  id: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  userPhone?: string;
  avatarUrl?: string;
  contactPhone: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  previousRequestId?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface ShopData {
  id: string;
  shopName: string;
  avatarUrl?: string;
  contactPhone?: string;
  description?: string;
  bio?: string;
  provinceCode?: string;
  districtCode?: string;
  wardCode?: string;
  addressDetail?: string;
  phone?: string;
  averageRating?: number | null;
  status: 'ACTIVE' | 'SUSPENDED';
  suspensionReason?: string | null;
  suspendedAt?: string | null;
  warningCount?: number;
  lastWarningReason?: string | null;
  lastWarnedAt?: string | null;
  totalReviews?: number;
  totalProducts?: number;
  createdAt?: string;
}

export interface ShopUpdatePayload {
  shopName: string;
  description: string;
  provinceCode: string;
  districtCode: string;
  wardCode: string;
  addressDetail: string;
  contactPhone: string;
}
