import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Null when the env vars are not set — the app then runs in demo mode
 * with seed data and in-memory state (see store.tsx).
 */
export const supabase: SupabaseClient<any, "eodiga", "eodiga"> | null =
  url && anonKey
    ? createClient(url, anonKey, {
        // Eodiga lives in its own schema inside the shared Supabase project
        db: { schema: 'eodiga' },
        auth: {
          storage: Platform.OS === 'web' ? undefined : AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;

export const isDemoMode = supabase === null;
