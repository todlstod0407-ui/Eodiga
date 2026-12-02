export type Interest =
  | 'Nightlife'
  | 'Local food'
  | 'History'
  | 'Countryside'
  | 'Cafés'
  | 'K-culture'
  | 'Hiking'
  | 'Shopping';

export type Guide = {
  id: string;
  name: string;
  age: number | null;
  university: string;
  major: string;
  verified: boolean; // school email verified
  languages: string[];
  interests: Interest[];
  area: string; // home neighbourhood, e.g. "Hongdae"
  bio: string;
  favoriteSpots: string[];
  rating: number | null; // null = new guide, no reviews yet
  hangouts: number; // completed hangouts on the platform
  avatarColor: string;
};

export type PassPlan = {
  id: 'day' | 'three' | 'week';
  days: number;
  priceUsd: number;
  // title / hangouts / perks are UI text: see i18n `passes`
};

export type Message = {
  id: string;
  threadId: string; // = guide id (one thread per guide for the traveler)
  from: 'me' | 'guide';
  text: string;
  blocked: boolean; // contact info was filtered
  createdAt: number;
};

/** Funnel events used to validate the XYZ hypotheses (see README). */
export type FunnelEvent =
  | 'view_guide'
  | 'email_submit'
  | 'signup'
  | 'checkout_view'
  | 'pay_click'
  | 'message_sent'
  | 'contact_blocked'
  | 'guide_apply';
