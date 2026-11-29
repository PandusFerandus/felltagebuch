import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { colors, fonts, radius } from '@/theme';

import { BackIcon, CheckIcon, EyeIcon } from './icons';

export function PrimaryButton({
  label,
  onPress,
  disabled,
  small,
  style,
}: {
  label: string;
  onPress(): void;
  disabled?: boolean;
  /** Kleinere Ausführung, z. B. innerhalb einer Karte */
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.primary, small && styles.primarySmall, (pressed || disabled) && styles.pressed, style]}>
      <Text style={[styles.primaryText, small && styles.primaryTextSmall]}>{label}</Text>
    </Pressable>
  );
}

/** Heller Knopf mit grüner Schrift für Nebenaktionen. */
export function SecondaryButton({ label, onPress, style }: { label: string; onPress(): void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.secondary, pressed && styles.pressed, style]}>
      <Text style={styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

/** Beschriftetes Eingabefeld. */
export function Field({ label, multiline, secureTextEntry, ...input }: { label: string } & TextInputProps) {
  // Bei Passwörtern gibt es einen Knopf, mit dem man die Eingabe lesbar machen kann.
  const [visible, setVisible] = useState(false);
  const textInput = (
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={colors.textMuted}
      multiline={multiline}
      textAlignVertical={multiline ? 'top' : 'center'}
      secureTextEntry={secureTextEntry && !visible}
      {...input}
      style={[styles.input, multiline && styles.inputMulti, secureTextEntry && styles.inputWithButton, input.style]}
    />
  );
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {secureTextEntry ? (
        <View>
          {textInput}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Passwort verbergen' : 'Passwort anzeigen'}
            onPress={() => setVisible((v) => !v)}
            hitSlop={6}
            style={({ pressed }) => [styles.eyeButton, pressed && styles.pressed]}>
            <EyeIcon crossed={visible} />
          </Pressable>
        </View>
      ) : (
        textInput
      )}
    </View>
  );
}

/** Antippbare Auswahl wie "Keine" oder "Nicht bekannt". Erneutes Tippen hebt sie wieder auf. */
export function ChoiceChip({ label, selected, onPress }: { label: string; selected: boolean; onPress(): void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}>
      {selected && <CheckIcon size={14} />}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

/** Weiße Karte */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Kopfzeile von Unterseiten mit Zurück-Knopf und Titel. */
export function ScreenHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <View style={styles.header}>
      {onBack && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Zurück"
          onPress={onBack}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
          <BackIcon />
        </Pressable>
      )}
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

/** Kurzer Hinweis, der Bildschirmlesern vorgelesen wird. */
export function StatusMessage({ children }: { children: ReactNode }) {
  return (
    <Text role="status" accessibilityLiveRegion="polite" style={styles.msg}>
      {children}
    </Text>
  );
}

export const styles = StyleSheet.create({
  primary: {
    minHeight: 64,
    borderRadius: radius.button,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryText: {
    fontFamily: fonts.extraBold,
    fontSize: 19,
    color: colors.onPrimary,
    textAlign: 'center',
  },
  primarySmall: {
    minHeight: 48,
    borderRadius: 24,
  },
  primaryTextSmall: {
    fontSize: 16,
  },
  secondary: {
    minHeight: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  secondaryText: {
    fontFamily: fonts.extraBold,
    fontSize: 16,
    color: colors.primary,
    textAlign: 'center',
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 15,
    color: colors.text,
  },
  input: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.text,
  },
  inputWithButton: {
    paddingRight: 52,
  },
  eyeButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.text,
  },
  chipTextSelected: {
    color: colors.onPrimary,
  },
  inputMulti: {
    minHeight: 80,
    paddingTop: 10,
    paddingBottom: 10,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: 16,
    gap: 8,
  },
  pressed: {
    opacity: 0.8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: radius.small,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fonts.extraBold,
    fontSize: 21,
    color: colors.text,
  },
  msg: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
});
