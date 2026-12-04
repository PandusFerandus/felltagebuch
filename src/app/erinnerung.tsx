import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SelectField } from '@/components/select-field';
import { Card, Field, PrimaryButton, ScreenHeader, SecondaryButton, StatusMessage } from '@/components/ui';
import { useAppData } from '@/data/app-data';
import { formatGermanDate, isDateKey } from '@/data/dates';
import {
  occurrencesBetween,
  parseDate,
  REMINDER_KINDS,
  REPEAT_UNITS,
  repeatLabel,
  type Reminder,
  type ReminderKind,
  type RepeatUnit,
} from '@/data/reminders';
import type { DateKey } from '@/data/types';
import { useToday } from '@/data/use-today';
import { colors, fonts } from '@/theme';

/** Auswahl "Wie oft?" – "…N" bedeutet: Anzahl selbst wählen */
type RepeatChoice = 'once' | 'week1' | 'weekN' | 'month1' | 'monthN' | 'year1';
const REPEAT_CHOICES: { value: RepeatChoice; label: string }[] = [
  { value: 'once', label: 'Einmalig' },
  { value: 'week1', label: 'Jede Woche' },
  { value: 'weekN', label: 'Alle paar Wochen …' },
  { value: 'month1', label: 'Jeden Monat' },
  { value: 'monthN', label: 'Alle paar Monate …' },
  { value: 'year1', label: 'Einmal im Jahr' },
];

const choiceOf = (unit: RepeatUnit, every: number): RepeatChoice =>
  unit === 'once' ? 'once' : unit === 'year' ? 'year1' : (`${unit}${every > 1 ? 'N' : '1'}` as RepeatChoice);

export default function ReminderScreen() {
  const { id, datum } = useLocalSearchParams<{ id?: string; datum?: string }>();
  const { loading, activeDog, reminders } = useAppData();
  const today = useToday();
  if (loading) return null;
  if (!activeDog) return <Redirect href="/" />;
  const existing = id ? reminders.find((r) => r.id === id) : undefined;
  if (id && !existing) return <Redirect href="/erinnerungen" />;
  const start: DateKey = existing?.startDate ?? (typeof datum === 'string' && isDateKey(datum) ? datum : today);
  return <ReminderForm key={existing?.id ?? 'neu'} dogId={activeDog.id} existing={existing} start={start} today={today} />;
}

