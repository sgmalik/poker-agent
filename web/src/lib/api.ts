import type {
  EvaluateRequest,
  EvaluateResponse,
  EquityRequest,
  EquityResponse,
  AnalyzeRequest,
  AnalyzeResponse,
  PositionsResponse,
  RangeResponse,
  RangeMatrixResponse,
  QuizStartRequest,
  QuizStartResponse,
  QuizQuestionResponse,
  QuizAnswerRequest,
  QuizAnswerResponse,
  QuizResultsResponse,
  QuizStatsResponse,
  SessionCreate,
  SessionResponse,
  SessionListResponse,
  SessionStatsResponse,
  BankrollResponse,
  HandHistoryCreate,
  HandHistoryResponse,
  HandHistoryListResponse,
  HandHistoryStatsResponse,
  RangesDataResponse,
  QuizBankResponse,
} from './types';

const API_BASE = '/api';

class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new ApiError(response.status, error.detail || 'Request failed');
  }

  return response.json();
}

// Hand evaluation endpoints
export const handsApi = {
  evaluate: (data: EvaluateRequest) =>
    fetchApi<EvaluateResponse>('/hands/evaluate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  equity: (data: EquityRequest) =>
    fetchApi<EquityResponse>('/hands/equity', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  analyze: (data: AnalyzeRequest) =>
    fetchApi<AnalyzeResponse>('/hands/analyze', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Range endpoints
export const rangesApi = {
  getPositions: () => fetchApi<PositionsResponse>('/ranges/positions'),

  getRange: (position: string, action: string) =>
    fetchApi<RangeResponse>(`/ranges/${position}/${action}`),

  getMatrix: (position: string, action: string) =>
    fetchApi<RangeMatrixResponse>(`/ranges/${position}/${action}/matrix`),
};

// Quiz endpoints
export const quizApi = {
  start: (data: QuizStartRequest) =>
    fetchApi<QuizStartResponse>('/quiz/start', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getQuestion: (sessionId: string) =>
    fetchApi<QuizQuestionResponse>(`/quiz/${sessionId}/question`),

  submitAnswer: (sessionId: string, data: QuizAnswerRequest) =>
    fetchApi<QuizAnswerResponse>(`/quiz/${sessionId}/answer`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getResults: (sessionId: string, save = true) =>
    fetchApi<QuizResultsResponse>(`/quiz/${sessionId}/results?save=${save}`),

  cancel: (sessionId: string, save = true) =>
    fetchApi<{ cancelled: boolean; answers_saved: number }>(`/quiz/${sessionId}?save=${save}`, {
      method: 'DELETE',
      keepalive: true, // Ensure request completes even during page navigation
    }),

  getStats: (topic?: string, days = 365) => {
    const params = new URLSearchParams();
    if (topic) params.set('topic', topic);
    params.set('days', String(days));
    return fetchApi<QuizStatsResponse>(`/quiz/stats?${params}`);
  },

  getTopics: () => fetchApi<{ topics: string[] }>('/quiz/topics'),

  getDifficulties: () => fetchApi<{ difficulties: string[] }>('/quiz/difficulties'),
};

// Session endpoints
export const sessionsApi = {
  list: (params?: { days?: number; stake_level?: string; game_type?: string; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.days) searchParams.set('days', String(params.days));
    if (params?.stake_level) searchParams.set('stake_level', params.stake_level);
    if (params?.game_type) searchParams.set('game_type', params.game_type);
    if (params?.limit) searchParams.set('limit', String(params.limit));
    return fetchApi<SessionListResponse>(`/sessions?${searchParams}`);
  },

  get: (id: number) => fetchApi<SessionResponse>(`/sessions/${id}`),

  create: (data: SessionCreate) =>
    fetchApi<SessionResponse>('/sessions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: Partial<SessionCreate>) =>
    fetchApi<SessionResponse>(`/sessions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: number) =>
    fetchApi<{ deleted: boolean }>(`/sessions/${id}`, {
      method: 'DELETE',
    }),

  getStats: (params?: { days?: number; stake_level?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.days) searchParams.set('days', String(params.days));
    if (params?.stake_level) searchParams.set('stake_level', params.stake_level);
    return fetchApi<SessionStatsResponse>(`/sessions/stats?${searchParams}`);
  },

  getBankroll: (days = 365) =>
    fetchApi<BankrollResponse>(`/sessions/bankroll?days=${days}`),
};

// Hand history endpoints
export const historyApi = {
  list: (params?: {
    days?: number;
    tags?: string;
    result?: string;
    position?: string;
    limit?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.days) searchParams.set('days', String(params.days));
    if (params?.tags) searchParams.set('tags', params.tags);
    if (params?.result) searchParams.set('result', params.result);
    if (params?.position) searchParams.set('position', params.position);
    if (params?.limit) searchParams.set('limit', String(params.limit));
    return fetchApi<HandHistoryListResponse>(`/history?${searchParams}`);
  },

  get: (id: number) => fetchApi<HandHistoryResponse>(`/history/${id}`),

  create: (data: HandHistoryCreate) =>
    fetchApi<HandHistoryResponse>('/history', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: Partial<HandHistoryCreate>) =>
    fetchApi<HandHistoryResponse>(`/history/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: number) =>
    fetchApi<{ deleted: boolean }>(`/history/${id}`, {
      method: 'DELETE',
    }),

  getStats: (days = 365) =>
    fetchApi<HandHistoryStatsResponse>(`/history/stats?days=${days}`),

  getTags: () => fetchApi<{ tags: string[] }>('/history/tags'),
};

// Static data endpoints (for offline caching)
export const dataApi = {
  getRanges: () => fetchApi<RangesDataResponse>('/data/ranges'),
  getQuizBank: () => fetchApi<QuizBankResponse>('/data/quiz-bank'),
};

// Health check
export const healthApi = {
  check: () => fetchApi<{ status: string; version: string }>('/health'),
};

export { ApiError };
