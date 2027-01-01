import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { accountsEnabled } from '@/config';
import { calendarSupported, deleteCalendarEvent, saveCalendarEvent } from '@/lib/device-calendar';
import { notificationsSupported, replaceScheduledNotifications } from '@/lib/notifications';
import { savedAccount, supabase } from '@/lib/supabase';

import { authMessage, isEmailNotConfirmed } from './auth-messages';
import { toDateKey } from './dates';
import { defaultDeviceOptions, type CalendarLink, type DeviceOptions } from './device-options';
import { deviceStore } from './device-store';
import type { Draft } from './entry-logic';
import { prepareEntry } from './entry-logic';
import type { Invite } from './remote';
import * as server from './remote-supabase';
import { calendarEventFor, eventHash, planNotifications } from './reminder-outputs';
import { doneEntryChange, withDone, type Reminder } from './reminders';
import type { LocalStore, ReminderInput } from './storage';
import { enqueue, enqueueEverything, readOutbox, readSyncState, syncOnce, type Op } from './sync';
import type { CategoryId, CustomItem, DateKey, DayEntry, Dog, SelectedItem } from './types';

export type Mode = 'unset' | 'guest' | 'account';
export type Account = { id: string; email: string; name: string };
export type AuthResult =
  | { ok: true }
  | { needsCode: true }
  | { error: string; emailExists?: boolean; unknownEmail?: boolean };
export type SyncInfo = { syncing: boolean; pending: number; lastSyncAt: string | null; offline: boolean };

type AppData = {
  loading: boolean;
  /** Fehlermeldung, falls die Daten nicht geladen werden konnten */
  error: string | null;
  mode: Mode;
  account: Account | null;
  /** Mit Konto: noch kein erster Abgleich (z. B. direkt nach dem Anmelden) */
  waitingForFirstSync: boolean;
  /** Nach dem Anmelden: Es gibt Daten ohne Konto auf diesem Gerät – übernehmen? */
  guestDataQuestion: boolean;
  dogs: Dog[];
  activeDog: Dog | null;
  /** Tageseinträge des ausgewählten Hundes */
  entries: Record<DateKey, DayEntry>;
  customItems: CustomItem[];
  /** Erinnerungen des ausgewählten Hundes */
  reminders: Reminder[];
  /** Erinnerung anlegen (ohne id) oder ändern */
  saveReminder(input: ReminderInput): Promise<Reminder>;
  deleteReminder(id: string): Promise<void>;
  /**
   * Termin erledigt: wird bei der Erinnerung vermerkt und in den heutigen Tag eingetragen
   * (als Ereignis, z. B. Impfung, oder als Zeile in den Notizen).
   */
  completeReminder(reminder: Reminder, occurrence: DateKey, today: DateKey): Promise<void>;
  /** Einstellungen nur für dieses Gerät: Benachrichtigungen und Kalender */
  deviceOptions: DeviceOptions;
  setDeviceOptions(changes: Partial<DeviceOptions>): Promise<void>;
  /**
   * Erinnerung in den Handy-Kalender eintragen (calendarId) oder wieder austragen (null).
   * Gilt nur für dieses Gerät.
   */
  setReminderCalendar(reminderId: string, calendarId: string | null): Promise<void>;
  createDog(name: string): Promise<Dog>;
  selectDog(id: string): Promise<void>;
  /**
   * Speichert den Tag des ausgewählten Hundes. Ein leerer Eintrag wird gelöscht.
   * Ergebnis: 'saved', 'deleted' oder eine Fehlermeldung.
   */
  saveDay(date: DateKey, draft: Draft, future: boolean): Promise<{ result: 'saved' | 'deleted' } | { error: string }>;
  addCustomItem(category: CategoryId, label: string): Promise<{ item: SelectedItem; existed: boolean }>;
  /** Entfernt einen eigenen Punkt aus der Liste; frühere Einträge bleiben. */
  removeCustomItem(id: string): Promise<void>;
  updateDog(id: string, changes: Partial<Omit<Dog, 'id' | 'species' | 'createdAt' | 'updatedAt'>>): Promise<Dog>;
  /** Ohne Konto: löscht alle Daten auf diesem Gerät. */
  deleteAllData(): Promise<void>;
  /** Kurze Meldung für die Startseite, z. B. nach dem Speichern */
  flash: string | null;
  setFlash(msg: string | null): void;

  // Konto
  startGuest(): Promise<void>;
  signIn(email: string, password: string): Promise<AuthResult>;
  signUp(name: string, email: string, password: string): Promise<AuthResult>;
  verifyCode(email: string, code: string, type: 'signup' | 'recovery'): Promise<AuthResult>;
  resendCode(email: string, type: 'signup' | 'recovery'): Promise<AuthResult>;
  requestPasswordReset(email: string): Promise<AuthResult>;
  setNewPassword(password: string): Promise<AuthResult>;
  answerGuestData(take: boolean): Promise<void>;
  /** Abmelden. Gibt es noch nicht übertragene Änderungen, nur mit force. */
  signOut(force?: boolean): Promise<{ ok: true } | { pending: number }>;
  deleteAccount(): Promise<{ ok: true } | { error: string }>;

  // Abgleich und Einladungen
  sync: SyncInfo;
  syncNow(): Promise<void>;
  /** Hinweise, z. B. wenn eine neuere Änderung von einem anderen Gerät übernommen wurde */
  notices: string[];
  dismissNotices(): void;
  invites: Invite[];
  refreshInvites(): Promise<void>;
  acceptInvite(id: string): Promise<{ ok: true } | { error: string }>;
  declineInvite(id: string): Promise<{ ok: true } | { error: string }>;
};

