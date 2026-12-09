import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Field, PrimaryButton, ScreenHeader, StatusMessage } from '@/components/ui';
import { useAppData } from '@/data/app-data';
import { DAYS_BEFORE } from '@/data/device-options';
import { parseTime } from '@/data/dog-details';
import { notificationsSupported, ensureNotificationPermission } from '@/lib/notifications';
import { colors, fonts, radius } from '@/theme';

/** Einstellungen → Benachrichtigungen: am Tag der Erinnerung und/oder 3 Tage vorher, zur gewählten Uhrzeit. */
export default function NotificationsScreen() {
  const { deviceOptions, setDeviceOptions } = useAppData();
  const [time, setTime] = useState(deviceOptions.notifyTime);
  const [msg, setMsg] = useState<string | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  async function toggle(key: 'notifyDayOf' | 'notifyBefore', value: boolean) {
    setMsg(null);
    if (value && !(await ensureNotificationPermission())) {
      setMsg('Mitteilungen sind für Felltagebuch nicht erlaubt. Du kannst sie in den Einstellungen deines Handys einschalten.');
      return;
    }
    await setDeviceOptions({ [key]: value });
  }

  async function saveTime() {
    const parsed = parseTime(time);
    if (!parsed) {
      setMsg('Bitte gib die Uhrzeit so ein: z. B. 9:00 oder 18:30.');
      return;
    }
    setTime(parsed);
    await setDeviceOptions({ notifyTime: parsed });
    setMsg(`Benachrichtigungen kommen jetzt um ${parsed} Uhr.`);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Benachrichtigungen" onBack={back} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!notificationsSupported ? (
          <Text style={styles.intro}>Benachrichtigungen gibt es nur in der App auf dem Handy, nicht im Browser.</Text>
        ) : (
          <>
            <Text style={styles.intro}>
              Das Handy erinnert dich an fällige Erinnerungen – auch wenn die App geschlossen ist. Gilt für alle Hunde und nur für dieses
              Handy.
            </Text>
            <View style={styles.card}>
              <Row
                label="Am Tag der Erinnerung"
                value={deviceOptions.notifyDayOf}
                onChange={(v) => void toggle('notifyDayOf', v)}
              />
              <View style={styles.divider} />
              <Row
                label={`${DAYS_BEFORE} Tage vorher`}
                value={deviceOptions.notifyBefore}
                onChange={(v) => void toggle('notifyBefore', v)}
              />
            </View>
            <Field
              label="Uhrzeit"
              value={time}
              onChangeText={(t) => {
                setTime(t);
                setMsg(null);
              }}
              placeholder="z. B. 9:00"
              keyboardType="numbers-and-punctuation"
              maxLength={9}
            />
            <PrimaryButton small label="Uhrzeit speichern" onPress={() => void saveTime()} disabled={time === deviceOptions.notifyTime} />
          </>
        )}
        {msg != null && <StatusMessage>{msg}</StatusMessage>}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, onChange }: { label: string; value: boolean; onChange(v: boolean): void }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.primary, false: colors.border }}
        thumbColor={colors.card}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { gap: 14, paddingHorizontal: 16, paddingBottom: 32 },
  intro: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted },
  card: { backgroundColor: colors.card, borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  rowLabel: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  divider: { height: 1, backgroundColor: colors.border },
});
