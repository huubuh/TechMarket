import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

interface RefreshedAuth {
  accessToken: string;
  refreshToken: string;
  user: unknown;
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshRequest: Promise<RefreshedAuth> | null = null;

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem('accessToken');
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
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
    const shouldRefresh = status === 401 || isLegacyAuthenticationError;

    if (shouldRefresh && config && !config._retry && !config.url?.includes('/auth/refresh')) {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        config._retry = true;
        try {
          refreshRequest ??= axios
            .post<ApiResponse<RefreshedAuth>>(
              `${import.meta.env.VITE_API_BASE_URL}/auth/refresh`,
              { refreshToken },
            )
            .then((response) => response.data.data)
            .finally(() => {
              refreshRequest = null;
            });

          const refreshedAuth = await refreshRequest;
          localStorage.setItem('accessToken', refreshedAuth.accessToken);
          localStorage.setItem('refreshToken', refreshedAuth.refreshToken);
          localStorage.setItem('user', JSON.stringify(refreshedAuth.user));
          config.headers.set('Authorization', `Bearer ${refreshedAuth.accessToken}`);
          return axiosClient.request(config);
        } catch {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          const redirect = `${window.location.pathname}${window.location.search}`;
          window.location.assign(`/login?redirect=${encodeURIComponent(redirect)}`);
          return Promise.reject(new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'));
        }
      }
    }

    const message = error.response?.data?.message ?? error.message ?? 'Đã có lỗi xảy ra';
    return Promise.reject(new Error(message));
  },
);

export async function apiRequest<T>(config: AxiosRequestConfig): Promise<ApiResponse<T>> {
  const response = await axiosClient.request<ApiResponse<T>>(config);
  return response.data;
}

export default axiosClient;
