import { useCallback, useEffect, useRef, useState } from 'react';
import { streamChatReply } from '../../api/chatClient';
import { buildDefaultPlan } from '../../lib/utsav-math';
import type {
  ChatMessage,
  EventBrief,
  GuestEntry,
  InviteConfig,
  UtsavPlan,
} from './types';

const STORAGE_MESSAGES_KEY = 'shubh_utsav_chat_v1';
const STORAGE_PLAN_KEY = 'shubh_utsav_plan_v1';
const STORAGE_GUESTS_KEY = 'shubh_utsav_guests_v1';
const STORAGE_INVITE_KEY = 'shubh_utsav_invite_v1';

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-1',
  role: 'assistant',
  content:
    'Namaste! I am Shubh Utsav, your family event planner. Tell me what celebration you are planning (Haldi, Mehendi, Sangeet, Wedding, or Puja), or tap a quick suggestion below.',
  createdAt: new Date().toISOString(),
};

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export interface UseChatPlannerReturn {
  messages: ChatMessage[];
  plan: UtsavPlan;
  guests: GuestEntry[];
  invite: InviteConfig;
  isStreaming: boolean;
  error: string | null;
  sendMessage: (text: string) => Promise<void>;
  retryLast: () => Promise<void>;
  startNewChat: () => void;
  updatePlanBrief: (next: Partial<EventBrief>) => void;
  setGuests: React.Dispatch<React.SetStateAction<GuestEntry[]>>;
  setInvite: React.Dispatch<React.SetStateAction<InviteConfig>>;
}

/** Manages Shubh Utsav chat history, streaming responses, and synchronized plan state in localStorage. */
export function useChatPlanner(): UseChatPlannerReturn {
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    readStorage<ChatMessage[]>(STORAGE_MESSAGES_KEY, [WELCOME_MESSAGE])
  );
  const [plan, setPlan] = useState<UtsavPlan>(() =>
    readStorage<UtsavPlan>(STORAGE_PLAN_KEY, buildDefaultPlan({}))
  );
  const [guests, setGuests] = useState<GuestEntry[]>(() =>
    readStorage<GuestEntry[]>(STORAGE_GUESTS_KEY, [
      {
        id: 'g-1',
        name: 'Sharma Family (Elders)',
        side: 'Bride',
        dietary: 'Veg',
        rsvp: 'confirmed',
        plusOnes: 3,
      },
      {
        id: 'g-2',
        name: 'Patel Uncle & Aunty',
        side: 'Groom',
        dietary: 'Jain',
        rsvp: 'pending',
        plusOnes: 1,
      },
    ])
  );
  const [invite, setInvite] = useState<InviteConfig>(() =>
    readStorage<InviteConfig>(STORAGE_INVITE_KEY, {
      hostNames: 'The Family',
      eventTitle: 'Shubh Haldi Celebration',
      date: '2026-12-20',
      venue: 'Courtyard Garden, Jaipur',
      dressCode: 'Yellow & Ivory Traditional',
      rsvpContact: '+91 98000 00000',
    })
  );

  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastUserTextRef = useRef<string>('');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    writeStorage(STORAGE_MESSAGES_KEY, messages);
  }, [messages]);

  useEffect(() => {
    writeStorage(STORAGE_PLAN_KEY, plan);
  }, [plan]);

  useEffect(() => {
    writeStorage(STORAGE_GUESTS_KEY, guests);
  }, [guests]);

  useEffect(() => {
    writeStorage(STORAGE_INVITE_KEY, invite);
  }, [invite]);

  const sendMessage = useCallback(
    async (rawText: string): Promise<void> => {
      const text = rawText.trim();
      if (!text || isStreaming) return;

      lastUserTextRef.current = text;
      setError(null);

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
        createdAt: new Date().toISOString(),
      };
      const assistantId = `a-${Date.now() + 1}`;
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: new Date().toISOString(),
      };

      const historyPayload = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);
      setIsStreaming(true);

      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        await streamChatReply({
          messages: historyPayload,
          context: plan.brief,
          signal: ctrl.signal,
          onToken: (chunk) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + chunk } : m
              )
            );
          },
          onPlan: (nextPlan) => {
            setPlan(nextPlan);
            setInvite((prev) => ({
              ...prev,
              eventTitle: nextPlan.brief.title,
              date: nextPlan.brief.date,
              venue: `${nextPlan.brief.city} Celebration Lawn`,
            }));
          },
        });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to get a response right now.';
        setError(msg);
        setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content));
      } finally {
        setIsStreaming(false);
      }
    },
    [isStreaming, messages, plan.brief]
  );

  const retryLast = useCallback(async (): Promise<void> => {
    if (!lastUserTextRef.current) return;
    await sendMessage(lastUserTextRef.current);
  }, [sendMessage]);

  const startNewChat = useCallback((): void => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setError(null);
    setMessages([
      {
        ...WELCOME_MESSAGE,
        id: `welcome-${Date.now()}`,
        createdAt: new Date().toISOString(),
      },
    ]);
    setPlan(buildDefaultPlan({}));
  }, []);

  const updatePlanBrief = useCallback((next: Partial<EventBrief>): void => {
    setPlan((prev) => buildDefaultPlan({ ...prev.brief, ...next }));
  }, []);

  return {
    messages,
    plan,
    guests,
    invite,
    isStreaming,
    error,
    sendMessage,
    retryLast,
    startNewChat,
    updatePlanBrief,
    setGuests,
    setInvite,
  };
}
