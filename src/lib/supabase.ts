import './polyfills';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/config';
import { accountFromSavedSession } from '@/data/saved-session';

const STORAGE_KEY = 'felltracker:auth';

export const supabase = createClient(SUPABASE_URL || 'https://invalid.local', SUPABASE_PUBLISHABLE_KEY || 'missing', {
  auth: {
    storage: AsyncStorage,
    storageKey: STORAGE_KEY,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/**
 * Wer ist auf diesem Gerät angemeldet? Fragt nur den Gerätespeicher, damit man auch ohne
 * Internet (oder wenn der Server nicht antwortet) angemeldet bleibt. Ob die Anmeldung noch gilt,
 * prüft Supabase beim Erneuern; lehnt der Server sie ab, kommt das Ereignis SIGNED_OUT.
 */
export async function savedAccount() {
  return accountFromSavedSession(await AsyncStorage.getItem(STORAGE_KEY));
}

// Anmeldung nur erneuern, solange die App im Vordergrund ist.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