function ReminderForm({ dogId, existing, start, today }: { dogId: string; existing?: Reminder; start: DateKey; today: DateKey }) {
  const { saveReminder, deleteReminder, setFlash } = useAppData();
  const [kind, setKind] = useState<ReminderKind>(existing?.kind ?? 'vaccination');
  const [customLabel, setCustomLabel] = useState(existing?.customLabel ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [choice, setChoice] = useState<RepeatChoice>(existing ? choiceOf(existing.unit, existing.every) : 'once');
  const [count, setCount] = useState(existing && existing.every > 1 ? existing.every : 2);
  const [date, setDate] = useState(formatGermanDate(start));
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const unit: RepeatUnit = choice === 'once' ? 'once' : choice.startsWith('week') ? 'week' : choice.startsWith('month') ? 'month' : 'year';
  const every = choice.endsWith('N') ? count : 1;
  const max = REPEAT_UNITS.find((u) => u.unit === unit)?.max ?? 1;
  const parsed = parseDate(date);
  const preview = parsed.ok ? occurrencesBetween({ unit, every, startDate: parsed.value }, parsed.value, '2100-12-31').slice(0, 3) : [];
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const touch = () => {
    setMsg(null);
    setConfirmDelete(false);
  };

  async function save() {
    if (kind === 'custom' && !customLabel.trim()) return setMsg('Bitte schreib, woran erinnert werden soll.');
    if (!parsed.ok) return setMsg(parsed.message);
    setBusy(true);
    try {
      await saveReminder({
        id: existing?.id,
        dogId,
        kind,
        customLabel: kind === 'custom' ? customLabel.trim() : '',
        note: note.trim(),
        unit,
        every,
        startDate: parsed.value,
        done: existing?.done ?? [],
      });
      setFlash('Erinnerung gespeichert.');
      goBack();
    } catch {
      setMsg('Das hat nicht geklappt. Bitte versuch es noch einmal.');
      setBusy(false);
    }
  }

  async function remove() {
    if (!existing) return;
    setBusy(true);
    try {
      await deleteReminder(existing.id);
      setFlash('Erinnerung gelöscht.');
      goBack();
    } catch {
      setMsg('Das hat nicht geklappt. Bitte versuch es noch einmal.');
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={existing ? 'Erinnerung bearbeiten' : 'Neue Erinnerung'} onBack={goBack} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <SelectField
            label="Woran erinnern?"
            value={kind}
            options={REMINDER_KINDS.map((k) => ({ value: k.kind, label: k.label }))}
            onChange={(v) => {
              setKind(v);
              touch();
            }}
          />
          {kind === 'custom' && (
            <Field
              label="Eigene Erinnerung"
              value={customLabel}
              onChangeText={(t) => {
                setCustomLabel(t);
                touch();
              }}
              placeholder="z. B. Krallen schneiden"
              maxLength={60}
            />
          )}
          <Field
            label="Notiz (freiwillig)"
            value={note}
            onChangeText={(t) => {
              setNote(t);
              touch();
            }}
            placeholder={kind === 'medication' ? 'z. B. Name und Dosierung' : kind === 'vaccination' ? 'z. B. Tollwut' : 'z. B. Praxis oder Mittel'}
            maxLength={200}
          />

          <SelectField
            label="Wie oft?"
            value={choice}
            options={REPEAT_CHOICES}
            onChange={(v) => {
              setChoice(v);
              touch();
            }}
          />
          {choice.endsWith('N') && (
            <View style={styles.stepper}>
              <StepButton label="−" a11y="Weniger" disabled={count <= 2} onPress={() => setCount((c) => Math.max(2, c - 1))} />
              <Text style={styles.stepperValue} accessibilityLiveRegion="polite">
                {repeatLabel(unit, count)}
              </Text>
              <StepButton label="+" a11y="Mehr" disabled={count >= max} onPress={() => setCount((c) => Math.min(max, c + 1))} />
            </View>
          )}

          <Field
            label={unit === 'once' ? 'Wann?' : 'Erster Termin'}
            value={date}
            onChangeText={(t) => {
              setDate(t);
              touch();
            }}
            placeholder="TT.MM.JJJJ"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
          {preview.length > 0 && (
            <Text style={styles.preview}>
              {unit === 'once' ? 'Termin: ' : 'Nächste Termine: '}
              {preview.map((d) => formatGermanDate(d)).join(', ')}
              {preview[0] < today ? '\nTermine in der Vergangenheit erscheinen als fällig, bis du sie erledigst.' : ''}
            </Text>
          )}

          {msg != null && <StatusMessage>{msg}</StatusMessage>}
          <PrimaryButton label="Erinnerung speichern" onPress={save} disabled={busy} />

          {existing &&
            (confirmDelete ? (
              <Card>
                <Text style={styles.confirmText}>Diese Erinnerung wirklich löschen? Bereits eingetragene Tage bleiben erhalten.</Text>
                <PrimaryButton small label="Ja, löschen" onPress={remove} disabled={busy} />
                <SecondaryButton label="Abbrechen" onPress={() => setConfirmDelete(false)} />
              </Card>
            ) : (
              <SecondaryButton label="Erinnerung löschen" onPress={() => setConfirmDelete(true)} />
            ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function StepButton({ label, a11y, onPress, disabled }: { label: string; a11y: string; onPress(): void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.stepButton, (pressed || disabled) && styles.stepDisabled]}>
      <Text style={styles.stepButtonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { gap: 14, paddingHorizontal: 16, paddingBottom: 32 },
  preview: { fontFamily: fonts.medium, fontSize: 14, color: colors.reminder },
  confirmText: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepperValue: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  stepButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: { opacity: 0.45 },
  stepButtonText: { fontFamily: fonts.extraBold, fontSize: 24, color: colors.primary, lineHeight: 28 },
});
