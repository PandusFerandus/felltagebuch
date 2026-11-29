import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ui';
import { legalPage, type LegalPageId } from '@/legal/legal';
import { colors, fonts, radius } from '@/theme';

/** Zeigt Impressum oder Datenschutzerklärung als lesbare Seite. */
export function LegalScreen({ page }: { page: LegalPageId }) {
  const { title, sections } = legalPage(page);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={title} onBack={back} />
      <ScrollView contentContainerStyle={styles.content}>
        {sections.map((s) => (
          <View key={s.title} style={styles.card}>
            <Text accessibilityRole="header" style={styles.heading}>
              {s.title}
            </Text>
            {s.blocks.map((b, i) =>
              b.kind === 'address' ? (
                <Text key={i} style={styles.text}>
                  {b.lines.join('\n')}
                </Text>
              ) : (
                <Text key={i} style={styles.text}>
                  {b.text}
                </Text>
              ),
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { gap: 12, paddingHorizontal: 16, paddingBottom: 24 },
  card: { backgroundColor: colors.card, borderRadius: radius.card, padding: 16, gap: 8 },
  heading: { fontFamily: fonts.extraBold, fontSize: 17, color: colors.text },
  text: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: colors.text },
});
