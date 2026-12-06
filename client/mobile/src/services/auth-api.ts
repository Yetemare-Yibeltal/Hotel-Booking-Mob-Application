import { apiRequest } from './apiClient';
import { clearAuthTokens, getRefreshToken, saveAuthTokens } from './tokenStorage';

export type PreferredLanguage = 'EN' | 'AM';

export type AuthUser = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  preferredLanguage: PreferredLanguage;
  roles: string[];
};

export type AuthProfile = AuthUser & {
  emailVerified: boolean;
  phoneVerified: boolean;
  hotels: {
    role: string;
    hotel: {
      id: string;
      slug: string;
      name: string;
      nameAm?: string | null;
    };
  }[];
};

export type RegisterInput = {
  fullName: string;
  email?: string;
  phone?: string;
  password: string;
  preferredLanguage?: PreferredLanguage;
};

export type LoginInput = {
  identifier: string;
  password: string;
};

type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: AuthUser;
};

export async function register(input: RegisterInput): Promise<AuthUser> {
  const response = await apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  await saveAuthTokens({
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    expiresInSeconds: response.expiresInSeconds,
  });

  return response.user;
}

export async function login(input: LoginInput): Promise<AuthUser> {
  const response = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  await saveAuthTokens({
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    expiresInSeconds: response.expiresInSeconds,
  });

  return response.user;
}

export async function getCurrentUser(): Promise<AuthProfile> {
  return apiRequest<AuthProfile>('/auth/me', { method: 'GET' }, true);
}

export async function logout(): Promise<void> {
  const refreshToken = await getRefreshToken();

  try {
    if (refreshToken) {
      await apiRequest<{ success: boolean }>('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
    }
  } finally {
    await clearAuthTokens();
  }
}
