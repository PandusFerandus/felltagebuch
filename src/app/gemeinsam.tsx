import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, ChoiceChip, Field, PrimaryButton, ScreenHeader, SecondaryButton, StatusMessage } from '@/components/ui';
import { isOwnDog, useAppData } from '@/data/app-data';
import { authMessage, isValidEmail } from '@/data/auth-messages';
import type { PendingInvite, Person } from '@/data/remote';
import { deleteInvite, dogPeople, inviteByEmail, pendingInvites, removeMember } from '@/data/remote-supabase';
import { colors, fonts, radius } from '@/theme';

export default function SharedScreen() {
  const { account, activeDog, syncNow } = useAppData();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!account || !activeDog) {
    return (
      <SafeAreaView style={styles.screen}>
        <ScreenHeader title="Gemeinsam verwalten" onBack={back} />
        <ScrollView contentContainerStyle={styles.content}>
          <Card>
            <Text accessibilityRole="header" style={styles.title}>
              Dafür brauchst du ein Konto
            </Text>
            <Text style={styles.text}>
              Damit andere {activeDog?.name ?? 'deinen Hund'} mit dir verwalten können, müssen die Daten auf einem Server liegen. Deine
              bisherigen Einträge werden dann übernommen.
            </Text>
          </Card>
          <PrimaryButton label="Konto erstellen" onPress={() => router.push({ pathname: '/anmelden', params: { registrieren: '1' } })} />
          <SecondaryButton label="Mit vorhandenem Konto anmelden" onPress={() => router.push('/anmelden')} />
          <SecondaryButton label="Später" onPress={back} />
        </ScrollView>
      </SafeAreaView>
    );
  }
  return <Sharing myId={account.id} myEmail={account.email} onChanged={syncNow} onBack={back} />;
}

/** Text für das Teilen-Menü: Die App verschickt selbst keine E-Mail, deshalb sagt man der Person so Bescheid. */
function inviteMessage(dogNames: string[], email: string): string {
  const names = dogNames.length > 1 ? `${dogNames.slice(0, -1).join(', ')} und ${dogNames[dogNames.length - 1]}` : dogNames[0];
  return (
    `Hallo! Ich habe dich im Felltagebuch eingeladen, ${names} mit mir zu verwalten. ` +
    `Lade dir die App Felltagebuch herunter und erstelle ein Konto mit dieser E-Mail-Adresse: ${email} – ` +
    'dann erscheint die Einladung direkt in der App.'
  );
}

