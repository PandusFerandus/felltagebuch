import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Image, Platform } from 'react-native';

import { MAX_PHOTO_SIZE, type CropRect } from '@/data/photo-logic';

export type PickedImage = { uri: string; width: number; height: number };
export type PickResult = { kind: 'ok'; image: PickedImage } | { kind: 'cancelled' } | { kind: 'error'; message: string };
export type PhotoResult = { kind: 'ok'; dataUri: string } | { kind: 'error'; message: string };

/** Lässt ein Foto aufnehmen oder auswählen. Den Ausschnitt wählt man danach im eigenen Zuschneide-Fenster. */
export async function pickImage(source: 'camera' | 'library'): Promise<PickResult> {
  try {
    if (source === 'camera' && Platform.OS !== 'web') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        return { kind: 'error', message: 'Die Kamera ist nicht erlaubt. Du kannst das in den Einstellungen deines Handys ändern.' };
      }
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: false, quality: 1 };
    const result =
      source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled || !result.assets?.[0]) return { kind: 'cancelled' };
    const { uri, width, height } = result.assets[0];
    if (width > 0 && height > 0) return { kind: 'ok', image: { uri, width, height } };
    return { kind: 'ok', image: await measure(uri) };
  } catch {
    return { kind: 'error', message: 'Das Foto konnte nicht geladen werden. Bitte versuch es noch einmal.' };
  }
}

/** Ermittelt die Größe eines Bildes (z. B. des schon gespeicherten Profilbilds). */
export function measure(uri: string): Promise<PickedImage> {
  return new Promise((resolve, reject) => Image.getSize(uri, (width, height) => resolve({ uri, width, height }), reject));
}

/** Schneidet den gewählten Ausschnitt aus, verkleinert auf höchstens 512 px und gibt ein JPEG als Daten-URI zurück. */
export async function cropToProfilePhoto(image: PickedImage, crop: CropRect): Promise<PhotoResult> {
  try {
    const size = Math.min(crop.width, MAX_PHOTO_SIZE);
    const context = ImageManipulator.manipulate(image.uri);
    context.crop(crop);
    context.resize({ width: size, height: size });
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    if (!saved.base64) return { kind: 'error', message: 'Das Foto konnte nicht gespeichert werden.' };
    return { kind: 'ok', dataUri: `data:image/jpeg;base64,${saved.base64}` };
  } catch {
    return { kind: 'error', message: 'Das Foto konnte nicht zugeschnitten werden. Bitte versuch es noch einmal.' };
  }
}
