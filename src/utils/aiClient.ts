import { LearningLevel, ModuleId, QuizQuestion } from '../data/fincapData';
import { ScamAnalysis } from './safetyGuardrails';

export interface TutorSourceLink {
  title: string;
  url: string;
}

export interface StructuredTutorResponse {
  oneLineAnswer: string;
  simpleExplanation: string;
  exampleWithNumbers: string;
  rememberTakeaway: string;
  followUpQuestion: string;
  isGuardrailRefusal?: boolean;
  sources?: TutorSourceLink[];
}

export interface LiveNewsItem {
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
}

export interface ExplainResultResponse {
  summary: string;
  observations: string[];
}

export interface AiHealthStatus {
  ok: boolean;
  aiConfigured: boolean;
  model: string;
}

export class AiApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new AiApiError(
      data?.message || `Request failed with status ${res.status}`,
      data?.error || 'API_ERROR',
      res.status,
    );
  }
  return data as T;
}

export async function fetchAiHealth(): Promise<AiHealthStatus> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) {
      return { ok: false, aiConfigured: false, model: 'gemini-2.5-flash' };
    }
    return (await res.json()) as AiHealthStatus;
  } catch {
    return { ok: false, aiConfigured: false, model: 'gemini-2.5-flash' };
  }
}

export function requestTutorAnswer(params: {
  message: string;
  level: LearningLevel;
  lessonContext: ModuleId | string;
  liveSearch?: boolean;
}): Promise<StructuredTutorResponse> {
  return postJson<StructuredTutorResponse>('/api/tutor', params);
}

export async function fetchLiveFinanceNews(
  refresh = false,
): Promise<{ items: LiveNewsItem[]; updatedAt: string }> {
  const res = await fetch(`/api/live-news${refresh ? '?refresh=1' : ''}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new AiApiError(
      data?.message || `Failed to load live news (${res.status})`,
      data?.error || 'NEWS_ERROR',
      res.status,
    );
  }
  return data as { items: LiveNewsItem[]; updatedAt: string };
}

export function requestScamAnalysis(text: string): Promise<ScamAnalysis> {
  return postJson<ScamAnalysis>('/api/scam-check', { text });
}

export function requestResultExplanation(
  tool: 'interest' | 'emi' | 'budget',
  numbers: Record<string, unknown>,
): Promise<ExplainResultResponse> {
  return postJson<ExplainResultResponse>('/api/explain-result', { tool, numbers });
}

export function requestGeneratedQuiz(params: {
  moduleId: ModuleId;
  moduleTitle: string;
  moduleSubtitle: string;
  lessonTitles: string[];
  level?: LearningLevel;
  count?: number;
}): Promise<{ questions: QuizQuestion[] }> {
  return postJson<{ questions: QuizQuestion[] }>('/api/generate-quiz', params);
}
