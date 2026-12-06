import { clearAuthTokens, getAccessToken, getRefreshToken, saveAuthTokens } from './tokenStorage';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:4000/api/v1';

type RefreshResponse = {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
};

let refreshPromise: Promise<string | null> | null = null;

async function readResponse<T>(response: Response): Promise<T> {
  const responseText = await response.text();

  if (!responseText) {
    return {} as T;
  }

  try {
    return JSON.parse(responseText) as T;
  } catch {
    throw new Error('The server returned an invalid response.');
  }
}

function getErrorMessage(data: unknown, status: number): string {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message: unknown }).message;

    if (Array.isArray(message)) {
      return message.join(', ');
    }

    if (typeof message === 'string') {
      return message;
    }
  }

  return `Server request failed with status ${status}.`;
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const refreshToken = await getRefreshToken();

      if (!refreshToken) {
        await clearAuthTokens();
        return null;
      }

      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        await clearAuthTokens();
        return null;
      }

      const tokens = await readResponse<RefreshResponse>(response);

      if (
        !tokens.accessToken ||
        !tokens.refreshToken ||
        typeof tokens.expiresInSeconds !== 'number'
      ) {
        await clearAuthTokens();
        return null;
      }

      await saveAuthTokens(tokens);

      return tokens.accessToken;
    } catch {
      await clearAuthTokens();
      return null;
    }
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  authenticated = false,
): Promise<T> {
  const makeRequest = async (accessToken?: string | null): Promise<Response> => {
    const headers = new Headers(options.headers);

    headers.set('Accept', 'application/json');

    if (options.body !== undefined && options.body !== null) {
      headers.set('Content-Type', 'application/json');
    }

    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }

    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  };

  let accessToken: string | null = null;

  if (authenticated) {
    accessToken = await getAccessToken();
  }

  let response: Response;

  try {
    response = await makeRequest(accessToken);
  } catch {
    throw new Error(
      'Cannot connect to the hotel server. Check that the backend is running and the API address is correct.',
    );
  }

  if (response.status === 401 && authenticated) {
    const refreshedToken = await refreshAccessToken();

    if (!refreshedToken) {
      throw new Error('Your session has expired. Please sign in again.');
    }

    try {
      response = await makeRequest(refreshedToken);
    } catch {
      throw new Error('Unable to reconnect to the hotel server.');
    }
  }

  const data = await readResponse<T>(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, response.status));
  }

  return data;
}