function Sharing({ myId, myEmail, onChanged, onBack }: { myId: string; myEmail: string; onChanged(): Promise<void>; onBack(): void }) {
  const { dogs, activeDog, account } = useAppData();
  const ownDogs = dogs.filter((d) => isOwnDog(d, account));
  const [selected, setSelected] = useState<string[]>(() =>
    activeDog && isOwnDog(activeDog, account) ? [activeDog.id] : ownDogs.map((d) => d.id),
  );
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastInvite, setLastInvite] = useState<{ email: string; names: string[] } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const toggle = (id: string) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  async function invite() {
    const clean = email.trim().toLowerCase();
    setLastInvite(null);
    if (!isValidEmail(clean)) return setMsg('Bitte gib eine gültige E-Mail-Adresse ein.');
    if (clean === myEmail.toLowerCase()) return setMsg('Das ist deine eigene E-Mail-Adresse.');
    const chosen = ownDogs.filter((d) => selected.includes(d.id));
    if (chosen.length === 0) return setMsg('Bitte wähle mindestens einen Hund aus.');
    setBusy(true);
    try {
      const invited: string[] = [];
      for (const dog of chosen) {
        const people = await dogPeople(dog.id);
        if (people.some((p) => p.email.toLowerCase() === clean)) continue;
        const res = await inviteByEmail(dog.id, clean);
        if (res === 'ok') invited.push(dog.name);
      }
      setEmail('');
      setReloadKey((k) => k + 1);
      if (invited.length === 0) {
        setMsg('Diese Person ist für die gewählten Hunde schon eingeladen oder verwaltet schon mit.');
      } else {
        setMsg(
          `Eingeladen für ${invited.join(', ')}. Felltagebuch verschickt selbst keine E-Mail – schick der Person am besten gleich eine Nachricht. ` +
            `Die Einladung erscheint, sobald sie sich mit ${clean} anmeldet.`,
        );
        setLastInvite({ email: clean, names: invited });
      }
    } catch (e) {
      setMsg(authMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function shareInvite() {
    if (!lastInvite) return;
    try {
      await Share.share({ message: inviteMessage(lastInvite.names, lastInvite.email) });
    } catch {
      setMsg('Das Teilen hat nicht geklappt. Du kannst der Person auch selbst Bescheid sagen.');
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Gemeinsam verwalten" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {dogs.map((d) => (
          <DogPeople
            key={`${d.id}:${reloadKey}`}
            dogId={d.id}
            dogName={d.name}
            myId={myId}
            onChanged={onChanged}
          />
        ))}

        {ownDogs.length > 0 ? (
          <View style={styles.inviteBox}>
            <Text accessibilityRole="header" style={styles.title}>
              Neue Person einladen
            </Text>
            <Field
              label="E-Mail-Adresse der Person"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                setMsg(null);
                setLastInvite(null);
              }}
              placeholder="name@beispiel.de"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {ownDogs.length > 1 && (
              <>
                <Text style={styles.text}>Welche Hunde soll die Person mitverwalten?</Text>
                <View style={styles.chips}>
                  {ownDogs.map((d) => (
                    <ChoiceChip key={d.id} label={d.name} selected={selected.includes(d.id)} onPress={() => toggle(d.id)} />
                  ))}
                </View>
              </>
            )}
            {msg != null && <StatusMessage>{msg}</StatusMessage>}
            <PrimaryButton small label="Einladen" onPress={invite} disabled={busy} />
            {lastInvite && <SecondaryButton label="Nachricht an die Person schicken" onPress={shareInvite} />}
          </View>
        ) : (
          <>
            {msg != null && <StatusMessage>{msg}</StatusMessage>}
            <Text style={styles.hint}>Nur die Besitzerperson eines Hundes kann einladen oder entfernen.</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Personen und offene Einladungen eines Hundes, mit Entfernen bzw. Zurückziehen für die Besitzerperson. */
function DogPeople({ dogId, dogName, myId, onChanged }: { dogId: string; dogName: string; myId: string; onChanged(): Promise<void> }) {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [invites, setInvites] = useState<PendingInvite[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const isOwner = people?.some((p) => p.userId === myId && p.role === 'owner') ?? false;

  const load = useCallback(async () => {
    try {
      const list = await dogPeople(dogId);
      setPeople(list);
      if (list.some((p) => p.userId === myId && p.role === 'owner')) setInvites(await pendingInvites(dogId));
    } catch (e) {
      setPeople([]);
      setMsg(`${authMessage(e)} Personen können nur mit Internet angezeigt werden.`);
    }
  }, [dogId, myId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(userId: string) {
    setBusy(true);
    try {
      await removeMember(dogId, userId);
      setConfirm(null);
      setMsg('Die Person wurde entfernt.');
      await load();
      await onChanged();
    } catch (e) {
      setMsg(authMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function cancelInvite(id: string) {
    try {
      await deleteInvite(id);
      await load();
    } catch (e) {
      setMsg(authMessage(e));
    }
  }

  return (
    <Card style={styles.dogCard}>
      <Text accessibilityRole="header" style={styles.title}>
        {dogName}
      </Text>
      {people === null && <ActivityIndicator color={colors.primary} accessibilityLabel="Wird geladen" />}
      {people?.map((p) => (
        <View key={p.userId} style={styles.person}>
          <View style={styles.personText}>
            <Text style={styles.personName}>{p.userId === myId ? `${p.name || p.email} (du)` : p.name || p.email}</Text>
            <Text style={styles.personRole}>{p.role === 'owner' ? 'Besitzer*in' : 'Verwaltet mit'}</Text>
          </View>
          {isOwner && p.role !== 'owner' && (
            <Pressable accessibilityRole="button" accessibilityLabel={`${p.name || p.email} entfernen`} onPress={() => setConfirm(p.userId)} style={styles.small}>
              <Text style={styles.smallText}>Entfernen</Text>
            </Pressable>
          )}
          {confirm === p.userId && (
            <View style={styles.confirm}>
              <Text style={styles.text}>{p.name || p.email} entfernen? Die Person sieht {dogName} dann nicht mehr.</Text>
              <PrimaryButton small label="Ja, entfernen" onPress={() => remove(p.userId)} disabled={busy} />
              <SecondaryButton label="Abbrechen" onPress={() => setConfirm(null)} />
            </View>
          )}
        </View>
      ))}
      {invites.map((i) => (
        <View key={i.id} style={styles.person}>
          <View style={styles.personText}>
            <Text style={styles.personName}>{i.email}</Text>
            <Text style={styles.personRole}>Eingeladen, noch nicht angenommen</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Einladung an ${i.email} zurückziehen`} onPress={() => cancelInvite(i.id)} style={styles.small}>
            <Text style={styles.smallText}>Zurückziehen</Text>
          </Pressable>
        </View>
      ))}
      {people !== null && people.length <= 1 && invites.length === 0 && msg == null && (
        <Text style={styles.hint}>Bisher verwaltest nur du {dogName}.</Text>
      )}
      {msg != null && <StatusMessage>{msg}</StatusMessage>}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { gap: 10, paddingHorizontal: 16, paddingBottom: 24 },
  title: { fontFamily: fonts.extraBold, fontSize: 18, color: colors.text },
  text: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  hint: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  dogCard: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  person: { backgroundColor: colors.background, borderRadius: radius.card - 2, padding: 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  personText: { flex: 1, minWidth: 160, gap: 2 },
  personName: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.text },
  personRole: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  small: { minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 14, borderWidth: 2, borderColor: colors.border },
  smallText: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.primary },
  confirm: { width: '100%', gap: 8, marginTop: 6 },
  inviteBox: { gap: 10, marginTop: 12 },
});
