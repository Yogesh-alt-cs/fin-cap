import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Globe,
  HelpCircle,
  History,
  Loader2,
  MessageSquarePlus,
  Newspaper,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { LearningLevel, ModuleId } from '../data/fincapData';
import {
  AiHealthStatus,
  fetchLiveFinanceNews,
  LiveNewsItem,
  requestTutorAnswer,
  StructuredTutorResponse,
} from '../utils/aiClient';
import { detectSensitiveData } from '../utils/safetyGuardrails';

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  structured?: StructuredTutorResponse;
  timestamp: string;
}

export interface TutorChatSession {
  id: string;
  title: string;
  messages: TutorMessage[];
  updatedAt: string;
}

const STARTER_QUESTIONS = [
  'Latest RBI & UPI updates in India today',
  'Recent digital payment scam alerts in India',
  'What is compound interest?',
  'Is paying only the minimum due bad?',
];

export const AiTutorView: React.FC<{
  level: LearningLevel;
  activeModule: ModuleId;
  aiHealth: AiHealthStatus;
  messages: TutorMessage[];
  sessions?: TutorChatSession[];
  onAddMessages: (newMsgs: TutorMessage[]) => void;
  onNewChat?: () => void;
  onClearChat?: () => void;
  onLoadSession?: (sessionId: string) => void;
  onDeleteSession?: (sessionId: string) => void;
  onLaunchQuiz: (modId: ModuleId) => void;
}> = ({
  level,
  activeModule,
  aiHealth,
  messages,
  sessions = [],
  onAddMessages,
  onNewChat,
  onClearChat,
  onLoadSession,
  onDeleteSession,
  onLaunchQuiz,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [liveSearch, setLiveSearch] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [blockedWarning, setBlockedWarning] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [newsItems, setNewsItems] = useState<LiveNewsItem[]>([]);
  const [newsUpdatedAt, setNewsUpdatedAt] = useState<string | null>(null);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);

  const loadNews = async (refresh = false) => {
    if (!aiHealth.aiConfigured) return;
    setNewsLoading(true);
    setNewsError(null);
    try {
      const data = await fetchLiveFinanceNews(refresh);
      setNewsItems(data.items ?? []);
      setNewsUpdatedAt(data.updatedAt ?? null);
    } catch (err) {
      setNewsError(err instanceof Error ? err.message : 'Unable to load live news.');
    } finally {
      setNewsLoading(false);
    }
  };

  useEffect(() => {
    if (aiHealth.aiConfigured) {
      void loadNews(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiHealth.aiConfigured]);

  const sendPrompt = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const check = detectSensitiveData(trimmed);
    if (check.blocked) {
      setBlockedWarning(check.reason ?? 'Blocked: remove real OTP, PIN, or card details.');
      return;
    }

    setBlockedWarning(null);
    setApiError(null);
    setLoading(true);

    const userTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: userTimestamp,
    };

    try {
      const structured = await requestTutorAnswer({
        message: trimmed,
        level,
        lessonContext: activeModule,
        liveSearch,
      });

      const botMsg: TutorMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: structured.oneLineAnswer,
        structured,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      onAddMessages([userMsg, botMsg]);
      setInput('');
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Unable to reach Gemini API. Make sure GEMINI_API_KEY is set in .env.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
            GEMINI AI TUTOR // LEVEL: {level.toUpperCase()}
          </p>
          <h1 className="font-dot text-2xl font-bold sm:text-3xl">ASK ANY MONEY QUESTION</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLiveSearch((v) => !v)}
            aria-pressed={liveSearch}
            className={`font-mono-tech inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
              liveSearch
                ? 'border-[var(--trust-blue)] bg-[var(--trust-blue)]/10 text-[var(--trust-blue)]'
                : 'border-[var(--md-sys-color-outline-variant)] text-[var(--md-sys-color-on-surface-variant)]'
            }`}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            {liveSearch ? 'LIVE WEB + LINKS: ON' : 'LIVE WEB: OFF'}
          </button>

          <span
            className={`font-mono-tech rounded-full border px-3 py-1 text-[11px] font-bold ${
              aiHealth.aiConfigured
                ? 'border-[var(--safe-color)] bg-[var(--safe-container)] text-[var(--on-safe-container)]'
                : 'border-[var(--warn-color)] bg-[var(--warn-container)] text-[var(--on-warn-container)]'
            }`}
          >
            {aiHealth.aiConfigured ? `LIVE // ${aiHealth.model}` : 'SET OPENROUTER_API_KEY IN .ENV'}
          </span>
        </div>
      </div>

      {/* Chat Controls: New Chat, Clear Chat, Saved Local History */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => onNewChat?.()}
            className="m3-btn m3-btn-primary !min-h-[34px] !px-3.5 !py-1 text-xs"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            New Chat
          </button>
          <button
            type="button"
            disabled={loading || messages.length === 0}
            onClick={() => onClearChat?.()}
            className="m3-btn m3-btn-tonal !min-h-[34px] !px-3.5 !py-1 text-xs text-[var(--danger-color)]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Chat
          </button>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="m3-btn m3-btn-outlined !min-h-[34px] !px-3.5 !py-1 text-xs"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            Saved History ({sessions.length})
          </button>
        </div>

        <span className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
          AUTO-SAVED IN BROWSER STORAGE
        </span>
      </div>

      {showHistory && (
        <section className="m3-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-dot text-sm font-bold">LOCAL BROWSER CHAT HISTORY</h2>
            <span className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
              {sessions.length} SAVED
            </span>
          </div>
          {sessions.length === 0 ? (
            <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
              No archived chats yet. Click &ldquo;New Chat&rdquo; after a conversation to save it here.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="m3-tonal-card p-3 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onLoadSession?.(s.id);
                      setShowHistory(false);
                    }}
                    className="min-w-0 flex-1 text-left cursor-pointer hover:underline"
                  >
                    <div className="text-xs font-bold truncate">{s.title}</div>
                    <div className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                      {s.messages.length} msgs · {s.updatedAt}
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete saved chat ${s.title}`}
                    onClick={() => onDeleteSession?.(s.id)}
                    className="text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--danger-color)] cursor-pointer p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Live Finance News & Events Strip */}
      <section className="m3-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-[var(--nothing-red)]" aria-hidden="true" />
            <h2 className="font-dot text-base font-bold">LIVE RBI, UPI &amp; FINANCE NEWS</h2>
            {newsUpdatedAt && (
              <span className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                UPDATED {newsUpdatedAt}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={newsLoading || !aiHealth.aiConfigured}
            onClick={() => void loadNews(true)}
            className="m3-btn m3-btn-tonal !min-h-[32px] !px-3 !py-1 text-[11px]"
          >
            {newsLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Refresh Live News
          </button>
        </div>

        {newsError && (
          <p className="text-xs text-[var(--warn-color)]">{newsError}</p>
        )}

        {newsLoading && newsItems.length === 0 ? (
          <div className="flex items-center gap-2 text-xs text-[var(--md-sys-color-on-surface-variant)] py-2">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--nothing-red)]" />
            Fetching live finance events &amp; official links...
          </div>
        ) : newsItems.length > 0 ? (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {newsItems.map((item, idx) => (
              <div
                key={`${item.url}-${idx}`}
                className="m3-tonal-card p-3.5 flex flex-col justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                    <span className="truncate">{item.source}</span>
                    <span className="shrink-0">{item.publishedAt}</span>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-start gap-1 text-xs font-bold text-[var(--trust-blue)] hover:underline leading-snug"
                  >
                    <span>{item.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 mt-0.5" aria-hidden="true" />
                  </a>
                  <p className="text-[11px] leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                    {item.summary}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="m3-btn m3-btn-outlined !min-h-[28px] !px-2.5 !py-0.5 text-[10px]"
                  >
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    Read Source
                  </a>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      sendPrompt(`Explain this news simply and what it means for me: ${item.title}`)
                    }
                    className="m3-btn m3-btn-tonal !min-h-[28px] !px-2.5 !py-0.5 text-[10px]"
                  >
                    <Sparkles className="h-3 w-3 text-[var(--nothing-red)]" aria-hidden="true" />
                    Ask AI
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
            Click &ldquo;Refresh Live News&rdquo; to fetch today&rsquo;s latest RBI, UPI, and financial updates with source links.
          </p>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        {STARTER_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => sendPrompt(q)}
            className="m3-btn m3-btn-tonal !min-h-[36px] !px-3.5 !py-1.5 text-xs"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[var(--nothing-red)]" aria-hidden="true" />
            {q}
          </button>
        ))}
      </div>

      <div className="m3-card p-4 sm:p-6 space-y-4">
        <div className="max-h-[52dvh] overflow-y-auto space-y-4 pr-1">
          {messages.length === 0 ? (
            <div className="m3-tonal-card p-6 text-center space-y-2">
              <Sparkles className="mx-auto h-6 w-6 text-[var(--nothing-red)]" aria-hidden="true" />
              <p className="font-bold">Gemini Tutor Ready</p>
              <p className="mx-auto max-w-md text-sm text-[var(--md-sys-color-on-surface-variant)]">
                Ask any money question below. Answers are generated live by Gemini with a one-line
                summary, simple explanation, a ₹ example, and a key takeaway.
              </p>
            </div>
          ) : (
            messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-3xl rounded-br-md bg-[var(--md-sys-color-on-surface)] px-4 py-3 text-sm text-[var(--md-sys-color-surface)]">
                    <p>{msg.text}</p>
                    <div className="mt-1 text-right font-mono-tech text-[10px] opacity-65">
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex justify-start">
                  <div className="w-full max-w-2xl rounded-3xl rounded-bl-md border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4 sm:p-5 space-y-3">
                    {msg.structured ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tech inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--nothing-red)]">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            GEMINI TUTOR
                          </span>
                          <span className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                            {msg.timestamp}
                          </span>
                        </div>

                        <p className="text-base font-bold leading-snug">
                          {msg.structured.oneLineAnswer}
                        </p>
                        <p className="text-sm leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                          {msg.structured.simpleExplanation}
                        </p>

                        <div className="rounded-2xl bg-[var(--md-sys-color-surface-container)] p-3 text-xs sm:text-sm">
                          <strong className="font-mono-tech uppercase text-[10px] tracking-wider block mb-0.5">
                            ₹ EXAMPLE
                          </strong>
                          {msg.structured.exampleWithNumbers}
                        </div>

                        <div className="rounded-2xl border border-dotted border-[var(--md-sys-color-outline)] p-3 text-xs sm:text-sm">
                          <strong className="text-[var(--nothing-red)]">Remember: </strong>
                          {msg.structured.rememberTakeaway}
                        </div>

                        <p className="text-xs italic text-[var(--md-sys-color-on-surface-variant)]">
                          {msg.structured.followUpQuestion}
                        </p>

                        {msg.structured.sources && msg.structured.sources.length > 0 && (
                          <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] p-3 space-y-1.5">
                            <div className="flex items-center gap-1.5 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--trust-blue)]">
                              <Globe className="h-3 w-3" aria-hidden="true" />
                              LIVE SOURCES &amp; LINKS TO CHECK
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.structured.sources.map((src, sIdx) => (
                                <a
                                  key={`${src.url}-${sIdx}`}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--trust-blue)] hover:underline max-w-full"
                                >
                                  <span className="truncate max-w-[220px]">{src.title}</span>
                                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              sendPrompt(`Explain simpler: ${msg.structured?.oneLineAnswer}`)
                            }
                            className="m3-btn m3-btn-tonal !min-h-[34px] !px-3 text-xs"
                          >
                            Explain simpler
                          </button>
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              sendPrompt(
                                `Give another ₹ example for: ${msg.structured?.oneLineAnswer}`,
                              )
                            }
                            className="m3-btn m3-btn-tonal !min-h-[34px] !px-3 text-xs"
                          >
                            Give another example
                          </button>
                          <button
                            type="button"
                            onClick={() => onLaunchQuiz(activeModule)}
                            className="m3-btn m3-btn-outlined !min-h-[34px] !px-3 text-xs"
                          >
                            Quiz me on this
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-sm">{msg.text}</p>
                    )}
                  </div>
                </div>
              ),
            )
          )}
          {loading && (
            <div className="flex items-center gap-2 text-xs font-mono-tech text-[var(--md-sys-color-on-surface-variant)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--nothing-red)]" />
              Thinking with Gemini...
            </div>
          )}
        </div>

        {blockedWarning && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border-2 border-[var(--danger-color)] bg-[var(--danger-container)] p-3.5 text-sm text-[var(--on-danger-container)]"
          >
            <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong>Message blocked for your safety:</strong> {blockedWarning}
            </div>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-[var(--warn-color)] bg-[var(--warn-container)] p-3.5 text-xs text-[var(--on-warn-container)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="tutor-input">
            Ask a money question
          </label>
          <input
            id="tutor-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question (never enter real OTPs, PINs, or card numbers)..."
            className="flex-1 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-5 py-3 text-sm"
          />
          <button type="submit" disabled={!input.trim() || loading} className="m3-btn m3-btn-red">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            Ask Gemini
          </button>
        </form>
      </div>
    </div>
  );
};
