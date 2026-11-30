import type { SellerRequestData } from "@/features/shop/types";
import type { CategorySpecField } from "@/features/listing/types";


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
  pendingListings?: number;
  days?: OverviewPeriod;
  from?: string;
  to?: string;
  dailyActivity?: OverviewDailyActivity[];
  recentActivity?: OverviewRecentActivity[];
}

export interface AdminAiBreakdownItem {
  code: string;
  label: string;
  count: number;
}

export interface AdminAiStats {
  totalConversations: number;
  conversationsWithBuild: number;
  totalUserPrompts: number;
  uniqueAiUsers: number;
  averageBudget: number;
  totalSavedBuilds: number;
  uniqueBuildOwners: number;
  totalVisionAnalyses: number;
  succeededVisionAnalyses: number;
  failedVisionAnalyses: number;
  autoApprovedListings: number;
  adminReviewedListings: number;
  pendingModerationListings: number;
  purposeBreakdown: AdminAiBreakdownItem[];
  budgetRanges: AdminAiBreakdownItem[];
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

export type UserLockDuration = "7_DAYS" | "30_DAYS" | "PERMANENT";

export interface UserAdmin {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  phone?: string | null;
  role: "USER" | "SELLER" | "ADMIN";
  city?: string | null;
  district?: string | null;
  ward?: string | null;
  address?: string | null;
  fullAddress?: string | null;
  isVerified: boolean;
  isLocked?: boolean;
  currentlyLocked?: boolean;
  lockedUntil?: string | null;
  lockReason?: string | null;
  lockedAt?: string | null;
  hasShop?: boolean;
  shopName?: string | null;
  provider: string;
  createdAt: string;
  lastSeenAt?: string | null;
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
  description: string | null;
  categoryName: string;
  iconUrl?: string | null;
  isPinned?: boolean;
  postCount?: number;
}

export interface ForumThreadItem {
  id: string;
  channelId?: string;
  channelName: string;
  authorFullName: string;
  title: string;
  viewCount: number;
  likeCount?: number;
  commentCount: number;
  isPinned?: boolean;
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
