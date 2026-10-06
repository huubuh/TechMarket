import type { SellerRequestData } from "@/features/seller/types";
import type { CategorySpecField } from "@/features/listing/types";

export type AdminRole = "USER" | "SELLER" | "ADMIN";
export type ReportStatus = "PENDING" | "RESOLVED" | "DISMISSED";

export interface AdminStats {
  totalUsers: number;
  totalSellers: number;
  totalAdmins: number;
  totalListings: number;
  activeListings: number;
  verifiedUsers: number;
  activeShops?: number;
  newUsers7Days?: number;
  previousNewUsers7Days?: number;
  pendingSellerRequests?: number;
  unresolvedReports?: number;
  nonDraftListings?: number;
  reportedListings?: number;
  approvedSellerRequests?: number;
  reviewedSellerRequests?: number;
  pendingListings?: number | null;
  communityReports?: number | null;
  days?: OverviewPeriod;
  from?: string;
  to?: string;
  dailyActivity?: OverviewDailyActivity[];
  recentActivity?: OverviewRecentActivity[];
}

export type OverviewPeriod = 7 | 30;
export type OverviewSeries = "usersNew" | "listingsNew" | "shopsNew";
export interface OverviewDailyActivity {
  date: string;
  usersNew: number;
  listingsNew: number;
  shopsNew: number;
}
export interface OverviewRecentActivity {
  type:
    | "SELLER_REGISTERED"
    | "SELLER_APPROVED"
    | "SELLER_REJECTED"
    | "REPORT_CREATED";
  id: string;
  actorName: string | null;
  targetName: string | null;
  occurredAt: string;
}

export interface UserAdmin {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string;
  phone: string;
  role: "USER" | "SELLER" | "ADMIN";
  city: string;
  isVerified: boolean;
  provider: string;
  createdAt: string;
}

export type SellerRequestItem = SellerRequestData;

export interface ReportItem {
  id: string;
  reporterId: string;
  reporterFullName: string;
  reporterEmail: string;
  listingId?: string;
  listingTitle?: string;
  sellerId?: string;
  sellerFullName?: string;
  reason: string;
  description: string;
  status: "PENDING" | "RESOLVED" | "DISMISSED";
  createdAt: string;
}

export interface ChannelItem {
  id: string;
  name: string;
  description: string;
  categoryName: string;
}

export interface ForumThreadItem {
  id: string;
  channelName: string;
  authorFullName: string;
  prefix: string;
  title: string;
  viewCount: number;
  commentCount: number;
  createdAt: string;
}

export type AdminAccessState = "checking" | "allowed" | "denied";

export interface CategoryUpsertPayload {
  name: string;
  slug: string;
  parentId: number | null;
  iconUrl: string | null;
  sortOrder?: number;
  specTemplate: {
    fields: CategorySpecField[];
  } | null;
}

export interface CategoryReorderPayload {
  parentId: number | null;
  categoryIds: number[];
}
