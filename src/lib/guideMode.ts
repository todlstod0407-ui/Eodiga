import { useCallback, useEffect, useState } from 'react';
import { containsContactInfo } from './contactFilter';
import type { Locale } from './i18n';
import { useStore } from './store';
import { supabase } from './supabase';

export type MyGuide = { id: string; name: string; active: boolean };

export type GuideMessage = {
  id: string;
  travelerId: string;
  from: 'guide' | 'traveler';
  text: string;
  blocked: boolean;
  createdAt: number;
};

export type Thread = { travelerId: string; last: GuideMessage; count: number };

/** Short, stable id for an anonymous traveler (shown as e.g. "Traveler 3F2A"). */
export const shortTravelerId = (travelerId: string) => travelerId.slice(0, 4).toUpperCase();

/**
 * The guide profile linked to the signed-in user, if any.
 * status: 'none' = not a guide (or anonymous), 'pending' = applied but not approved yet.
 */
export function useMyGuide() {
  const { userId } = useStore();
  type Result = { guide: MyGuide | null; status: 'guide' | 'pending' | 'none'; email: string | null };
  const [result, setResult] = useState<(Result & { forUser: string }) | null>(null);

  useEffect(() => {
    if (!supabase || !userId) return;
    const sb = supabase;
    let cancelled = false;
    (async () => {
      const { data: auth } = await sb.auth.getUser();
      const email = auth.user?.is_anonymous ? null : (auth.user?.email ?? null);
      const { data: g } = await sb.from('guides').select('id, name, active').eq('user_id', userId).maybeSingle();
      let status: Result['status'] = g ? 'guide' : 'none';
      if (!g && email) {
        const { data: apps } = await sb.from('guide_applications').select('status').eq('user_id', userId).limit(1);
        if (apps?.[0]?.status === 'pending') status = 'pending';
      }
      if (!cancelled) setResult({ forUser: userId, guide: (g as MyGuide) ?? null, status, email });
    })().catch((e) => {
      console.warn('[guide] profile load failed', e);
      if (!cancelled) setResult({ forUser: userId, guide: null, status: 'none', email: null });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!supabase) return { loading: false, guide: null, status: 'none' as const, email: null };
  // still loading until we have a result for the *current* user
  if (!userId || result?.forUser !== userId) return { loading: true, guide: null, status: 'none' as const, email: null };
  return { loading: false, guide: result.guide, status: result.status, email: result.email };
}

/** All messages in this guide's threads, kept live with realtime inserts. */
export function useGuideMessages(guideId: string | undefined) {
  const [messages, setMessages] = useState<GuideMessage[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const loading = loadedFor !== guideId;

  useEffect(() => {
    if (!supabase || !guideId) return;
    const sb = supabase;
    let cancelled = false;
    sb.from('messages')
      .select('*')
      .eq('guide_id', guideId)
      .order('created_at')
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) console.warn('[guide] messages load failed', error.message);
        setMessages((data ?? []).map(rowToGuideMessage));
        setLoadedFor(guideId);
      });

    const channel = sb
      // unique name per subscriber: the inbox stays mounted under the chat screen, and
      // reusing a topic returns the already-subscribed channel (supabase-js then throws)
      .channel(`guide-messages-${guideId}-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `guide_id=eq.${guideId}` },
        (payload) => {
          const m = rowToGuideMessage(payload.new);
          setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      sb.removeChannel(channel);
    };
  }, [guideId]);

  /** Sends a reply. Contact details are held back until the traveler has a pass. */
  const reply = useCallback(
    async (travelerId: string, text: string, travelerHasPass: boolean) => {
      if (!supabase || !guideId) return { blocked: false };
      if (!travelerHasPass && containsContactInfo(text)) {
        const local: GuideMessage = {
          id: `local-${Date.now()}`,
          travelerId,
          from: 'guide',
          text,
          blocked: true,
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, local]);
        return { blocked: true };
      }
      const { data, error } = await supabase
        .from('messages')
        .insert({ guide_id: guideId, traveler_id: travelerId, sender: 'guide', body: text })
        .select()
        .single();
      if (error) throw new Error(error.message);
      const m = rowToGuideMessage(data);
      setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      return { blocked: false };
    },
    [guideId],
  );

  return { messages, loading, reply };
}

/** Group messages into one thread per traveler, newest first. */
export function toThreads(messages: GuideMessage[]): Thread[] {
  const map = new Map<string, Thread>();
  for (const m of messages) {
    if (m.blocked) continue;
    const t = map.get(m.travelerId);
    if (!t) map.set(m.travelerId, { travelerId: m.travelerId, last: m, count: 1 });
    else {
      t.count += 1;
      if (m.createdAt >= t.last.createdAt) t.last = m;
    }
  }
  return [...map.values()].sort((a, b) => b.last.createdAt - a.last.createdAt);
}

/** Whether this traveler holds a pass (unlocks sharing contact details). */
export function useTravelerHasPass(travelerId: string | undefined, refreshKey: number) {
  const [hasPass, setHasPass] = useState(false);
  useEffect(() => {
    if (!supabase || !travelerId) return;
    supabase.rpc('traveler_has_pass', { p_traveler: travelerId }).then(({ data }) => setHasPass(!!data));
  }, [travelerId, refreshKey]);
  return hasPass;
}

/** Time today ("3:12 PM" / "오후 3:12"), otherwise the date. */
export function formatTime(ms: number, locale: Locale) {
  const tag = locale === 'ko' ? 'ko-KR' : 'en-US';
  const d = new Date(ms);
  const sameDay = new Date().toDateString() === d.toDateString();
  return sameDay
    ? d.toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString(tag, { month: 'short', day: 'numeric' });
}

function rowToGuideMessage(r: any): GuideMessage {
  return {
    id: String(r.id),
    travelerId: r.traveler_id,
    from: r.sender === 'guide' ? 'guide' : 'traveler',
    text: r.body,
    blocked: false,
    createdAt: new Date(r.created_at).getTime(),
  };
}
