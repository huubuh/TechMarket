export const notificationQueryKeys = {
  all: ["notifications"] as const,
  unreadCount: (userId: string) => ["notifications", "unread-count", userId] as const,
  list: (userId: string) => ["notifications", "list", userId] as const,
};
