export type UserRole = 'USER' | 'SELLER' | 'ADMIN';

/**
 * The API normally returns one of the values above.  Keeping this small
 * normalizer at the auth boundary also handles values persisted by an older
 * frontend (for example `admin` or `ROLE_ADMIN`).
 */
export function normalizeUserRole(value: unknown): UserRole | undefined {
  const role = String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, '');

  return role === 'USER' || role === 'SELLER' || role === 'ADMIN' ? role : undefined;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  phone?: string;
  role: UserRole;
  address?: string;
  district?: string;
  ward?: string;
  latitude?: number;
  longitude?: number;
  city?: string;
  isVerified: boolean;
  createdAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  user: User;
}
export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginPayload {
  fullName: string;
  phone: string;
}

export interface ResetPasswordPayload {
  email: string;
  otpCode: string;
  newPassword: string;
}

export interface VerifyEmailPayload {
  email: string;
  otpCode: string;
}
