import * as SecureStore from 'expo-secure-store';

const AUTH_TOKENS_KEY = 'grace_hotel_auth_tokens';

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
};

export async function saveAuthTokens(tokens: AuthTokens): Promise<void> {
  if (!tokens.accessToken || !tokens.refreshToken) {
    throw new Error('Valid authentication tokens are required.');
  }

  await SecureStore.setItemAsync(AUTH_TOKENS_KEY, JSON.stringify(tokens));
}

export async function getAuthTokens(): Promise<AuthTokens | null> {
  const storedTokens = await SecureStore.getItemAsync(AUTH_TOKENS_KEY);

  if (!storedTokens) {
    return null;
  }

  try {
    const parsed = JSON.parse(storedTokens) as Partial<AuthTokens>;

    if (
      typeof parsed.accessToken !== 'string' ||
      typeof parsed.refreshToken !== 'string' ||
      typeof parsed.expiresInSeconds !== 'number'
    ) {
      await clearAuthTokens();
      return null;
    }

    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      expiresInSeconds: parsed.expiresInSeconds,
    };
  } catch {
    await clearAuthTokens();
    return null;
  }
}

export async function getAccessToken(): Promise<string | null> {
  const tokens = await getAuthTokens();
  return tokens?.accessToken ?? null;
}

export async function getRefreshToken(): Promise<string | null> {
  const tokens = await getAuthTokens();
  return tokens?.refreshToken ?? null;
}

export async function clearAuthTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(AUTH_TOKENS_KEY);
}
