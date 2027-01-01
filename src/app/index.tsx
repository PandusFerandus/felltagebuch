import { Redirect, router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DayStrip } from '@/components/day-strip';
import { Avatar } from '@/components/avatar';
import { BellIcon, ChevronDownIcon, LineIcon, SettingsIcon } from '@/components/icons';
import { PrimaryButton, StatusMessage, styles as ui } from '@/components/ui';
import { useAppData } from '@/data/app-data';
import { itemLines } from '@/data/catalog';
import { ageLabel, formatGermanDate, monthYearLabel, stripRange } from '@/data/dates';
import { formatWeight } from '@/data/entry-logic';
import { dayButtonLabel, dayStatus } from '@/data/day-labels';
import { dueReminders, reminderDays, remindersOn, reminderTitle, type DueReminder } from '@/data/reminders';
import type { DateKey } from '@/data/types';
import { useToday } from '@/data/use-today';
import { colors, fonts, radius } from '@/theme';

const TILES = [
  { id: 'calendar', label: 'Kalender', lines: 'Kalender', icon: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5' },
  { id: 'trend', label: 'Gewicht & Symptome', lines: 'Gewicht &\nSymptome', icon: 'M4 18l5-6 4 3 7-9' },
  { id: 'pdf', label: 'Als PDF teilen', lines: 'Als PDF\nteilen', icon: 'M12 3v12M7 10l5 5 5-5M5 20h14' },
] as const;

export default function HomeScreen() {
  const {
    loading, error, mode, guestDataQuestion, waitingForFirstSync, activeDog, entries, reminders, completeReminder, flash, setFlash, notices,
    dismissNotices, invites,
  } = useAppData();
  const today = useToday();
  const [picked, setPicked] = useState<DateKey | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [completing, setCompleting] = useState<string | null>(null);
  const bells = useMemo(() => {
    const { from, to } = stripRange(today, Object.keys(entries));
    return reminderDays(reminders, from, to);
  }, [today, entries, reminders]);
  const due = useMemo(() => dueReminders(reminders, today), [reminders, today]);
  const selectDay = useCallback(
    (d: DateKey) => {
      setPicked(d === today ? null : d);
      setMsg(null);
      setFlash(null);
    },
    [today, setFlash],
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} accessibilityLabel="Wird geladen" />
      </View>
    );
  }
  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.subtitle}>{error}</Text>
      </View>
    );
  }
  if (mode === 'unset') return <Redirect href="/anmelden" />;
  if (guestDataQuestion) return <Redirect href="/daten-uebernehmen" />;
  if (!activeDog && waitingForFirstSync) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} accessibilityLabel="Wird geladen" />
        <Text style={styles.subtitle}>Deine Daten werden geladen …</Text>
      </View>
    );
  }
  if (!activeDog) return <Redirect href="/hund-anlegen" />;

  const day = picked ?? today;
  const entry = entries[day];
  const lines = entry ? itemLines(activeDog.species, entry.items) : [];
  if (entry?.weightKg != null) lines.push(`Gewicht: ${formatWeight(entry.weightKg)} kg`);
  if (entry?.note) lines.push(`Notiz: ${entry.note}`);
  const dogLine = [activeDog.breed, ageLabel(activeDog.birthday, today)].filter(Boolean).join(' · ');
  const dayReminders = day === today ? [] : remindersOn(reminders, day);

  async function complete(d: DueReminder) {
    setCompleting(d.reminder.id);
    try {
      await completeReminder(d.reminder, d.date, today);
      setMsg(`${reminderTitle(d.reminder)} ist erledigt und heute eingetragen.`);
    } catch {
      setMsg('Das hat nicht geklappt. Bitte versuch es noch einmal.');
    } finally {
      setCompleting(null);
    }
  }
  const go = (href: Parameters<typeof router.push>[0]) => {
    setMsg(null);
    setFlash(null);
    router.push(href);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.month} accessibilityRole="header">
          {monthYearLabel(day)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Einstellungen"
          onPress={() => go('/einstellungen')}
          style={({ pressed }) => [ui.iconButton, pressed && ui.pressed]}>
          <SettingsIcon />
        </Pressable>
      </View>

      <DayStrip
        today={today}
        selected={day}
        entries={entries}
        species={activeDog.species}
        reminderDays={bells}
        onSelect={selectDay}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.main}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hundeprofil öffnen"
          onPress={() => go('/profil')}
          style={({ pressed }) => [styles.avatar, pressed && ui.pressed]}>
          <Avatar photo={activeDog.photo} size={180} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Hund wechseln, ausgewählt: ${activeDog.name}`}
          onPress={() => go('/hunde')}
          style={({ pressed }) => [styles.nameButton, pressed && ui.pressed]}>
          <Text style={styles.name} numberOfLines={2}>
            {activeDog.name}
          </Text>
          <ChevronDownIcon />
        </Pressable>
        {dogLine !== '' && <Text style={styles.subtitle}>{dogLine}</Text>}
        {!!activeDog.sharedWith?.length && <Text style={styles.shared}>Gemeinsam mit {activeDog.sharedWith.join(', ')}</Text>}

        {notices.length > 0 && (
          <View style={styles.notice} role="status" accessibilityLiveRegion="polite">
            {notices.map((n, i) => (
              <Text key={i} style={styles.noticeText}>
                {n}
              </Text>
            ))}
            <Pressable accessibilityRole="button" onPress={dismissNotices} style={styles.noticeButton}>
              <Text style={styles.noticeButtonText}>Verstanden</Text>
            </Pressable>
          </View>
        )}

        {invites.length > 0 && (
          <Pressable accessibilityRole="button" onPress={() => go('/hunde')} style={styles.invite}>
            <Text style={styles.inviteText}>
              {invites.length === 1
                ? `Neue Einladung: ${invites[0].dogName} gemeinsam verwalten`
                : `${invites.length} neue Einladungen`}
            </Text>
            <Text style={styles.inviteLink}>Ansehen</Text>
          </Pressable>
        )}

        {due.map((d) => (
          <View key={d.reminder.id} style={styles.due} role="alert">
            <BellIcon size={26} color={colors.onPrimary} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${dueText(d)}. Erinnerung bearbeiten`}
              onPress={() => go({ pathname: '/erinnerung', params: { id: d.reminder.id } })}
              style={styles.dueTextBox}>
              <Text style={styles.dueTitle}>{dueText(d)}</Text>
              {d.reminder.note !== '' && <Text style={styles.dueNote}>{d.reminder.note}</Text>}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${reminderTitle(d.reminder)} erledigt`}
              disabled={completing === d.reminder.id}
              onPress={() => void complete(d)}
              style={({ pressed }) => [styles.dueButton, (pressed || completing === d.reminder.id) && ui.pressed]}>
              <Text style={styles.dueButtonText}>Erledigt</Text>
            </Pressable>
          </View>
        ))}

        <View accessibilityLiveRegion="polite" style={styles.dayInfo}>
          <Text style={styles.status}>{dayStatus(day, today, !!entry)}</Text>
          {dayReminders.map(({ reminder, done }) => (
            <View key={reminder.id} style={styles.reminderLine}>
              <BellIcon size={14} />
              <Text style={styles.reminderText}>
                {reminderTitle(reminder)}
                {done ? ' – erledigt' : ''}
              </Text>
            </View>
          ))}
          {lines.map((line) => (
            <Text key={line} style={styles.line}>
              {line}
            </Text>
          ))}
        </View>

        {(msg ?? flash) != null && <StatusMessage>{msg ?? flash}</StatusMessage>}

        <View style={styles.tiles}>
          {TILES.map((t) => (
            <Pressable
              key={t.id}
              accessibilityRole="button"
              accessibilityLabel={t.label}
              onPress={() => go(t.id === 'calendar' ? { pathname: '/kalender', params: { tag: day } } : t.id === 'trend' ? '/verlauf' : '/export')}
              style={({ pressed }) => [styles.tile, pressed && ui.pressed]}>
              <LineIcon d={t.icon} />
              <Text style={styles.tileText}>{t.lines}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton label={dayButtonLabel(day, today, !!entry)} onPress={() => {
            setMsg(null);
            setFlash(null);
            router.push({ pathname: '/tag/[date]', params: { date: day } });
          }} style={styles.mainButton} />
      </View>
    </SafeAreaView>
  );
}

/** z. B. "Heute: Impfung fällig" oder "Wurmkur fällig seit 01.12.2026" */
function dueText(d: DueReminder): string {
  const title = reminderTitle(d.reminder);
  return d.overdue ? `${title} fällig seit ${formatGermanDate(d.date)}` : `Heute: ${title} fällig`;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  month: {
    fontFamily: fonts.extraBold,
    fontSize: 19,
    color: colors.text,
  },
  scroll: {
    flex: 1,
  },
  main: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  avatar: {
    borderRadius: 90,
  },
  nameButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '100%',
  },
  name: {
    fontFamily: fonts.extraBold,
    fontSize: 32,
    color: colors.text,
    textAlign: 'center',
    flexShrink: 1,
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.textMuted,
    textAlign: 'center',
  },
  shared: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
  },
  notice: {
    alignSelf: 'stretch',
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.primary,
    padding: 12,
    gap: 6,
  },
  noticeText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  noticeButton: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  noticeButtonText: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.primary },
  invite: {
    alignSelf: 'stretch',
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceLight,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  inviteText: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  inviteLink: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.primary },
  dayInfo: {
    alignSelf: 'stretch',
    gap: 2,
  },
  due: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.reminder,
    borderRadius: 16,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 8,
  },
  dueTextBox: { flex: 1, minHeight: 44, justifyContent: 'center' },
  dueTitle: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.onPrimary },
  dueNote: { fontFamily: fonts.medium, fontSize: 14, color: colors.onPrimary },
  dueButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dueButtonText: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.reminder },
  reminderLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  reminderText: { fontFamily: fonts.bold, fontSize: 14, color: colors.reminder },
  status: {
    fontFamily: fonts.extraBold,
    fontSize: 15,
    color: colors.primary,
    textAlign: 'center',
  },
  line: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
  },
  tiles: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  tile: {
    flex: 1,
    minHeight: 92,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingVertical: 10,
  },
  tileText: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 8,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  mainButton: {
    width: '100%',
    maxWidth: 480,
  },
});
