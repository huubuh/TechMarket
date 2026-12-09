import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import { useAuthStore } from "@/features/auth/authStore";
import { useAuthModalStore } from "@/features/auth/authModalStore";
import type { AuthResponse } from "@/features/auth/types";
import { readStoredActiveScope } from "@/features/identity/activeIdentityStorage";

declare module "axios" {
  // Keep this declaration's generic signature aligned with Axios' own augmentation target.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
  interface AxiosRequestConfig<D = any> {
    actorScope?: "PERSONAL" | "SHOP";
  }
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _authUserId?: string;
  _authAccessToken?: string | null;
  _authRefreshToken?: string | null;
}

interface RefreshFlight {
  userId: string;
  refreshToken: string;
  promise: Promise<AuthResponse>;
}

let refreshRequest: RefreshFlight | null = null;

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

function isBackendApiRequest(
  config: Pick<AxiosRequestConfig, "baseURL" | "url">,
): boolean {
  try {
    const currentOrigin =
      typeof window === "undefined" ? undefined : window.location.origin;
    const backendBaseUrl = import.meta.env.VITE_API_BASE_URL ?? currentOrigin;
    if (!backendBaseUrl || !currentOrigin) return false;
    const backendUrl = new URL(backendBaseUrl, currentOrigin);
    const requestBaseUrl = new URL(
      config.baseURL ?? backendBaseUrl,
      currentOrigin,
    );
    const requestUrl = new URL(config.url ?? "", requestBaseUrl);
    return requestUrl.origin === backendUrl.origin;
  } catch {
    return false;
  }
}

function readStoredUserId(): string | undefined {
  try {
    return (
      JSON.parse(localStorage.getItem("user") ?? "null") as {
        id?: string;
      } | null
    )?.id;
  } catch {
    return undefined;
  }
}

function isSameStoredSession(userId: string, refreshToken: string): boolean {
  const auth = useAuthStore.getState();
  return (
    auth.user?.id === userId &&
    auth.refreshToken === refreshToken &&
    readStoredUserId() === userId &&
    localStorage.getItem("refreshToken") === refreshToken
  );
}

function refreshSession(
  userId: string,
  refreshToken: string,
): Promise<AuthResponse> {
  if (refreshRequest) {
    if (
      refreshRequest.userId === userId &&
      refreshRequest.refreshToken === refreshToken
    ) {
      return refreshRequest.promise;
    }
    return refreshRequest.promise
      .catch(() => undefined)
      .then(() => refreshSession(userId, refreshToken));
  }

  const promise = axios
    .post<
      ApiResponse<AuthResponse>
    >(`${import.meta.env.VITE_API_BASE_URL}/auth/refresh`, { refreshToken })
    .then((response) => response.data.data);
  refreshRequest = { userId, refreshToken, promise };
  return promise.finally(() => {
    if (refreshRequest?.promise === promise) refreshRequest = null;
  });
}

function normalizeApiError(error: AxiosError<ApiResponse<unknown>>) {
  const normalizedError = new Error(
    error.response?.data?.message ?? error.message ?? "Đã có lỗi xảy ra",
  ) as Error & { status?: number; code?: string };
  normalizedError.status = error.response?.status;
  normalizedError.code = error.code;
  return normalizedError;
}

axiosClient.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem("accessToken");
  const requestConfig = config as RetryableRequestConfig;
  if (accessToken && isBackendApiRequest(config)) {
    config.headers.set("Authorization", `Bearer ${accessToken}`);
  }
  if (isBackendApiRequest(config)) {
    const userId = readStoredUserId();
    requestConfig._authUserId = userId;
    requestConfig._authAccessToken = accessToken;
    requestConfig._authRefreshToken = localStorage.getItem("refreshToken");
    config.headers.set(
      "X-Actor-Scope",
      config.actorScope ??
        (userId ? readStoredActiveScope(userId) : "PERSONAL"),
    );
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const status = error.response?.status;
    const responseData = error.response?.data;
    const config = error.config as RetryableRequestConfig | undefined;
    const isLegacyAuthenticationError = status === 403 && !responseData;
    const shouldRefresh =
      isBackendApiRequest(config ?? {}) &&
      (status === 401 || isLegacyAuthenticationError);

    if (
      shouldRefresh &&
      config &&
      !config._retry &&
      !config.url?.includes("/auth/refresh")
    ) {
      config._retry = true;
      const requestUserId = config._authUserId;
      const requestRefreshToken = config._authRefreshToken;
      const currentAuth = useAuthStore.getState();

      if (
        !requestUserId ||
        !requestRefreshToken ||
        currentAuth.user?.id !== requestUserId ||
        readStoredUserId() !== requestUserId
      ) {
        // The request belongs to a session that has already changed. Do not revive it.
        return Promise.reject(normalizeApiError(error));
      }

      if (
        currentAuth.refreshToken !== requestRefreshToken ||
        localStorage.getItem("refreshToken") !== requestRefreshToken
      ) {
        const latestAccessToken = localStorage.getItem("accessToken");
        if (
          currentAuth.accessToken &&
          latestAccessToken === currentAuth.accessToken &&
          currentAuth.accessToken !== config._authAccessToken
        ) {
          config.headers.set(
            "Authorization",
            `Bearer ${currentAuth.accessToken}`,
          );
          return axiosClient.request(config);
        }
        return Promise.reject(normalizeApiError(error));
      }

      try {
        const refreshedAuth = await refreshSession(
          requestUserId,
          requestRefreshToken,
        );
        const applied = useAuthStore
          .getState()
          .applyRefreshedAuth(
            refreshedAuth,
            requestUserId,
            requestRefreshToken,
          );
        if (!applied) return Promise.reject(normalizeApiError(error));
        config.headers.set(
          "Authorization",
          `Bearer ${refreshedAuth.accessToken}`,
        );
        return axiosClient.request(config);
      } catch {
        if (isSameStoredSession(requestUserId, requestRefreshToken)) {
          useAuthStore.getState().logout();
          useAuthModalStore.getState().openAuthModal();
          return Promise.reject(
            new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."),
          );
        }
        return Promise.reject(normalizeApiError(error));
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);

export async function apiRequest<T>(
  config: AxiosRequestConfig,
): Promise<ApiResponse<T>> {
  const response = await axiosClient.request<ApiResponse<T>>(config);
  return response.data;
}

export default axiosClient;
