export interface CommunityChannel {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  categoryName: string;
  iconUrl: string | null;
  isPinned: boolean;
  postCount: number;
}

export interface LinkedListingSummary {
  id: string;
  title: string;
  price: number | null;
  imageUrl: string | null;
  condition: string | null;
  status: string | null;
  city: string | null;
  categoryName: string | null;
}

export interface CommunityPost {
  id: string;
  channelId: string;
  channelName: string;
  channelSlug?: string;
  authorId: string;
  authorFullName: string;
  authorAvatarUrl: string | null;
  title: string;
  content: string;
  imageUrl: string | null;
  linkedListing: LinkedListingSummary | null;
  viewCount: number;
  likeCount: number;
  isPinned: boolean;
  edited?: boolean;
  isLikedByCurrentUser?: boolean;
  commentCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  parentCommentId: string | null;
  replyToAuthorName: string | null;
  authorId: string;
  authorFullName: string;
  authorAvatarUrl: string | null;
  content: string;
  edited?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CreatePostPayload {
  channelId: string;
  title: string;
  content: string;
  imageUrl: string | null;
  linkedListingId?: string | null;
}

export type CreateThreadPayload = CreatePostPayload;

export type CommunitySort = 'latest' | 'popular';

export const CHANNEL_CATEGORY_OPTIONS = [
  { value: 'BUILD_PC', label: 'Tư vấn cấu hình & Build PC' },
  { value: 'REVIEW', label: 'Đánh giá & So sánh phần cứng' },
  { value: 'TECH_QA', label: 'Hỏi đáp kỹ thuật & Tương thích' },
  { value: 'LAPTOP_GEAR', label: 'Laptop & Gaming Gear' },
  { value: 'TIPS_EXPERIENCE', label: 'Kinh nghiệm & Chia sẻ' },
] as const;