const AppDataContext = createContext<AppData | null>(null);

const SYNC_INTERVAL_MS = 60_000;
const SYNC_DEBOUNCE_MS = 1500;

export function AppDataProvider({ children, store = deviceStore }: { children: ReactNode; store?: LocalStore }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('unset');
  const [account, setAccount] = useState<Account | null>(null);
  const [waitingForFirstSync, setWaitingForFirstSync] = useState(false);
  const [guestDataQuestion, setGuestDataQuestion] = useState(false);
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [activeDogId, setActiveDogId] = useState<string | null>(null);
  const [entries, setEntries] = useState<Record<DateKey, DayEntry>>({});
  const [customItems, setCustomItems] = useState<CustomItem[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [deviceOptions, setDeviceOptionsState] = useState<DeviceOptions>(defaultDeviceOptions);
  const deviceOptionsRef = useRef(deviceOptions);
  deviceOptionsRef.current = deviceOptions;
  const [flash, setFlash] = useState<string | null>(null);
  const [sync, setSync] = useState<SyncInfo>({ syncing: false, pending: 0, lastSyncAt: null, offline: false });
  const [notices, setNotices] = useState<string[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);

  const accountRef = useRef<Account | null>(null);
  accountRef.current = account;
  const activeRef = useRef<string | null>(null);
  activeRef.current = activeDogId;
  const syncing = useRef(false);
  const syncAgain = useRef(false);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Lädt alles aus dem Gerätespeicher neu in die Anzeige. */
  const reloadLocal = useCallback(async () => {
    const [loadedDogs, settings, custom, outbox, syncState] = await Promise.all([
      store.listDogs(),
      store.getSettings(),
      store.listCustomItems(),
      readOutbox(store),
      readSyncState(store),
    ]);
    const wanted = activeRef.current ?? settings.activeDogId;
    const active = loadedDogs.find((d) => d.id === wanted) ?? loadedDogs[0] ?? null;
    const loadedEntries = active ? await store.listEntries(active.id) : {};
    const loadedReminders = active ? await store.listReminders(active.id) : [];
    setDogs(loadedDogs);
    setActiveDogId(active?.id ?? null);
    setEntries(loadedEntries);
    setReminders(loadedReminders);
    setCustomItems(custom);
    setSync((s) => ({ ...s, pending: outbox.length, lastSyncAt: syncState.lastSyncAt }));
  }, [store]);

  const refreshInvites = useCallback(async () => {
    if (!accountRef.current) return;
    try {
      setInvites(await server.myInvites());
    } catch {
      // ohne Verbindung: später erneut
    }
  }, []);

  /** Ein Abgleich mit dem Server (nur mit Konto). Läuft nie doppelt. */
  const runSync = useCallback(async () => {
    const acc = accountRef.current;
    if (!acc) return;
    if (syncing.current) {
      syncAgain.current = true;
      return;
    }
    syncing.current = true;
    setSync((s) => ({ ...s, syncing: true }));
    try {
      do {
        syncAgain.current = false;
        try {
          const res = await syncOnce(store, server.supabaseRemote, acc.id);
          if (res.notices.length) setNotices((n) => [...n, ...res.notices]);
          setSync((s) => ({ ...s, offline: false }));
        } catch {
          setSync((s) => ({ ...s, offline: true }));
          syncAgain.current = false;
        }
        await reloadLocal();
      } while (syncAgain.current && accountRef.current);
      await refreshInvites();
    } finally {
      syncing.current = false;
      setWaitingForFirstSync(false);
      setSync((s) => ({ ...s, syncing: false }));
    }
  }, [store, reloadLocal, refreshInvites]);

  /** Änderung vormerken und den Abgleich kurz danach starten. */
  const markChanged = useCallback(
    async (ops: Op[]) => {
      if (!accountRef.current) return;
      await enqueue(store, ops);
      setSync((s) => ({ ...s, pending: s.pending + ops.length }));
      if (debounce.current) clearTimeout(debounce.current);
      debounce.current = setTimeout(() => void runSync(), SYNC_DEBOUNCE_MS);
    },
    [store, runSync],
  );

  /** Konto aktiv schalten (nach Anmeldung oder beim Start mit gespeicherter Anmeldung). */
  const enterAccount = useCallback(
    async (acc: Account, opts: { newAccount: boolean; askAboutGuestData: boolean }) => {
      const localDogs = await store.listDogs();
      const guestDogs = localDogs.filter((d) => !d.ownerId);
      setAccount(acc);
      accountRef.current = acc;
      if (guestDogs.length > 0 && opts.askAboutGuestData && !opts.newAccount) {
        setGuestDataQuestion(true);
        setMode('account');
        return;
      }
      if (guestDogs.length > 0 && opts.newAccount) {
        await enqueueEverything(store);
        setFlash('Deine bisherigen Einträge werden in dein Konto übernommen.');
      }
      await store.setMode('account');
      setMode('account');
      setWaitingForFirstSync(localDogs.length === 0);
      await reloadLocal();
      void runSync();
    },
    [store, reloadLocal, runSync],
  );

  /** Anmeldung ist nicht mehr gültig: zurück zur Anmeldeseite, die Daten bleiben auf dem Gerät. */
  const leaveExpiredAccount = useCallback(async () => {
    if (!accountRef.current) return;
    accountRef.current = null;
    setAccount(null);
    setMode('unset');
    await store.setMode(undefined);
  }, [store]);

  // Start: gespeicherte Daten und Anmeldung laden
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const settings = await store.getSettings();
        setDeviceOptionsState(await store.getDeviceOptions());
        await reloadLocal();
        const localDogs = await store.listDogs();
        const saved = accountsEnabled ? await savedAccount() : null;
        if (cancelled) return;
        if (saved) {
          await enterAccount(saved, { newAccount: false, askAboutGuestData: true });
          // Falls der Server die Anmeldung genau währenddessen abgelehnt hat
          if (!(await savedAccount())) await leaveExpiredAccount();
        } else if (settings.mode === 'guest' || (settings.mode !== 'account' && localDogs.length > 0)) {
          setMode('guest');
          if (settings.mode !== 'guest') await store.setMode('guest');
        } else {
          setMode('unset');
        }
      } catch {
        if (!cancelled) setError('Deine Daten konnten nicht geladen werden.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [store, reloadLocal, enterAccount, leaveExpiredAccount]);

  // Regelmäßig abgleichen, solange die App offen ist, und beim Zurückkehren in die App
  useEffect(() => {
    if (mode !== 'account' || guestDataQuestion) return;
    const timer = setInterval(() => void runSync(), SYNC_INTERVAL_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void runSync();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [mode, guestDataQuestion, runSync]);

  // Läuft die Anmeldung ab oder wird sie woanders beendet: zurück zur Anmeldung.
  useEffect(() => {
    if (!accountsEnabled) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') void leaveExpiredAccount();
    });
    return () => data.subscription.unsubscribe();
  }, [leaveExpiredAccount]);

  const selectDog = useCallback(
    async (id: string) => {
      await store.setActiveDog(id);
      const loadedEntries = await store.listEntries(id);
      const loadedReminders = await store.listReminders(id);
      setActiveDogId(id);
      setEntries(loadedEntries);
      setReminders(loadedReminders);
    },
    [store],
  );

  const createDog = useCallback(
    async (name: string) => {
      let dog = await store.createDog({ name });
      if (accountRef.current) {
        dog = { ...dog, ownerId: accountRef.current.id };
        await store.putDog(dog);
      }
      setDogs((prev) => [...prev, dog]);
      await store.setActiveDog(dog.id);
      setActiveDogId(dog.id);
      setEntries({});
      setReminders([]);
      await markChanged([{ kind: 'dog', id: dog.id }]);
      return dog;
    },
    [store, markChanged],
  );

  const saveDay = useCallback<AppData['saveDay']>(
    async (date, draft, future) => {
      if (!activeDogId) return { error: 'Kein Hund ausgewählt.' };
      const prepared = prepareEntry(draft, { future, exists: date in entries });
      if (prepared.kind === 'error') return { error: prepared.message };
      if (prepared.kind === 'delete') {
        await store.deleteEntry(activeDogId, date);
        setEntries((prev) => {
          const { [date]: _removed, ...rest } = prev;
          return rest;
        });
        await markChanged([{ kind: 'entry', dogId: activeDogId, date, at: new Date().toISOString() }]);
        return { result: 'deleted' };
      }
      const saved = await store.saveEntry(activeDogId, date, prepared);
      setEntries((prev) => ({ ...prev, [date]: saved }));
      await markChanged([{ kind: 'entry', dogId: activeDogId, date, at: saved.updatedAt }]);
      return { result: 'saved' };
    },
    [store, activeDogId, entries, markChanged],
  );

  const addCustomItem = useCallback<AppData['addCustomItem']>(
    async (category, label) => {
      const res = await store.addCustomItem({ category, label });
      if (!res.existed) {
        const list = await store.listCustomItems();
        setCustomItems(list);
        const created = list.find((c) => c.label === res.item.label && c.category === res.item.category);
        if (created) await markChanged([{ kind: 'custom', id: created.id }]);
      }
      return res;
    },
    [store, markChanged],
  );

  const removeCustomItem = useCallback<AppData['removeCustomItem']>(
    async (id) => {
      await store.removeCustomItem(id);
      setCustomItems(await store.listCustomItems());
      await markChanged([{ kind: 'custom', id }]);
    },
    [store, markChanged],
  );

  const setDeviceOptions = useCallback<AppData['setDeviceOptions']>(
    async (changes) => {
      setDeviceOptionsState(await store.setDeviceOptions(changes));
    },
    [store],
  );

  const setReminderCalendar = useCallback<AppData['setReminderCalendar']>(
    async (reminderId, calendarId) => {
      const links = { ...deviceOptionsRef.current.calendarLinks };
      const existing = links[reminderId];
      if (!calendarId) {
        if (existing) await deleteCalendarEvent(existing.eventId);
        delete links[reminderId];
        setDeviceOptionsState(await store.setDeviceOptions({ calendarLinks: links }));
        return;
      }
      const reminder = (await store.listAllReminders()).find((r) => r.id === reminderId);
      const dog = (await store.listDogs()).find((d) => d.id === reminder?.dogId);
      if (!reminder || !dog) return;
      const details = calendarEventFor(reminder, dog.name);
      if (existing && existing.calendarId !== calendarId) await deleteCalendarEvent(existing.eventId);
      const keep = existing && existing.calendarId === calendarId ? existing.eventId : null;
      const eventId = (await saveCalendarEvent(calendarId, keep, details)) ?? (await saveCalendarEvent(calendarId, null, details));
      if (!eventId) throw new Error('Kalendereintrag fehlgeschlagen');
      links[reminderId] = { eventId, calendarId, hash: eventHash(details) };
      setDeviceOptionsState(await store.setDeviceOptions({ calendarLinks: links, calendarId }));
    },
    [store],
  );

  // Kalender-Termine und Benachrichtigungen an den aktuellen Stand anpassen
  // (nach jeder Änderung, nach dem Abgleich mit dem Server und beim Start).
  const outputsBusy = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    if (loading || (!calendarSupported && !notificationsSupported)) return;
    const options = deviceOptions;
    outputsBusy.current = outputsBusy.current.then(async () => {
      try {
        const all = await store.listAllReminders();
        const allDogs = await store.listDogs();
        const names = Object.fromEntries(allDogs.map((d) => [d.id, d.name]));
        if (notificationsSupported) {
          await replaceScheduledNotifications(planNotifications(all, names, options, new Date(), toDateKey(new Date())));
        }
        if (calendarSupported && Object.keys(options.calendarLinks).length > 0) {
          const links: Record<string, CalendarLink> = { ...options.calendarLinks };
          let changed = false;
          for (const [id, link] of Object.entries(options.calendarLinks)) {
            const r = all.find((x) => x.id === id);
            if (!r || r.deleted || !(r.dogId in names)) {
              await deleteCalendarEvent(link.eventId);
              delete links[id];
              changed = true;
              continue;
            }
            const details = calendarEventFor(r, names[r.dogId]);
            const hash = eventHash(details);
            if (hash === link.hash) continue;
            const eventId = await saveCalendarEvent(link.calendarId, link.eventId, details);
            // Im Kalender von Hand gelöscht: Verknüpfung aufheben statt neu anzulegen
            if (eventId) links[id] = { ...link, eventId, hash };
            else delete links[id];
            changed = true;
          }
          if (changed) setDeviceOptionsState(await store.setDeviceOptions({ calendarLinks: links }));
        }
      } catch {
        // Kalender oder Benachrichtigungen nicht verfügbar – die App funktioniert trotzdem
      }
    });
  }, [loading, store, dogs, reminders, deviceOptions]);

  const saveReminder = useCallback<AppData['saveReminder']>(
    async (input) => {
      const saved = await store.saveReminder(input);
      setReminders((prev) => (saved.dogId === activeRef.current ? [...prev.filter((r) => r.id !== saved.id), saved] : prev));
      await markChanged([{ kind: 'reminder', id: saved.id }]);
      return saved;
    },
    [store, markChanged],
  );

  const deleteReminder = useCallback<AppData['deleteReminder']>(
    async (id) => {
      await store.deleteReminder(id);
      setReminders((prev) => prev.filter((r) => r.id !== id));
      await markChanged([{ kind: 'reminder', id }]);
    },
    [store, markChanged],
  );

  const completeReminder = useCallback<AppData['completeReminder']>(
    async (reminder, occurrence, today) => {
      const saved = await store.saveReminder({ ...reminder, done: withDone(reminder, occurrence) });
      setReminders((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
      // In den heutigen Tag eintragen (vorhandene Angaben bleiben erhalten)
      const current = (await store.listEntries(reminder.dogId))[today];
      const items = current?.items ?? [];
      const note = current?.note ?? '';
      const change = doneEntryChange(reminder);
      const next =
        'item' in change
          ? { items: items.some((i) => i.category === change.item.category && i.label === change.item.label) ? items : [...items, change.item], note }
          : { items, note: note.includes(change.noteLine) ? note : [note.trim(), change.noteLine].filter(Boolean).join('\n') };
      const entry = await store.saveEntry(reminder.dogId, today, { ...next, weightKg: current?.weightKg ?? null });
      if (reminder.dogId === activeRef.current) setEntries((prev) => ({ ...prev, [today]: entry }));
      await markChanged([
        { kind: 'reminder', id: saved.id },
        { kind: 'entry', dogId: reminder.dogId, date: today, at: entry.updatedAt },
      ]);
    },
    [store, markChanged],
  );

  const updateDog = useCallback<AppData['updateDog']>(
    async (id, changes) => {
      const updated = await store.updateDog(id, changes);
      setDogs((prev) => prev.map((d) => (d.id === id ? updated : d)));
      await markChanged([{ kind: 'dog', id }]);
      return updated;
    },
    [store, markChanged],
  );

  const resetLocalState = useCallback(() => {
    setDogs([]);
    setActiveDogId(null);
    setEntries({});
    setCustomItems([]);
    setReminders([]);
    setFlash(null);
    setNotices([]);
    setInvites([]);
    setSync({ syncing: false, pending: 0, lastSyncAt: null, offline: false });
  }, []);

  const deleteAllData = useCallback(async () => {
    await store.clearAll();
    resetLocalState();
    setMode('unset');
  }, [store, resetLocalState]);

  const startGuest = useCallback(async () => {
    await store.setMode('guest');
    setMode('guest');
  }, [store]);

  const fromUser = (user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }): Account => ({
    id: user.id,
    email: user.email ?? '',
    name: (user.user_metadata?.display_name as string) ?? '',
  });

  const signIn = useCallback<AppData['signIn']>(
    async (email, password) => {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (err) return isEmailNotConfirmed(err) ? { needsCode: true } : { error: authMessage(err) };
      await enterAccount(fromUser(data.user), { newAccount: false, askAboutGuestData: true });
      return { ok: true };
    },
    [enterAccount],
  );

  const signUp = useCallback<AppData['signUp']>(
    async (name, email, password) => {
      const { data, error: err } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: { data: { display_name: name.trim() } },
      });
      if (err) return { error: authMessage(err) };
      // Supabase meldet bei schon vorhandener Adresse (aus Datenschutzgründen) keinen Fehler, aber ohne Identitäten.
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        return {
          error: 'Für diese E-Mail-Adresse gibt es schon ein Konto. Melde dich an – oder lass dir einen Code schicken, falls du dein Passwort vergessen hast.',
          emailExists: true,
        };
      }
      if (!data.session || !data.user) return { needsCode: true };
      await enterAccount(fromUser(data.user), { newAccount: true, askAboutGuestData: true });
      return { ok: true };
    },
    [enterAccount],
  );

  const verifyCode = useCallback<AppData['verifyCode']>(
    async (email, code, type) => {
      const { data, error: err } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type });
      if (err || !data.user) return { error: authMessage(err) };
      await enterAccount(fromUser(data.user), { newAccount: type === 'signup', askAboutGuestData: true });
      return { ok: true };
    },
    [enterAccount],
  );

  const resendCode = useCallback<AppData['resendCode']>(async (email, type) => {
    const clean = email.trim().toLowerCase();
    const { error: err } =
      type === 'signup' ? await supabase.auth.resend({ type: 'signup', email: clean }) : await supabase.auth.resetPasswordForEmail(clean);
    return err ? { error: authMessage(err) } : { ok: true };
  }, []);

  const requestPasswordReset = useCallback<AppData['requestPasswordReset']>(async (email) => {
    const clean = email.trim().toLowerCase();
    // Gibt es zu der Adresse gar kein Konto, sagen wir das (statt eines Codes, der nie ankommt).
    // Fehlt die Prüf-Funktion in der Datenbank noch, geht es wie bisher weiter.
    const { data: registered, error: checkErr } = await supabase.rpc('email_registered', { p_email: clean });
    if (!checkErr && registered === false) {
      return {
        error: 'Zu dieser E-Mail-Adresse gibt es noch kein Konto. Prüf bitte die Schreibweise oder erstelle ein neues Konto.',
        unknownEmail: true,
      };
    }
    const { error: err } = await supabase.auth.resetPasswordForEmail(clean);
    return err ? { error: authMessage(err) } : { needsCode: true };
  }, []);

  const setNewPassword = useCallback<AppData['setNewPassword']>(async (password) => {
    const { error: err } = await supabase.auth.updateUser({ password });
    return err ? { error: authMessage(err) } : { ok: true };
  }, []);

  const signOut = useCallback<AppData['signOut']>(
    async (force = false) => {
      const outbox = await readOutbox(store);
      if (outbox.length > 0 && !force) return { pending: outbox.length };
      accountRef.current = null;
      setAccount(null);
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        // ohne Verbindung trotzdem lokal abmelden
      }
      await store.clearAll();
      resetLocalState();
      setGuestDataQuestion(false);
      setMode('unset');
      return { ok: true };
    },
    [store, resetLocalState],
  );

  const answerGuestData = useCallback(
    async (take: boolean) => {
      if (!take) {
        // Nicht übernehmen: wieder abmelden, die Daten ohne Konto bleiben auf dem Gerät.
        accountRef.current = null;
        setAccount(null);
        setGuestDataQuestion(false);
        try {
          await supabase.auth.signOut({ scope: 'local' });
        } catch {
          // egal
        }
        await store.setMode('guest');
        setMode('guest');
        return;
      }
      setGuestDataQuestion(false);
      await enqueueEverything(store);
      await store.setMode('account');
      setFlash('Deine bisherigen Einträge werden in dein Konto übernommen.');
      await reloadLocal();
      void runSync();
    },
    [store, reloadLocal, runSync],
  );

  const deleteAccount = useCallback<AppData['deleteAccount']>(async () => {
    try {
      await server.deleteMyAccount();
    } catch (e) {
      return { error: authMessage(e) };
    }
    await signOut(true);
    return { ok: true };
  }, [signOut]);

  const acceptInvite = useCallback<AppData['acceptInvite']>(
    async (id) => {
      try {
        const dogId = await server.acceptInvite(id);
        await runSync();
        await selectDog(dogId);
        return { ok: true };
      } catch (e) {
        return { error: authMessage(e) };
      }
    },
    [runSync, selectDog],
  );

  const declineInvite = useCallback<AppData['declineInvite']>(
    async (id) => {
      try {
        await server.deleteInvite(id);
        await refreshInvites();
        return { ok: true };
      } catch (e) {
        return { error: authMessage(e) };
      }
    },
    [refreshInvites],
  );

  const value = useMemo<AppData>(
    () => ({
      loading,
      error,
      mode,
      account,
      waitingForFirstSync,
      guestDataQuestion,
      dogs,
      activeDog: dogs.find((d) => d.id === activeDogId) ?? null,
      entries,
      customItems,
      reminders,
      saveReminder,
      deleteReminder,
      completeReminder,
      deviceOptions,
      setDeviceOptions,
      setReminderCalendar,
      createDog,
      selectDog,
      saveDay,
      addCustomItem,
      removeCustomItem,
      updateDog,
      deleteAllData,
      flash,
      setFlash,
      startGuest,
      signIn,
      signUp,
      verifyCode,
      resendCode,
      requestPasswordReset,
      setNewPassword,
      answerGuestData,
      signOut,
      deleteAccount,
      sync,
      syncNow: runSync,
      notices,
      dismissNotices: () => setNotices([]),
      invites,
      refreshInvites,
      acceptInvite,
      declineInvite,
    }),
    [
      loading, error, mode, account, waitingForFirstSync, guestDataQuestion, dogs, activeDogId, entries, customItems,
      reminders, saveReminder, deleteReminder, completeReminder, deviceOptions, setDeviceOptions, setReminderCalendar, createDog, selectDog, saveDay, addCustomItem, removeCustomItem, updateDog, deleteAllData, flash, startGuest, signIn, signUp, verifyCode,
      resendCode, requestPasswordReset, setNewPassword, answerGuestData, signOut, deleteAccount, sync, runSync, notices,
      invites, refreshInvites, acceptInvite, declineInvite,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppData {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData außerhalb von AppDataProvider');
  return ctx;
}

/** Ist die angemeldete Person Besitzerin dieses Hundes? (Ohne Konto: immer ja) */
export function isOwnDog(dog: Dog, account: Account | null): boolean {
  return !account || !dog.ownerId || dog.ownerId === account.id;
}
