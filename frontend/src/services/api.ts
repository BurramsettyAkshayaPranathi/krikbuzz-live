import axios from 'axios';
import type {
  AdminOverview,
  AskResponse,
  AuthResponse,
  BallDto,
  ChatMessageDto,
  CompetitionListResponse,
  FeedMatchDetailResponse,
  FeedMatchesResponse,
  LeaderboardResponse,
  MatchDetailDto,
  MatchSummaryDto,
  PredictionBucket,
  PredictionDto,
  User,
} from '../types';

const configuredApi = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '');
const API_BASE = configuredApi || '';

export const WS_BASE = (() => {
  const envWs = (import.meta.env.VITE_WS_URL as string | undefined)?.replace(/\/+$/, '');
  if (envWs) return envWs;
  if (configuredApi) {
    return configuredApi.replace(/^http/i, 'ws');
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}`;
})();

export const TOKEN_STORAGE_KEY = 'krikbuzz_token';
export const USER_STORAGE_KEY = 'krikbuzz_user';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
    if (err.code === 'ERR_NETWORK') return 'Unable to reach the server. Please check your connection.';
  }
  return err instanceof Error ? err.message : fallback;
}

export const authApi = {
  signup: async (email: string, password: string, name: string) =>
    (await api.post<AuthResponse>('/api/auth/signup', { email, password, name })).data,
  login: async (email: string, password: string) =>
    (await api.post<AuthResponse>('/api/auth/login', { email, password })).data,
  me: async () => (await api.get<User>('/api/auth/me')).data,
};

export const matchApi = {
  health: async () => (await api.get<{ status: string }>('/api/health')).data,
  listMatches: async () => (await api.get<{ matches: MatchSummaryDto[] }>('/api/matches')).data.matches,
  getDetail: async (matchId: string) => (await api.get<MatchDetailDto>(`/api/matches/${matchId}`)).data,
  getBallsSince: async (matchId: string, since: number) =>
    (await api.get<{ matchId: string; since: number; lastSeq: number; balls: BallDto[] }>(
      `/api/matches/${matchId}/balls`,
      { params: { since } }
    )).data,
  simulateBall: async (matchId: string) =>
    (await api.post<{ status: string; ball: BallDto }>(`/api/matches/${matchId}/simulate`)).data,
};

export const predictionApi = {
  place: async (matchId: string, innings: number, over: number, bucket: PredictionBucket) =>
    (await api.post<PredictionDto>(`/api/matches/${matchId}/predictions`, { innings, over, bucket })).data,
  getLeaderboard: async (matchId: string) =>
    (await api.get<LeaderboardResponse>(`/api/matches/${matchId}/leaderboard`)).data,
  getMine: async (matchId: string) =>
    (await api.get<PredictionDto[]>(`/api/matches/${matchId}/predictions/me`)).data,
};

export const chatApi = {
  history: async (matchId: string) =>
    (await api.get<{ matchId: string; messages: ChatMessageDto[] }>(`/api/matches/${matchId}/chat`)).data.messages,
  send: async (matchId: string, text: string) =>
    (await api.post<ChatMessageDto>(`/api/matches/${matchId}/chat`, { text })).data,
};

export const askApi = {
  ask: async (matchId: string, question: string) =>
    (await api.post<AskResponse>(`/api/matches/${matchId}/ask`, { question })).data,
};

export const feedApi = {
  matches: async () => (await api.get<FeedMatchesResponse>('/api/feed/matches')).data,
  matchDetail: async (matchId: string) =>
    (await api.get<FeedMatchDetailResponse>(`/api/feed/matches/${encodeURIComponent(matchId)}`)).data,
  competitions: async () => (await api.get<CompetitionListResponse>('/api/feed/competitions')).data,
};

export const adminApi = {
  overview: async () => (await api.get<AdminOverview>('/api/admin/overview')).data,
  control: async (matchId: string, action: 'ball' | 'pause' | 'resume' | 'reset') =>
    (await api.post(`/api/admin/matches/${matchId}/simulator`, { action })).data,
};
