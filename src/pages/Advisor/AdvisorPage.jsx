import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, MessageSquare, SlidersHorizontal } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Badge } from '@/components/ui/Badge';
import {
  AdvisorConversationHeader,
  AdvisorEmptyState,
  AdvisorErrorState,
  AdvisorGuidedForm,
  AdvisorInput,
  AdvisorMessage,
  AdvisorPromptChips,
  AdvisorTypingIndicator,
} from '@/components/advisor';
import { FOLLOW_UP_PROMPTS } from '@/data/advisorPrompts';
import {
  buildGuidedPromptText,
  fetchAdvisorStatus,
  sendAdvisorChat,
} from '@/services/api/advisorApi';
import { ROUTES } from '@/constants/navigation';
import { useAudio } from '@/hooks/useAudio';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';

const SESSION_KEY = 'autoverse_advisor_session_v1';

function loadSessionMessages() {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function AdvisorPage() {
  useDocumentTitle('AI Vehicle Advisor', {
    description:
      'Consult the AutoVerse AI Automotive Advisor with natural-language preferences or guided inputs for grounded Indian car and motorcycle matches.',
    canonicalPath: '/advisor',
  });

  const { playSound } = useAudio();
  const [messages, setMessages] = useState(loadSessionMessages);
  const [apiStatus, setApiStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [lastRequest, setLastRequest] = useState(null);
  const [mobileView, setMobileView] = useState('chat');

  const messagesEndRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchAdvisorStatus()
      .then((status) => {
        if (active) setApiStatus(status);
      })
      .catch(() => {
        if (active) setApiStatus({ status: 'offline', mode: 'offline' });
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(messages));
    } catch {
      // Ignore storage errors
    }
  }, [messages]);

  useEffect(() => {
    if (messages.length > 0 || isLoading) {
      messagesEndRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [messages.length, isLoading]);

  const executeAdvisorRequest = useCallback(
    async ({ message, preferences = {}, skipUserAppend = false }) => {
      setErrorMessage('');
      setIsLoading(true);
      setMobileView('chat');

      const historyPayload = messages.slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      if (!skipUserAppend) {
        const userEntry = {
          id: `user-${Date.now()}`,
          role: 'user',
          content: message,
        };
        setMessages((prev) => [...prev, userEntry]);
      }

      const requestPayload = {
        message,
        history: historyPayload,
        preferences,
      };
      setLastRequest(requestPayload);

      try {
        const data = await sendAdvisorChat(requestPayload);

        const assistantEntry = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          clarifyingQuestion: data.clarifyingQuestion,
          recommendations: data.recommendations ?? [],
          isDemoFallback: Boolean(data.isDemoFallback),
          disclaimer: data.disclaimer,
        };

        setMessages((prev) => [...prev, assistantEntry]);
        playSound('notification');
        setApiStatus((prev) => ({
          ...(prev ?? {}),
          status: 'ok',
          mode: data.mode,
        }));
      } catch (err) {
        setErrorMessage(
          err?.message ||
            'Unable to reach the AutoVerse Advisor API. Ensure the backend server is running and try again.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [messages, playSound]
  );

  const handleSendMessage = (text) => {
    executeAdvisorRequest({ message: text });
  };

  const handleGuidedSubmit = (preferences) => {
    const generatedPrompt = buildGuidedPromptText(preferences);
    executeAdvisorRequest({
      message: generatedPrompt,
      preferences,
    });
  };

  const handleRetry = () => {
    if (!lastRequest) return;
    executeAdvisorRequest({
      message: lastRequest.message,
      preferences: lastRequest.preferences,
      skipUserAppend: true,
    });
  };

  const handleClearConversation = () => {
    setMessages([]);
    setErrorMessage('');
    setLastRequest(null);
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="bg-[var(--av-bg-void)] pb-24">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] av-ambient-backdrop">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 60% 50% at 85% 30%, rgba(220, 38, 38, 0.1), rgba(124, 58, 237, 0.05) 45%, transparent 72%)',
          }}
        />
        <Container className="relative py-10 sm:py-12">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex items-center gap-2 text-xs text-[var(--av-text-muted)]"
          >
            <Link
              to={ROUTES.HOME}
              className="hover:text-[var(--av-text-primary)] transition-colors"
            >
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-[var(--av-text-primary)] font-medium">
              AI Advisor
            </span>
          </nav>

          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <Badge tone="violet">AutoVerse Intelligence</Badge>
              <Badge tone="electric">Cars &amp; Motorcycles</Badge>
              {apiStatus?.mode === 'offline' && (
                <Badge tone="neutral">Backend API Offline</Badge>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--av-text-primary)]">
              YOUR NEXT DRIVE STARTS WITH THE RIGHT DECISION.
            </h1>

            <p className="mt-3 text-sm sm:text-base text-[var(--av-text-secondary)] leading-relaxed">
              Tell us how you drive, what you need, and what you want to spend. Let
              AutoVerse help you find your match.
            </p>
          </div>

          {/* Mobile view switcher */}
          <div className="mt-6 flex lg:hidden rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] p-1 w-full max-w-xs">
            {[
              { id: 'chat', label: 'AI Chat', icon: MessageSquare },
              { id: 'guided', label: 'Guided Finder', icon: SlidersHorizontal },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = mobileView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileView(tab.id)}
                  className={cn(
                    'flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-[var(--av-radius-xs)] text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-[var(--av-accent-blue)] text-white'
                      : 'text-[var(--av-text-secondary)] hover:text-white'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Main Consultation Workspace */}
      <Container className="pt-8 lg:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Conversation Pane */}
          <section
            aria-label="AI Advisor conversation"
            className={cn(
              'lg:col-span-8 flex flex-col overflow-hidden rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] min-h-[560px]',
              mobileView === 'guided' && 'hidden lg:flex'
            )}
          >
            <AdvisorConversationHeader
              apiStatus={apiStatus}
              messageCount={messages.length}
              onClearConversation={handleClearConversation}
              isLoading={isLoading}
            />

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 max-h-[72svh]">
              {messages.length === 0 ? (
                <AdvisorEmptyState
                  onSelectPrompt={handleSendMessage}
                  isLoading={isLoading}
                />
              ) : (
                messages.map((msg) => (
                  <AdvisorMessage key={msg.id} message={msg} />
                ))
              )}

              {isLoading && <AdvisorTypingIndicator />}

              <AdvisorErrorState
                errorMessage={errorMessage}
                onRetry={handleRetry}
                isLoading={isLoading}
              />

              {messages.length > 0 && !isLoading && (
                <div className="pt-2">
                  <AdvisorPromptChips
                    title="Suggested Follow-Ups"
                    prompts={FOLLOW_UP_PROMPTS}
                    onSelect={handleSendMessage}
                    disabled={isLoading}
                  />
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <AdvisorInput onSend={handleSendMessage} isLoading={isLoading} />
          </section>

          {/* Optional Guided Discovery Sidebar */}
          <aside
            className={cn(
              'lg:col-span-4 lg:sticky lg:top-24',
              mobileView === 'chat' && 'hidden lg:block'
            )}
          >
            <AdvisorGuidedForm
              onSubmitPreferences={handleGuidedSubmit}
              isLoading={isLoading}
            />

            <p className="mt-3 px-1 font-mono text-[10px] text-[var(--av-text-muted)] leading-relaxed">
              Session history stays only in your active browser tab. All matches are grounded strictly in AutoVerse&apos;s sample dataset.
            </p>
          </aside>
        </div>
      </Container>
    </div>
  );
}

export default AdvisorPage;
