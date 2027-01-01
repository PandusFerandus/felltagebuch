import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { BellIcon } from '@/components/icons';
import { categoriesOf } from '@/data/catalog';
import { daysBetween, longDate, stripLabel, stripRange } from '@/data/dates';
import type { DateKey, DayEntry, Species } from '@/data/types';
import { colors, fonts } from '@/theme';

const DAY_WIDTH = 48;
const GAP = 6;
const STEP = DAY_WIDTH + GAP;
const SIDE = 16;
/** So viele Tage vor und nach heute sind sofort da; der Rest folgt kurz danach in Schritten. */
const FIRST_DAYS = 21;
const MORE_DAYS = 60;

type Props = {
  today: DateKey;
  selected: DateKey;
  entries: Record<DateKey, DayEntry>;
  species: Species;
  /** Tage mit Erinnerungen (Glocke) */
  reminderDays?: Set<DateKey>;
  onSelect(day: DateKey): void;
};

/**
 * Seitlich scrollbare Kalenderleiste. Beim Öffnen steht heute in der Mitte.
 *
 * Bewusst keine FlatList: Die zeichnet nur Tage, die sie laut Scroll-Meldung für sichtbar hält.
 * Ging die Meldung nach dem Sprung zu heute auf dem iPhone verloren, blieb die Leiste leer.
 * Hier werden die Tage um heute immer gezeichnet, unabhängig von Scroll-Meldungen.
 */
export function DayStrip({ today, selected, entries, species, reminderDays, onSelect }: Props) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const width = useRef(0);
  const contentReady = useRef(false);
  const [radius, setRadius] = useState(FIRST_DAYS);

  const entryDates = useMemo(() => Object.keys(entries), [entries]);
  const days = useMemo(() => {
    const { from, to } = stripRange(today, entryDates);
    return daysBetween(from, to);
  }, [today, entryDates]);
  const todayIndex = days.indexOf(today);

  const first = Math.max(0, todayIndex - radius);
  const last = Math.min(days.length - 1, todayIndex + radius);
  const complete = first === 0 && last === days.length - 1;

  useEffect(() => {
    if (complete) return;
    const timer = setTimeout(() => setRadius((r) => r + MORE_DAYS), 80);
    return () => clearTimeout(timer);
  }, [complete, radius]);

  const center = useCallback(() => {
    if (width.current <= 0 || !contentReady.current) return;
    const x = Math.max(0, SIDE + todayIndex * STEP + DAY_WIDTH / 2 - width.current / 2);
    scrollRef.current?.scrollTo({ x, animated: false });
  }, [todayIndex]);

  // Auch neu ausrichten, wenn sich der Anfang der Leiste oder das heutige Datum verschiebt.
  useEffect(() => {
    const frame = requestAnimationFrame(center);
    return () => cancelAnimationFrame(frame);
  }, [center, today]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      accessibilityLabel="Kalenderleiste, seitlich scrollen"
      showsHorizontalScrollIndicator={false}
      onLayout={(e: LayoutChangeEvent) => {
        const isFirst = width.current <= 0;
        width.current = e.nativeEvent.layout.width;
        if (isFirst) center();
      }}
      onContentSizeChange={(w) => {
        if (contentReady.current || w <= 0) return;
        contentReady.current = true;
        center();
      }}
      style={styles.list}
      contentContainerStyle={styles.content}>
      {/* Platzhalter halten die Gesamtbreite gleich, solange noch nicht alle Tage gezeichnet sind */}
      <View style={{ width: first * STEP }} />
      {days.slice(first, last + 1).map((day) => (
        <StripDay
          key={day}
          day={day}
          today={today}
          selected={day === selected}
          entry={entries[day]}
          species={species}
          bell={!!reminderDays?.has(day)}
          onSelect={onSelect}
        />
      ))}
      <View style={{ width: (days.length - 1 - last) * STEP }} />
    </ScrollView>
  );
}

type DayProps = {
  day: DateKey;
  today: DateKey;
  selected: boolean;
  entry: DayEntry | undefined;
  species: Species;
  bell: boolean;
  onSelect(day: DateKey): void;
};

const StripDay = memo(function StripDay({ day, today, selected, entry, species, bell, onSelect }: DayProps) {
  const dots = entry ? categoriesOf(species, entry.items) : [];
  const future = day > today;
  const bg = selected ? colors.surfaceLight : colors.card;
  return (
    <View style={styles.cell}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${day === today ? 'Heute, ' : ''}${longDate(day, today)}, ${entry ? 'mit Eintrag' : 'ohne Eintrag'}${bell ? ', mit Erinnerung' : ''}`}
        aria-selected={selected}
        onPress={() => onSelect(day)}
        style={[styles.day, { backgroundColor: bg, borderColor: selected ? colors.primary : bg }]}>
        <Text style={[styles.label, future && styles.future]}>{stripLabel(day, today)}</Text>
        <Text style={[styles.number, future && styles.future]}>{Number(day.slice(8))}</Text>
        <View style={styles.dots}>
          {bell && <BellIcon size={10} />}
          {dots.map((c) => (
            <View key={c.id} style={[styles.dot, { backgroundColor: c.color }]} />
          ))}
        </View>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  list: {
    flexGrow: 0,
    flexShrink: 0,
  },
  content: {
    paddingHorizontal: SIDE - GAP / 2,
    paddingTop: 2,
    paddingBottom: 10,
  },
  cell: {
    width: STEP,
    paddingHorizontal: GAP / 2,
  },
  day: {
    width: DAY_WIDTH,
    height: 76,
    borderRadius: 24,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.text,
  },
  number: {
    fontFamily: fonts.extraBold,
    fontSize: 17,
    color: colors.text,
  },
  future: {
    color: '#5F7066',
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
