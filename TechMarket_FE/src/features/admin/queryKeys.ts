export const adminQueryKeys = {
  usersRoot: ["admin", "users"] as const,
  shopsRoot: ["admin", "shops"] as const,
  sellerRequestsRoot: ["admin", "seller-requests"] as const,
  forumThreadsRoot: ["admin", "forum-threads"] as const,
  verifiedRole: (userId: string) => ["admin", "verified-role", userId] as const,
  stats: (days?: 7 | 30) =>
    days === undefined
      ? (["admin", "stats"] as const)
      : (["admin", "stats", days] as const),
  users: (keyword: string) => ["admin", "users", keyword] as const,
  usersFiltered: (params: Record<string, unknown>) =>
    ["admin", "users", "filtered", params] as const,
  shops: (params: Record<string, unknown>) =>
    ["admin", "shops", params] as const,
  sellerRequests: (status: string) =>
    ["admin", "seller-requests", status] as const,
  sellerRequest: (requestId: string) =>
    ["admin", "seller-request", requestId] as const,
  reports: (filter?: string | Record<string, unknown>) =>
    ["admin", "reports", ...(filter ? [filter] : [])] as const,
  reportSummary: () => ["admin", "reports", "summary"] as const,
  refundsRoot: ["admin", "refunds"] as const,
  refunds: (status: string, page: number) => ["admin", "refunds", status, page] as const,
  forumChannels: () => ["admin", "forum-channels"] as const,
  forumThreads: (channelId: string) =>
    ["admin", "forum-threads", channelId] as const,
};
