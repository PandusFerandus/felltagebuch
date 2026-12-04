import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CheckIcon, ChevronDownIcon } from '@/components/icons';
import { colors, fonts, radius } from '@/theme';

type Option<T extends string> = { value: T; label: string };

/** Auswahlfeld wie ein Dropdown: Tippen öffnet eine Liste von unten. */
export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange(value: T): void;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const current = options.find((o) => o.value === value)?.label ?? '';
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current}. Ändern`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.box, pressed && styles.pressed]}>
        <Text style={styles.value}>{current}</Text>
        <ChevronDownIcon />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityLabel="Schließen" style={styles.backdrop} onPress={() => setOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <Text accessibilityRole="header" style={styles.sheetTitle}>
            {label}
          </Text>
          <ScrollView>
            {options.map((o) => {
              const selected = o.value === value;
              return (
                <Pressable
                  key={o.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}>
                  <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{o.label}</Text>
                  {selected && <CheckIcon size={18} />}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.text },
  box: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radius.small,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
  },
  value: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  pressed: { opacity: 0.8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(28,46,34,0.4)' },
  sheet: {
    maxHeight: '70%',
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    paddingTop: 16,
    paddingHorizontal: 16,
    gap: 8,
  },
  sheetTitle: { fontFamily: fonts.extraBold, fontSize: 18, color: colors.text, marginBottom: 4 },
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radius.small,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    marginBottom: 6,
  },
  optionSelected: { backgroundColor: colors.surfaceLight },
  optionText: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  optionTextSelected: { color: colors.primary },
});
