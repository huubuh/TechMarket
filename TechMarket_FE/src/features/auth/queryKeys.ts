export const authQueryKeys = {
  profile: (userId: string) => ["auth-profile", userId] as const,
  publicProfile: (userId: string) => ["public-profile", userId] as const,
};
