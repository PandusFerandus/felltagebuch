/** Größte Kantenlänge des gespeicherten Profilbilds in Pixeln. */
export const MAX_PHOTO_SIZE = 512;

/** Quadratischer Ausschnitt aus der Bildmitte und Zielgröße (höchstens 512 px). */
export function squareCrop(width: number, height: number, max = MAX_PHOTO_SIZE) {
  const side = Math.floor(Math.min(width, height));
  return {
    crop: {
      originX: Math.floor((width - side) / 2),
      originY: Math.floor((height - side) / 2),
      width: side,
      height: side,
    },
    size: Math.min(side, max),
  };
}

// --- Ausschnitt selbst wählen ---------------------------------------------
// Das Bild liegt in einem quadratischen Rahmen der Kantenlänge `frame` (in Bildschirmpunkten).
// `scale` = Bildschirmpunkte je Bildpixel, (x, y) = Lage der linken oberen Bildecke im Rahmen.

export type CropView = { x: number; y: number; scale: number };
export type CropRect = { originX: number; originY: number; width: number; height: number };

export const MAX_ZOOM = 4;

/** Kleinster Maßstab, bei dem das Bild den Rahmen gerade ganz ausfüllt. */
export function coverScale(width: number, height: number, frame: number) {
  return frame / Math.min(width, height);
}

/** Hält das Bild so, dass im Rahmen keine leeren Ränder entstehen. */
export function clampView(v: CropView, width: number, height: number, frame: number): CropView {
  const min = coverScale(width, height, frame);
  const scale = Math.min(Math.max(v.scale, min), min * MAX_ZOOM);
  const clamp = (pos: number, size: number) => Math.min(0, Math.max(frame - size * scale, pos));
  return { scale, x: clamp(v.x, width), y: clamp(v.y, height) };
}

/** Anfangsansicht: ganz ausgefüllt und mittig. */
export function initialView(width: number, height: number, frame: number): CropView {
  const scale = coverScale(width, height, frame);
  return { scale, x: (frame - width * scale) / 2, y: (frame - height * scale) / 2 };
}

/** Zoomt um die Rahmenmitte herum. */
export function zoomView(v: CropView, factor: number, width: number, height: number, frame: number): CropView {
  const c = frame / 2;
  const scale = v.scale * factor;
  return clampView({ scale, x: c - (c - v.x) * (scale / v.scale), y: c - (c - v.y) * (scale / v.scale) }, width, height, frame);
}

/** Welcher Bildausschnitt (in Bildpixeln) gerade im Rahmen zu sehen ist. */
export function cropFromView(v: CropView, width: number, height: number, frame: number): CropRect {
  const side = Math.max(1, Math.min(Math.round(frame / v.scale), Math.floor(Math.min(width, height))));
  const originX = Math.min(Math.max(0, Math.round(-v.x / v.scale)), Math.floor(width) - side);
  const originY = Math.min(Math.max(0, Math.round(-v.y / v.scale)), Math.floor(height) - side);
  return { originX, originY, width: side, height: side };
}
