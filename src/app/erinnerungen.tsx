import { Redirect, router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BellIcon } from '@/components/icons';
import { PrimaryButton, ScreenHeader, StatusMessage } from '@/components/ui';
import { useAppData } from '@/data/app-data';
import { addDays, formatGermanDate } from '@/data/dates';
import { lastOnOrBefore, nextOnOrAfter, reminderTitle, repeatLabel, type Reminder } from '@/data/reminders';
import type { DateKey } from '@/data/types';
import { useToday } from '@/data/use-today';
import { colors, fonts, radius } from '@/theme';

/** Was als Nächstes ansteht: offener Termin bis heute oder der nächste künftige */
function nextInfo(r: Reminder, today: DateKey): { date: DateKey | null; text: string } {
  const last = lastOnOrBefore(r, today);
  if (last && !r.done.includes(last)) return { date: last, text: last === today ? 'Heute fällig' : `Fällig seit ${formatGermanDate(last)}` };
  const next = nextOnOrAfter(r, last === today ? addDays(today, 1) : today);
  return next ? { date: next, text: `Nächster Termin: ${formatGermanDate(next)}` } : { date: null, text: 'Erledigt' };
}

export default function RemindersScreen() {
  const { loading, activeDog, reminders, flash, setFlash } = useAppData();
  const today = useToday();
  useEffect(() => () => setFlash(null), [setFlash]);
  if (loading) return null;
  if (!activeDog) return <Redirect href="/" />;

  const list = reminders
    .map((r) => ({ r, info: nextInfo(r, today) }))
    .sort((a, b) => (a.info.date ?? '9999').localeCompare(b.info.date ?? '9999'));

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Erinnerungen" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.intro}>
          Erinnerungen für {activeDog.name} erscheinen am fälligen Tag auf der Startseite und als Glocke im Kalender. Benachrichtigungen aufs Handy stellst du unter Einstellungen → Benachrichtigungen ein.
        </Text>
        {flash != null && <StatusMessage>{flash}</StatusMessage>}
        {list.length === 0 && <Text style={styles.empty}>Noch keine Erinnerungen.</Text>}
        {list.map(({ r, info }) => (
          <Pressable
            key={r.id}
            accessibilityRole="button"
            accessibilityLabel={`${reminderTitle(r)}, ${repeatLabel(r.unit, r.every)}, ${info.text}. Bearbeiten`}
            onPress={() => {
              setFlash(null);
              router.push({ pathname: '/erinnerung', params: { id: r.id } });
            }}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
            <BellIcon size={22} />
            <View style={styles.itemText}>
              <Text style={styles.title}>
                {reminderTitle(r)}
                {r.note ? ` · ${r.note}` : ''}
              </Text>
              <Text style={styles.sub}>{repeatLabel(r.unit, r.every)}</Text>
              <Text style={[styles.sub, info.date && info.date <= today && styles.due]}>{info.text}</Text>
            </View>
          </Pressable>
        ))}
        <PrimaryButton
          label="Erinnerung hinzufügen"
          onPress={() => {
            setFlash(null);
            router.push({ pathname: '/erinnerung', params: { datum: today } });
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { gap: 12, paddingHorizontal: 16, paddingBottom: 32 },
  intro: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted },
  empty: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, textAlign: 'center', paddingVertical: 16 },
  item: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: 14,
  },
  itemText: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.text },
  sub: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  due: { fontFamily: fonts.extraBold, color: colors.reminder },
  pressed: { opacity: 0.8 },
});
