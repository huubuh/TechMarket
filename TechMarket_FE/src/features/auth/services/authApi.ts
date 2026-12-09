import { apiRequest } from '@/services/axiosClient';
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
  VerifyEmailPayload,
} from '../types';

export const authApi = {
  login: (payload: LoginPayload) =>
    apiRequest<AuthResponse>({ url: '/auth/login', method: 'POST', data: payload }),
  googleLogin: (idToken: string) =>
    apiRequest<AuthResponse>({ url: '/auth/google', method: 'POST', data: { idToken } }),
  register: (payload: RegisterPayload) =>
    apiRequest<string>({ url: '/auth/register', method: 'POST', data: payload }),
  forgotPassword: (email: string) =>
    apiRequest<void>({ url: '/auth/forgot-password', method: 'POST', data: { email } }),
  resetPassword: (payload: ResetPasswordPayload) =>
    apiRequest<void>({ url: '/auth/reset-password', method: 'POST', data: payload }),
  verifyEmail: (payload: VerifyEmailPayload) =>
    apiRequest<AuthResponse>({ url: '/auth/verify-email', method: 'POST', data: payload }),
  resendOtp: (email: string) =>
    apiRequest<void>({ url: '/auth/resend-otp', method: 'POST', data: { email } }),
  getProfile: <T>() => apiRequest<T>({ url: '/users/me' }),
  getPublicProfile: <T>(userId: string) => apiRequest<T>({ url: `/users/${userId}` }),
  updateProfile: <T>(payload: unknown) =>
    apiRequest<T>({ url: '/users/me', method: 'PUT', data: payload }),
  changePassword: (oldPassword: string, newPassword: string) =>
    apiRequest<void>({
      url: '/users/me/password',
      method: 'PUT',
      data: { oldPassword, newPassword },
    }),
};
