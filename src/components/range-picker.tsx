import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { RANGE_LABELS, RANGE_MONTHS, type RangeMonths } from '@/data/month-logic';
import { colors, fonts } from '@/theme';

/** Auswahl des Zeitraums: Letzter Monat, Letzte 3 / 6 / 12 Monate. */
export function RangePicker({ value, onChange }: { value: RangeMonths; onChange(v: RangeMonths): void }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
      accessibilityRole="radiogroup"
      accessibilityLabel="Zeitraum">
      {RANGE_MONTHS.map((m) => {
        const selected = m === value;
        return (
          <Pressable
            key={m}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(m)}
            style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}>
            <Text style={[styles.text, selected && styles.selectedText]}>{RANGE_LABELS[m]}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: { gap: 8, paddingHorizontal: 16, paddingBottom: 10 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  text: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.text },
  selectedText: { color: '#FFFFFF' },
  pressed: { opacity: 0.8 },
});
