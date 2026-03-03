import { getApiBaseUrl } from '@/constants/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_SESSION_KEY = 'lifelog360.auth.session.v1';

export type BackendAuthUser = {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
};

export type BackendAuthSession = {
  user: BackendAuthUser;
  loggedInAt: string;
};

const listeners = new Set<(session: BackendAuthSession | null) => void>();

function emitSession(session: BackendAuthSession | null) {
  listeners.forEach((listener) => listener(session));
}

function mapApiError(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object') {
    const detail = (payload as { detail?: unknown }).detail;
    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }

    const message = (payload as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  return fallback;
}

async function postAuth<T>(path: string, body: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Unable to reach backend API. Ensure backend is running and phone can access your PC IP.');
  }

  let jsonPayload: unknown = null;
  try {
    jsonPayload = await response.json();
  } catch {
    jsonPayload = null;
  }

  if (!response.ok) {
    throw new Error(mapApiError(jsonPayload, 'Authentication failed. Please try again.'));
  }

  const data = (jsonPayload as { data?: T } | null)?.data;
  if (!data) {
    throw new Error('Unexpected auth response from server.');
  }

  return data;
}

export async function getAuthSession(): Promise<BackendAuthSession | null> {
  const raw = await AsyncStorage.getItem(AUTH_SESSION_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as BackendAuthSession;
  } catch {
    await AsyncStorage.removeItem(AUTH_SESSION_KEY);
    return null;
  }
}

export async function saveAuthSession(session: BackendAuthSession): Promise<void> {
  await AsyncStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  emitSession(session);
}

export async function clearAuthSession(): Promise<void> {
  await AsyncStorage.removeItem(AUTH_SESSION_KEY);
  emitSession(null);
}

export function subscribeAuthSession(listener: (session: BackendAuthSession | null) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function loginWithBackend(email: string, password: string): Promise<BackendAuthSession> {
  const user = await postAuth<BackendAuthUser>('/auth/login', {
    email,
    password,
  });

  const session: BackendAuthSession = {
    user,
    loggedInAt: new Date().toISOString(),
  };

  await saveAuthSession(session);
  return session;
}

export async function signupWithBackend(
  fullName: string,
  email: string,
  password: string,
): Promise<BackendAuthSession> {
  const user = await postAuth<BackendAuthUser>('/auth/signup', {
    full_name: fullName,
    email,
    password,
  });

  const session: BackendAuthSession = {
    user,
    loggedInAt: new Date().toISOString(),
  };

  await saveAuthSession(session);
  return session;
}
