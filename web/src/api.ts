export type User = { id: string; email: string; name: string | null };
export type SessionStatus = 'IDLE' | 'RUNNING' | 'PAUSED' | 'FINISHED';
export type FocusSession = {
  id: string;
  title: string;
  duration: number;
  status: SessionStatus;
  startedAt: string | null;
  pausedAt: string | null;
  pausedMilliseconds: number;
  completedAt: string | null;
  createdAt: string;
  remainingSeconds: number;
};
export type AuthSession = { accessToken: string; user: User };

const base = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('focus-token');
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const text = await response.text();
  const body = text ? (JSON.parse(text) as T & { message?: string }) : null;
  if (!response.ok) throw new ApiError(response.status, body?.message ?? 'Something went wrong');
  return body as T;
}

export const api = {
  register: (data: { name: string; email: string; password: string }) => request<AuthSession>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) => request<AuthSession>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  me: () => request<User>('/auth/me'),
  sessions: () => request<FocusSession[]>('/sessions'),
  active: () => request<FocusSession | null>('/sessions/active'),
  create: (data: { title: string; duration: number }) => request<FocusSession>('/sessions', { method: 'POST', body: JSON.stringify(data) }),
  transition: (id: string, action: 'start' | 'pause' | 'resume' | 'finish') => request<FocusSession>(`/sessions/${id}/${action}`, { method: 'POST' }),
};
