import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { containsContactInfo } from './contactFilter';
import { GUIDES, PASSES } from './seed';
import { isDemoMode, supabase } from './supabase';
import type { FunnelEvent, Guide, Message, PassPlan } from './types';

type ActivePass = { plan: PassPlan; startedAt: number };

type Store = {
  demo: boolean;
  guides: Guide[];
  email: string | null;
  activePass: ActivePass | null;
  messages: Message[];
  track: (event: FunnelEvent, props?: Record<string, unknown>) => void;
  submitEmail: (email: string) => Promise<void>;
  reservePass: (planId: PassPlan['id']) => Promise<void>;
  sendMessage: (guideId: string, text: string) => Promise<{ blocked: boolean }>;
  submitGuideApplication: (app: GuideApplication) => Promise<void>;
};

export type GuideApplication = {
  name: string;
  schoolEmail: string;
  university: string;
  major: string;
  languages: string;
  area: string;
  bio: string;
};

const StoreContext = createContext<Store | null>(null);

const uid = () => Math.random().toString(36).slice(2, 10);

const DEMO_REPLIES = [
  "Hey! Great to hear from you 😊 When are you arriving?",
  'Sounds fun! I know a few places you would love.',
  'Do you prefer a chill night or a wild one? 😄',
];

export function StoreProvider({ children }: { children: ReactNode }) {
  const [guides, setGuides] = useState<Guide[]>(GUIDES);
  const [email, setEmail] = useState<string | null>(null);
  const [activePass, setActivePass] = useState<ActivePass | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const sessionId = useRef(uid()).current;

  // --- Supabase bootstrap: anonymous session + guides from DB -------------
  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;
    let channel: ReturnType<typeof sb.channel> | null = null;
    (async () => {
      const { data: session } = await sb.auth.getSession();
      const userId = session.session?.user.id ?? (await sb.auth.signInAnonymously()).data.user?.id;
      const { data } = await sb.from('guides').select('*').eq('active', true);
      if (data && data.length) setGuides(data.map(rowToGuide));
      if (!userId) return;

      const { data: history } = await sb.from('messages').select('*').order('created_at');
      if (history) setMessages(history.map(rowToMessage));

      // guide replies arrive in realtime (RLS limits rows to this traveler)
      channel = sb
        .channel('my-messages')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages', filter: `traveler_id=eq.${userId}` },
          (payload) => {
            const m = rowToMessage(payload.new);
            if (m.from === 'guide') setMessages((prev) => [...prev, m]);
          },
        )
        .subscribe();
    })().catch((e) => console.warn('[supabase] bootstrap failed', e));
    return () => {
      if (channel) sb.removeChannel(channel);
    };
  }, []);

  const track = useCallback(
    (event: FunnelEvent, props: Record<string, unknown> = {}) => {
      if (!supabase) {
        console.log('[funnel]', event, props);
        return;
      }
      supabase
        .from('events')
        .insert({ session_id: sessionId, event, props })
        .then(({ error }) => error && console.warn('[funnel] insert failed', error.message));
    },
    [sessionId],
  );

  const submitEmail = useCallback(
    async (value: string) => {
      const clean = value.trim().toLowerCase();
      setEmail(clean);
      track('email_submit');
      if (supabase) {
        const { error } = await supabase.from('waitlist').insert({ email: clean });
        // 23505 = already on the waitlist, which is fine
        if (error && error.code !== '23505') console.warn('[waitlist] insert failed', error.message);
      }
    },
    [track],
  );

  const reservePass = useCallback(
    async (planId: PassPlan['id']) => {
      const plan = PASSES.find((p) => p.id === planId)!;
      // Fake-door payment: we record the intent to pay (xyz3) without charging.
      track('pay_click', { plan: plan.id, price: plan.priceUsd });
      if (supabase) {
        await supabase.from('pass_reservations').insert({ email, plan: plan.id, price_usd: plan.priceUsd });
      }
      setActivePass({ plan, startedAt: Date.now() });
    },
    [email, track],
  );

  const sendMessage = useCallback(
    async (guideId: string, text: string) => {
      const blocked = !activePass && containsContactInfo(text);
      const msg: Message = { id: uid(), threadId: guideId, from: 'me', text, blocked, createdAt: Date.now() };
      setMessages((m) => [...m, msg]);
      track(blocked ? 'contact_blocked' : 'message_sent', { guideId });
      if (blocked) return { blocked };

      if (supabase) {
        await supabase.from('messages').insert({ guide_id: guideId, sender: 'traveler', body: text });
      } else {
        // demo: guide replies after a short delay
        const mine = messages.filter((m) => m.threadId === guideId && m.from === 'me' && !m.blocked).length;
        setTimeout(() => {
          setMessages((m) => [
            ...m,
            {
              id: uid(),
              threadId: guideId,
              from: 'guide',
              text: DEMO_REPLIES[mine % DEMO_REPLIES.length],
              blocked: false,
              createdAt: Date.now(),
            },
          ]);
        }, 1200);
      }
      return { blocked };
    },
    [activePass, messages, track],
  );

  const submitGuideApplication = useCallback(
    async (app: GuideApplication) => {
      track('guide_apply', { university: app.university });
      if (supabase) {
        const { error } = await supabase.from('guide_applications').insert({
          name: app.name,
          school_email: app.schoolEmail.toLowerCase(),
          university: app.university,
          major: app.major,
          languages: app.languages.split(',').map((s) => s.trim()).filter(Boolean),
          area: app.area,
          bio: app.bio,
        });
        if (error) throw new Error(error.message);
      }
    },
    [track],
  );

  const value = useMemo<Store>(
    () => ({
      demo: isDemoMode,
      guides,
      email,
      activePass,
      messages,
      track,
      submitEmail,
      reservePass,
      sendMessage,
      submitGuideApplication,
    }),
    [guides, email, activePass, messages, track, submitEmail, reservePass, sendMessage, submitGuideApplication],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}

function rowToMessage(r: any): Message {
  return {
    id: String(r.id),
    threadId: r.guide_id,
    from: r.sender === 'guide' ? 'guide' : 'me',
    text: r.body,
    blocked: false,
    createdAt: new Date(r.created_at).getTime(),
  };
}

function rowToGuide(r: any): Guide {
  return {
    id: r.id,
    name: r.name,
    age: r.age,
    university: r.university,
    major: r.major,
    verified: r.verified,
    languages: r.languages ?? [],
    interests: r.interests ?? [],
    area: r.area,
    bio: r.bio,
    favoriteSpots: r.favorite_spots ?? [],
    rating: Number(r.rating ?? 0),
    hangouts: r.hangouts ?? 0,
    avatarColor: r.avatar_color ?? '#AECBFA',
  };
}
