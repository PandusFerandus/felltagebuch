import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { colors } from '@/theme';

export function SettingsIcon({ size = 26, color = colors.primary }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={12} r={3} />
      <Path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
      <Circle cx={12} cy={12} r={7} />
    </Svg>
  );
}

export function PawIcon({ size = 104, color = colors.primary }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <G fill={color}>
        <Ellipse cx={11} cy={21} rx={4.5} ry={6} />
        <Ellipse cx={19} cy={12} rx={4.5} ry={6} />
        <Ellipse cx={29} cy={12} rx={4.5} ry={6} />
        <Ellipse cx={37} cy={21} rx={4.5} ry={6} />
        <Path d="M24 22c7 0 13 8 12 13-1 5-7 3-12 3s-11 2-12-3c-1-5 5-13 12-13z" />
      </G>
    </Svg>
  );
}

type IconProps = { size?: number; color?: string };

export function ChevronDownIcon({ size = 22, color = colors.primary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 9l6 6 6-6" />
    </Svg>
  );
}

export function BackIcon({ size = 24, color = colors.primary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M15 5l-7 7 7 7" />
    </Svg>
  );
}

/** Einfaches Strich-Symbol aus einem SVG-Pfad (für die Kacheln der Startseite). */
export function LineIcon({ d, size = 28, color = colors.primary }: IconProps & { d: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
    </Svg>
  );
}

export function CheckIcon({ size = 16, color = colors.onPrimary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 12.5l4.5 4.5L19 7.5" />
    </Svg>
  );
}

export function CameraIcon({ size = 22, color = colors.onPrimary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <Circle cx={12} cy={13} r={3.5} />
    </Svg>
  );
}

export function EyeIcon({ size = 24, color = colors.primary, crossed = false }: IconProps & { crossed?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <Circle cx={12} cy={12} r={3} />
      {crossed && <Path d="M4 4l16 16" />}
    </Svg>
  );
}

/** Glocke für Erinnerungen */
export function BellIcon({ size = 24, color = colors.reminder }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color} stroke={color} strokeWidth={1.5} strokeLinejoin="round">
      <Path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 16a1 1 0 0 0 .9 1.5h13.6a1 1 0 0 0 .9-1.5L18 12.6V9a6 6 0 0 0-6-6z" />
      <Path d="M9.5 19.5a2.5 2.5 0 0 0 5 0z" />
    </Svg>
  );
}
