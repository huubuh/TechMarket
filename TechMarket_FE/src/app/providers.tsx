import { GoogleOAuthProvider } from "@react-oauth/google";
import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { queryClient } from "./queryClient";
import { ChatRealtimeProvider } from "@/features/chat/realtime/ChatRealtimeProvider";
import ConfirmDialogProvider from "@/components/ui/ConfirmDialogProvider";
import { useAuthStore } from "@/features/auth/authStore";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { activeScopeStorageKey, readStoredActiveScope } from "@/features/identity/activeIdentityStorage";

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";

function ActiveIdentitySync() {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const hydrateActiveIdentity = useActiveIdentityStore((state) => state.hydrateActiveIdentity);

  useEffect(() => {
    hydrateActiveIdentity({
      ownerId: userId,
      scope: userId ? readStoredActiveScope(userId) : "PERSONAL",
    });
    if (!userId) return;
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== activeScopeStorageKey(userId)) return;
      hydrateActiveIdentity({
        ownerId: userId,
        scope: event.newValue === "SHOP" ? "SHOP" : "PERSONAL",
      });
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [hydrateActiveIdentity, userId]);

  return null;
}

function AuthVerifiedSync() {
  const setAuth = useAuthStore((state) => state.setAuth);

  useEffect(() => {
    let channel: BroadcastChannel;
    try {
      channel = new BroadcastChannel("techmarket_auth_channel");
    } catch {
      return;
    }
    const handleMessage = (event: MessageEvent) => {
      const message = event.data as { type?: string; response?: unknown } | null;
      if (message?.type !== "AUTH_VERIFIED" || !message.response) return;
      const response = message.response as Parameters<typeof setAuth>[0];
      try {
        const storedUser = JSON.parse(localStorage.getItem("user") ?? "null") as { id?: string } | null;
        if (storedUser?.id !== response.user?.id
          || localStorage.getItem("accessToken") !== response.accessToken
          || localStorage.getItem("refreshToken") !== response.refreshToken) return;
        setAuth(response, { broadcast: false, preserveStoredScope: true });
      } catch {
        // Ignore delayed or malformed notifications when no matching session is stored.
      }
    };
    channel.addEventListener("message", handleMessage);
    return () => {
      channel.removeEventListener("message", handleMessage);
      channel.close();
    };
  }, [setAuth]);

  return null;
}

export default function AppProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <ActiveIdentitySync />
      <AuthVerifiedSync />
      <GoogleOAuthProvider clientId={googleClientId}>
        <ChatRealtimeProvider>
          <ConfirmDialogProvider>{children}</ConfirmDialogProvider>
        </ChatRealtimeProvider>
      </GoogleOAuthProvider>
    </QueryClientProvider>
  );
}
