import { useMemo, useRef, useState } from 'react';
import { Image, Modal, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui';
import { clampView, cropFromView, initialView, zoomView, type CropRect, type CropView } from '@/data/photo-logic';
import type { PickedImage } from '@/lib/pick-photo';
import { colors, fonts } from '@/theme';

type Props = {
  image: PickedImage | null;
  busy?: boolean;
  onCancel(): void;
  onDone(crop: CropRect): void;
};

/** Fenster zum Zuschneiden: Bild mit dem Finger verschieben, mit zwei Fingern oder + / − zoomen. */
export function PhotoCropper({ image, busy, onCancel, onDone }: Props) {
  return (
    <Modal visible={!!image} animationType="slide" onRequestClose={onCancel}>
      {image && <CropperBody key={image.uri} image={image} busy={busy} onCancel={onCancel} onDone={onDone} />}
    </Modal>
  );
}

function distance(e: GestureResponderEvent) {
  const [a, b] = e.nativeEvent.touches;
  return a && b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0;
}

function CropperBody({ image, busy, onCancel, onDone }: Props & { image: PickedImage }) {
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const frame = Math.max(200, Math.min(screenW - 32, screenH - 320, 420));
  const { width: W, height: H } = image;
  const [view, setView] = useState<CropView>(() => initialView(W, H, frame));
  const viewRef = useRef(view);
  viewRef.current = view;
  const start = useRef<{ view: CropView; pinch: number }>({ view, pinch: 0 });

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          start.current = { view: viewRef.current, pinch: distance(e) };
        },
        onPanResponderMove: (e, g) => {
          const pinch = distance(e);
          if (pinch > 0) {
            // Zwei Finger: zoomen
            if (!start.current.pinch) start.current = { view: viewRef.current, pinch };
            else setView(zoomView(start.current.view, pinch / start.current.pinch, W, H, frame));
            return;
          }
          if (start.current.pinch) start.current = { view: viewRef.current, pinch: 0 };
          const s = start.current.view;
          setView(clampView({ ...s, x: s.x + g.dx, y: s.y + g.dy }, W, H, frame));
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [W, H, frame],
  );

  const zoom = (factor: number) => setView((v) => zoomView(v, factor, W, H, frame));

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
      <Text accessibilityRole="header" style={styles.title}>
        Ausschnitt wählen
      </Text>
      <Text style={styles.hint}>Verschiebe das Bild mit dem Finger. Zum Vergrößern zwei Finger spreizen oder + tippen.</Text>

      <View
        style={[styles.frame, { width: frame, height: frame }]}
        accessibilityLabel="Bildausschnitt"
        {...responder.panHandlers}>
        <Image
          source={{ uri: image.uri }}
          style={{ position: 'absolute', left: view.x, top: view.y, width: W * view.scale, height: H * view.scale }}
          resizeMode="stretch"
        />
        {/* Abdunkeln außerhalb des Kreises zeigt, wie das runde Profilbild aussieht. */}
        <View pointerEvents="none" style={[styles.mask, { width: frame * 2, height: frame * 2, borderRadius: frame, borderWidth: frame / 2, left: -frame / 2, top: -frame / 2 }]} />
      </View>

      <View style={styles.zoomRow}>
        <ZoomButton label="−" accessibilityLabel="Verkleinern" onPress={() => zoom(1 / 1.25)} />
        <ZoomButton label="+" accessibilityLabel="Vergrößern" onPress={() => zoom(1.25)} />
      </View>

      <View style={styles.actions}>
        <PrimaryButton label={busy ? 'Wird gespeichert …' : 'Übernehmen'} disabled={busy} onPress={() => onDone(cropFromView(view, W, H, frame))} />
        <Pressable accessibilityRole="button" onPress={onCancel} disabled={busy} style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
          <Text style={styles.cancelText}>Abbrechen</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ZoomButton({ label, accessibilityLabel, onPress }: { label: string; accessibilityLabel: string; onPress(): void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.zoomButton, pressed && styles.pressed]}>
      <Text style={styles.zoomText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.text, alignItems: 'center', paddingHorizontal: 16, gap: 16 },
  title: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.onPrimary },
  hint: { fontFamily: fonts.medium, fontSize: 15, color: colors.surfaceLight, textAlign: 'center' },
  frame: { overflow: 'hidden', backgroundColor: '#000', borderRadius: 8 },
  mask: { position: 'absolute', borderColor: 'rgba(28,46,34,0.6)' },
  zoomRow: { flexDirection: 'row', gap: 24 },
  zoomButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomText: { fontFamily: fonts.extraBold, fontSize: 26, color: colors.primary, lineHeight: 30 },
  actions: { alignSelf: 'stretch', gap: 8, marginTop: 'auto' },
  cancel: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.onPrimary },
  pressed: { opacity: 0.8 },
});
