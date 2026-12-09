export const notificationQueryKeys = {
  all: ["notifications"] as const,
  unreadCount: (userId: string, scope: "PERSONAL" | "SHOP" = "PERSONAL") =>
    ["notifications", "unread-count", userId, scope] as const,
  list: (userId: string, scope: "PERSONAL" | "SHOP" = "PERSONAL") =>
    ["notifications", "list", userId, scope] as const,
};
