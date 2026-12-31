import type {
  ContestItem,
  DashboardStatsResponse,
  ExecutionSummary,
  HealthResponse,
  LanguageKey,
  LeaderboardEntry,
  ProblemDetail,
  ProblemSummary,
  SubmissionRecord,
  UserProfile,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/+$/, '');

interface AuthHeaderContext {
  idToken?: string | null;
  demoUser?: { uid: string; email: string; displayName: string } | null;
}

let authContextGetter: () => Promise<AuthHeaderContext> = async () => ({});

export const registerApiAuthGetter = (getter: () => Promise<AuthHeaderContext>) => {
  authContextGetter = getter;
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const authCtx = await authContextGetter();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (authCtx.idToken) {
    headers.Authorization = `Bearer ${authCtx.idToken}`;
  } else if (authCtx.demoUser) {
    headers['X-Demo-User-Id'] = authCtx.demoUser.uid;
    headers['X-Demo-User-Email'] = authCtx.demoUser.email;
    headers['X-Demo-User-Name'] = authCtx.demoUser.displayName;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string; error?: string };
      message = body.message || body.error || message;
    } catch {
      // Ignore parse error
    }
    throw new ApiError(res.status, message);
  }

  return (await res.json()) as T;
}

export const api = {
  getHealth: () => request<HealthResponse>('/health'),

  getProblems: (params?: { search?: string; difficulty?: string; topic?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.difficulty && params.difficulty !== 'All') qs.set('difficulty', params.difficulty);
    if (params?.topic && params.topic !== 'All') qs.set('topic', params.topic);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ total: number; problems: ProblemSummary[] }>(`/problems${suffix}`);
  },

  getProblem: (slug: string) =>
    request<{ problem: ProblemDetail }>(`/problems/${encodeURIComponent(slug)}`),

  runCode: (payload: {
    problemSlug: string;
    language: LanguageKey;
    code: string;
    customInput?: string;
  }) =>
    request<ExecutionSummary>('/execute/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitCode: (payload: {
    problemSlug: string;
    language: LanguageKey;
    code: string;
  }) =>
    request<ExecutionSummary>('/execute/submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getSubmissions: (params?: { problemSlug?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.problemSlug) qs.set('problemSlug', params.problemSlug);
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ submissions: SubmissionRecord[] }>(`/submissions${suffix}`);
  },

  getDashboardStats: () => request<DashboardStatsResponse>('/submissions/stats'),

  getLeaderboard: (search?: string) => {
    const suffix = search ? `?search=${encodeURIComponent(search)}` : '';
    return request<{ entries: LeaderboardEntry[]; isSampleData: boolean }>(
      `/leaderboard${suffix}`,
    );
  },

  getContests: () => request<{ contests: ContestItem[] }>('/contests'),

  getMyProfile: () => request<{ profile: UserProfile }>('/users/me'),

  updateMyProfile: (payload: {
    displayName?: string;
    bio?: string;
    country?: string;
    github?: string;
  }) =>
    request<{ profile: UserProfile }>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  toggleBookmark: (problemSlug: string) =>
    request<{ bookmarked: boolean; bookmarkedProblemSlugs: string[] }>('/users/me/bookmarks', {
      method: 'POST',
      body: JSON.stringify({ problemSlug }),
    }),
};
