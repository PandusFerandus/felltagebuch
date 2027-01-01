import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { CameraIcon } from '@/components/icons';
import { PhotoCropper } from '@/components/photo-cropper';
import { PhotoSheet } from '@/components/photo-sheet';
import { Card, ChoiceChip, Field, PrimaryButton, ScreenHeader, SecondaryButton, StatusMessage } from '@/components/ui';
import { useAppData } from '@/data/app-data';
import { ageLabel, formatGermanDate, parseBirthday } from '@/data/dates';
import {
  CHOICE_LABELS,
  emptyKeeper,
  MAX_KEEPERS,
  MAX_PORTIONS,
  normalizeDetails,
  parseTime,
  SEX_LABELS,
  type DogDetails,
  type DogSex,
  type KnownStatus,
} from '@/data/dog-details';
import type { CropRect } from '@/data/photo-logic';
import type { Dog } from '@/data/types';
import { useToday } from '@/data/use-today';
import { cropToProfilePhoto, measure, pickImage, type PickedImage } from '@/lib/pick-photo';
import { colors, fonts } from '@/theme';

type KeeperForm = { name: string; birthday: string; residence: string; phone: string };

type Form = {
  name: string;
  birthday: string;
  sex: DogSex;
  neutered: boolean;
  breed: string;
  chipNumber: string;
  foodType: string;
  foodAmount: string;
  portions: number | null;
  times: string[];
  anyTime: boolean;
  medicationStatus: KnownStatus;
  medication: string;
  medicationDose: string;
  medicationFrequency: string;
  conditionsStatus: KnownStatus;
  conditions: string;
  vetPractice: string;
  vetAddress: string;
  vetPhone: string;
  keepers: KeeperForm[];
  emergencyName: string;
  emergencyAddress: string;
  emergencyPhone: string;
  info: string;
};

type TextKey = {
  [K in keyof Form]: Form[K] extends string ? K : never;
}[keyof Form];

const emptyKeeperForm = (): KeeperForm => ({ name: '', birthday: '', residence: '', phone: '' });

const toForm = (dog: Dog): Form => {
  const d = normalizeDetails(dog.details);
  // Ältere Profile: Angaben ohne gewählten Status gelten als "Ja".
  const hasMedication = [dog.medication, d.medicationDose, d.medicationFrequency].some((v) => v.trim());
  return {
    name: dog.name,
    birthday: formatGermanDate(dog.birthday),
    sex: d.sex,
    neutered: d.neutered,
    breed: dog.breed,
    chipNumber: d.chipNumber,
    foodType: dog.foodType,
    foodAmount: dog.foodAmount,
    portions: d.feedingPortions,
    times: Array.from({ length: d.feedingPortions ?? 0 }, (_, i) => d.feedingTimes[i] ?? ''),
    anyTime: d.feedingAnyTime,
    medicationStatus: d.medicationStatus || (hasMedication ? 'yes' : ''),
    medication: dog.medication,
    medicationDose: d.medicationDose,
    medicationFrequency: d.medicationFrequency,
    conditionsStatus: d.conditionsStatus || (d.conditions.trim() ? 'yes' : ''),
    conditions: d.conditions,
    vetPractice: dog.vet.practice,
    vetAddress: dog.vet.address,
    vetPhone: dog.vet.phone,
    // Ein leeres Formular für die erste Person ist immer zu sehen.
    keepers: d.keepers.length
      ? d.keepers.map((k) => ({ name: k.name, birthday: formatGermanDate(k.birthday), residence: k.residence, phone: k.phone }))
      : [emptyKeeperForm()],
    emergencyName: d.emergencyContact.name,
    emergencyAddress: d.emergencyContact.address,
    emergencyPhone: d.emergencyContact.phone,
    info: dog.info,
  };
};

/** Kurze Bestätigungen; sie verschwinden von selbst oder beim Scrollen. */
const SAVED = 'Profil gespeichert.';
const PHOTO_SAVED = 'Profilbild gespeichert.';
const PHOTO_REMOVED = 'Profilbild entfernt.';
const CONFIRMATIONS: readonly string[] = [SAVED, PHOTO_SAVED, PHOTO_REMOVED];

const hasEmergency = (f: Form) => [f.emergencyName, f.emergencyAddress, f.emergencyPhone].some((v) => v.trim());

export default function ProfileScreen() {
  const { loading, activeDog } = useAppData();
  if (loading) return null;
  if (!activeDog) return <Redirect href="/" />;
  return <ProfileForm key={activeDog.id} dog={activeDog} />;
}

function ProfileForm({ dog }: { dog: Dog }) {
  const { updateDog } = useAppData();
  const today = useToday();
  const [form, setForm] = useState<Form>(() => toForm(dog));
  const [saved, setSaved] = useState<Form>(() => toForm(dog));
  const [msg, setMsg] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [cropImage, setCropImage] = useState<PickedImage | null>(null);
  const [cropping, setCropping] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(() => hasEmergency(toForm(dog)));
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  useEffect(() => {
    if (msg == null || !CONFIRMATIONS.includes(msg)) return;
    const timer = setTimeout(() => setMsg(null), 4000);
    return () => clearTimeout(timer);
  }, [msg]);

  const change = (fn: (f: Form) => Form) => {
    setForm(fn);
    setMsg(null);
    setConfirmLeave(false);
  };
  const set = (key: TextKey) => (text: string) => change((f) => ({ ...f, [key]: text }));
  const setKeeper = (index: number, key: keyof KeeperForm) => (text: string) =>
    change((f) => ({ ...f, keepers: f.keepers.map((k, i) => (i === index ? { ...k, [key]: text } : k)) }));
  const setPortions = (n: number | null) =>
    change((f) => ({ ...f, portions: n, times: Array.from({ length: n ?? 0 }, (_, i) => f.times[i] ?? '') }));
  const toggleStatus = (key: 'medicationStatus' | 'conditionsStatus', value: KnownStatus) =>
    change((f) => ({ ...f, [key]: f[key] === value ? '' : value }));

  const birthday = parseBirthday(form.birthday, today);
  const age = birthday.ok && birthday.value ? ageLabel(birthday.value, today) : '';
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  async function save(): Promise<boolean> {
    const name = form.name.trim();
    if (!name) {
      setMsg('Bitte gib einen Namen ein.');
      return false;
    }
    if (!birthday.ok) {
      setMsg(birthday.message);
      return false;
    }
    const times: string[] = [];
    for (const [i, raw] of form.times.entries()) {
      const time = form.anyTime ? '' : parseTime(raw);
      if (time === null) {
        setMsg(`Bitte prüfe die Uhrzeit der ${i + 1}. Portion, z. B. 7:30 oder 18:00.`);
        return false;
      }
      times.push(time);
    }
    const t = (s: string) => s.trim();
    const keepers: DogDetails['keepers'] = [];
    for (const [i, k] of form.keepers.entries()) {
      if (![k.name, k.birthday, k.residence, k.phone].some((v) => v.trim())) continue;
      const born = parseBirthday(k.birthday, today, '1900-01-01');
      if (!born.ok) {
        setMsg(`Halter*in${form.keepers.length > 1 ? ` ${i + 1}` : ''}: ${born.message.replace('den Geburtstag', 'das Geburtsdatum').replace('des Geburtstags', 'des Geburtsdatums').replace('Der Geburtstag', 'Das Geburtsdatum')}`);
        return false;
      }
      keepers.push({ ...emptyKeeper(), name: t(k.name), birthday: born.value, residence: t(k.residence), phone: t(k.phone) });
    }
    const medKnown = form.medicationStatus === 'yes';
    const details: DogDetails = {
      sex: form.sex,
      neutered: form.neutered,
      feedingPortions: form.portions,
      feedingTimes: times,
      feedingAnyTime: form.anyTime,
      medicationStatus: form.medicationStatus,
      medicationDose: medKnown ? t(form.medicationDose) : '',
      medicationFrequency: medKnown ? t(form.medicationFrequency) : '',
      conditionsStatus: form.conditionsStatus,
      conditions: form.conditionsStatus === 'yes' ? t(form.conditions) : '',
      chipNumber: t(form.chipNumber),
      keepers,
      emergencyContact: { name: t(form.emergencyName), address: t(form.emergencyAddress), phone: t(form.emergencyPhone) },
    };
    try {
      await updateDog(dog.id, {
        name,
        birthday: birthday.value,
        breed: t(form.breed),
        medication: medKnown ? t(form.medication) : '',
        foodType: t(form.foodType),
        foodAmount: t(form.foodAmount),
        vet: { practice: t(form.vetPractice), address: t(form.vetAddress), phone: t(form.vetPhone) },
        info: t(form.info),
        details,
      });
      const next = toForm({
        ...dog,
        name,
        birthday: birthday.value,
        breed: t(form.breed),
        medication: medKnown ? t(form.medication) : '',
        foodType: t(form.foodType),
        foodAmount: t(form.foodAmount),
        vet: { practice: t(form.vetPractice), address: t(form.vetAddress), phone: t(form.vetPhone) },
        info: t(form.info),
        details,
      });
      setForm(next);
      setSaved(next);
      Keyboard.dismiss();
      setMsg(SAVED);
      return true;
    } catch {
      setMsg('Das hat nicht geklappt. Bitte versuch es noch einmal.');
      return false;
    }
  }

  async function choosePhoto(source: 'camera' | 'library') {
    setSheet(false);
    // Erst warten, bis die Auswahl geschlossen ist – sonst öffnet iOS die Mediathek bzw. Kamera nicht.
    await waitForSheetClose();
    const res = await pickImage(source);
    if (res.kind === 'cancelled') return;
    if (res.kind === 'error') {
      setMsg(res.message);
      return;
    }
    setCropImage(res.image);
  }

  async function editPhoto() {
    setSheet(false);
    try {
      const image = await measure(dog.photo);
      // Kurz warten, bis die Auswahl geschlossen ist (sonst öffnet iOS das nächste Fenster nicht).
      await waitForSheetClose();
      setCropImage(image);
    } catch {
      setMsg('Das Profilbild konnte nicht geöffnet werden.');
    }
  }

  async function applyCrop(crop: CropRect) {
    if (!cropImage) return;
    setCropping(true);
    const res = await cropToProfilePhoto(cropImage, crop);
    setCropping(false);
    setCropImage(null);
    if (res.kind === 'error') {
      setMsg(res.message);
      return;
    }
    await updateDog(dog.id, { photo: res.dataUri });
    setMsg(PHOTO_SAVED);
  }

  async function removePhoto() {
    setSheet(false);
    await updateDog(dog.id, { photo: '' });
    setMsg(PHOTO_REMOVED);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Hundeprofil" onBack={() => (dirty ? setConfirmLeave(true) : leave())} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onScrollBeginDrag={() => {
            if (!dirty) setMsg(null);
          }}>
          {confirmLeave && (
            <Card>
              <Text style={styles.confirmText}>Du hast Änderungen, die noch nicht gespeichert sind.</Text>
              <PrimaryButton small label="Speichern und zurück" onPress={async () => (await save()) && leave()} />
              <SecondaryButton label="Ohne Speichern zurück" onPress={leave} />
            </Card>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Profilbild ändern"
            onPress={() => {
              setMsg(null);
              setSheet(true);
            }}
            style={styles.photoButton}>
            <Avatar photo={dog.photo} size={150} />
            <View style={styles.cameraBadge}>
              <CameraIcon />
            </View>
          </Pressable>
          <SecondaryButton
            label="Als PDF teilen"
            style={styles.pdfButton}
            onPress={() => {
              if (dirty) {
                setMsg('Bitte speichere zuerst deine Änderungen.');
                return;
              }
              router.push('/profil-teilen');
            }}
          />

          <Field label="Hundename" value={form.name} onChangeText={set('name')} maxLength={40} autoCapitalize="words" />
          <Field
            label="Geburtstag"
            value={form.birthday}
            onChangeText={set('birthday')}
            placeholder="TT.MM.JJJJ"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
          <Text style={styles.age}>Alter: {age || 'noch nicht angegeben'}</Text>
          <Text style={styles.label}>Geschlecht</Text>
          <View style={styles.chips}>
            {(['male', 'female'] as const).map((v) => (
              <ChoiceChip
                key={v}
                label={SEX_LABELS[v]}
                selected={form.sex === v}
                onPress={() => change((f) => ({ ...f, sex: f.sex === v ? '' : v }))}
              />
            ))}
            <ChoiceChip label="Kastriert" selected={form.neutered} onPress={() => change((f) => ({ ...f, neutered: !f.neutered }))} />
          </View>
          <Field label="Rasse" value={form.breed} onChangeText={set('breed')} maxLength={60} />
          <Field label="Chip-Nummer" value={form.chipNumber} onChangeText={set('chipNumber')} keyboardType="number-pad" maxLength={40} />

          {form.keepers.map((k, i) => (
            <View key={i} style={styles.keeper}>
              <Text accessibilityRole="header" style={styles.section}>
                {form.keepers.length > 1 ? `Halter*in ${i + 1}` : 'Halter*in'}
              </Text>
              <Field label="Name" value={k.name} onChangeText={setKeeper(i, 'name')} autoCapitalize="words" maxLength={80} />
              <Field
                label="Geburtsdatum"
                value={k.birthday}
                onChangeText={setKeeper(i, 'birthday')}
                placeholder="TT.MM.JJJJ"
                keyboardType="numbers-and-punctuation"
                maxLength={10}
              />
              <Field label="Wohnhaft in" value={k.residence} onChangeText={setKeeper(i, 'residence')} multiline placeholder="Straße, PLZ Ort" maxLength={200} />
              <Field label="Telefon" value={k.phone} onChangeText={setKeeper(i, 'phone')} keyboardType="phone-pad" maxLength={40} />
              {form.keepers.length > 1 && (
                <SecondaryButton
                  label={`Halter*in ${i + 1} entfernen`}
                  onPress={() => change((f) => ({ ...f, keepers: f.keepers.filter((_, j) => j !== i) }))}
                />
              )}
            </View>
          ))}
          {form.keepers.length < MAX_KEEPERS && (
            <SecondaryButton
              label="Weitere*n Halter*in hinzufügen"
              onPress={() => change((f) => ({ ...f, keepers: [...f.keepers, emptyKeeperForm()] }))}
            />
          )}


          <Text accessibilityRole="header" style={styles.section}>
            Fütterung
          </Text>
          <Field label="Welches Futter?" value={form.foodType} onChangeText={set('foodType')} placeholder="z. B. Marke und Sorte" maxLength={80} />
          <Field label="Futtermenge pro Tag" value={form.foodAmount} onChangeText={set('foodAmount')} placeholder="z. B. 300 g" maxLength={80} />
          <Text style={styles.label}>Auf wie viele Portionen?</Text>
          <View style={styles.stepper}>
            <StepButton
              label="−"
              accessibilityLabel="Eine Portion weniger"
              disabled={!form.portions}
              onPress={() => setPortions(form.portions && form.portions > 1 ? form.portions - 1 : null)}
            />
            <Text style={styles.stepperValue} accessibilityLiveRegion="polite">
              {form.portions ? `${form.portions} ${form.portions === 1 ? 'Portion' : 'Portionen'}` : 'nicht angegeben'}
            </Text>
            <StepButton
              label="+"
              accessibilityLabel="Eine Portion mehr"
              disabled={(form.portions ?? 0) >= MAX_PORTIONS}
              onPress={() => setPortions(Math.min((form.portions ?? 0) + 1, MAX_PORTIONS))}
            />
          </View>
          <Text style={styles.label}>Fütterungszeiten</Text>
          <View style={styles.chips}>
            <ChoiceChip label="Uhrzeit egal" selected={form.anyTime} onPress={() => change((f) => ({ ...f, anyTime: !f.anyTime }))} />
          </View>
          {!form.anyTime &&
            form.times.map((time, i) => (
              <Field
                key={i}
                label={`Uhrzeit ${i + 1}. Portion`}
                value={time}
                onChangeText={(text) => change((f) => ({ ...f, times: f.times.map((x, j) => (j === i ? text : x)) }))}
                placeholder="z. B. 7:30"
                keyboardType="numbers-and-punctuation"
                maxLength={9}
              />
            ))}
          {!form.anyTime && !form.portions && <Text style={styles.hint}>Wähle zuerst die Anzahl der Portionen.</Text>}

          <Text accessibilityRole="header" style={styles.section}>
            Gesundheit
          </Text>
          <Text style={styles.label}>Bekannte Krankheiten oder Allergien?</Text>
          <StatusChoice value={form.conditionsStatus} onChange={(v) => toggleStatus('conditionsStatus', v)} />
          {form.conditionsStatus === 'yes' && (
            <Field
              label="Welche Krankheiten oder Allergien?"
              value={form.conditions}
              onChangeText={set('conditions')}
              multiline
              placeholder="z. B. Futtermittelallergie (Huhn), Arthrose"
              maxLength={1000}
            />
          )}
          <Text style={styles.label}>Nimmt Medikamente?</Text>
          <StatusChoice value={form.medicationStatus} onChange={(v) => toggleStatus('medicationStatus', v)} />
          {form.medicationStatus === 'yes' && (
            <>
              <Field label="Welche Medikamente?" value={form.medication} onChangeText={set('medication')} multiline maxLength={500} />
              <Field label="Dosierung" value={form.medicationDose} onChangeText={set('medicationDose')} placeholder="z. B. 16 mg" maxLength={200} />
              <Field
                label="Häufigkeit"
                value={form.medicationFrequency}
                onChangeText={set('medicationFrequency')}
                placeholder="z. B. 1 × täglich morgens"
                maxLength={200}
              />
            </>
          )}

          <Text accessibilityRole="header" style={styles.section}>
            Haustierarzt
          </Text>
          <Field label="Praxis" value={form.vetPractice} onChangeText={set('vetPractice')} maxLength={80} />
          <Field label="Adresse" value={form.vetAddress} onChangeText={set('vetAddress')} multiline maxLength={200} />
          <Field label="Telefon" value={form.vetPhone} onChangeText={set('vetPhone')} keyboardType="phone-pad" maxLength={40} />

          {emergencyOpen ? (
            <View style={styles.keeper}>
              <Text accessibilityRole="header" style={styles.section}>
                Notfallkontakt
              </Text>
              <Text style={styles.hint}>Wer soll im Notfall angerufen werden, wenn du nicht erreichbar bist?</Text>
              <Field label="Name" value={form.emergencyName} onChangeText={set('emergencyName')} autoCapitalize="words" maxLength={80} />
              <Field label="Adresse" value={form.emergencyAddress} onChangeText={set('emergencyAddress')} multiline placeholder="Straße, PLZ Ort" maxLength={200} />
              <Field label="Telefon" value={form.emergencyPhone} onChangeText={set('emergencyPhone')} keyboardType="phone-pad" maxLength={40} />
              <SecondaryButton
                label="Notfallkontakt entfernen"
                onPress={() => {
                  change((f) => ({ ...f, emergencyName: '', emergencyAddress: '', emergencyPhone: '' }));
                  setEmergencyOpen(false);
                }}
              />
            </View>
          ) : (
            <SecondaryButton label="Notfallkontakt hinzufügen" onPress={() => setEmergencyOpen(true)} />
          )}

          <Text accessibilityRole="header" style={styles.section}>
            Sonstiges
          </Text>
          <Field label="Wichtige weitere Infos" value={form.info} onChangeText={set('info')} multiline maxLength={2000} style={styles.infoInput} />
        </ScrollView>

        {/* Nur sichtbar, solange es etwas zu speichern oder zu melden gibt */}
        {(dirty || msg != null) && (
          <View style={styles.footer}>
            {msg != null && <StatusMessage>{msg}</StatusMessage>}
            {dirty && <PrimaryButton small label="Profil speichern" onPress={save} />}
          </View>
        )}
      </KeyboardAvoidingView>

      <PhotoSheet
        visible={sheet}
        hasPhoto={!!dog.photo}
        onCamera={() => choosePhoto('camera')}
        onLibrary={() => choosePhoto('library')}
        onEdit={editPhoto}
        onRemove={removePhoto}
        onClose={() => setSheet(false)}
      />
      <PhotoCropper image={cropImage} busy={cropping} onCancel={() => setCropImage(null)} onDone={applyCrop} />
    </SafeAreaView>
  );
}

/** iOS öffnet kein neues Fenster (Mediathek, Kamera, Zuschneiden), solange die Auswahl noch zugeht. */
function waitForSheetClose() {
  return new Promise((resolve) => setTimeout(resolve, Platform.OS === 'ios' ? 600 : 350));
}

function StatusChoice({ value, onChange }: { value: KnownStatus; onChange(v: Exclude<KnownStatus, ''>): void }) {
  return (
    <View style={styles.chips}>
      {(['yes', 'none', 'unknown'] as const).map((v) => (
        <ChoiceChip key={v} label={CHOICE_LABELS[v]} selected={value === v} onPress={() => onChange(v)} />
      ))}
    </View>
  );
}

function StepButton({ label, accessibilityLabel, onPress, disabled }: { label: string; accessibilityLabel: string; onPress(): void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.stepButton, (pressed || disabled) && styles.stepDisabled]}>
      <Text style={styles.stepButtonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { gap: 12, paddingHorizontal: 16, paddingBottom: 20 },
  photoButton: { alignSelf: 'center', marginBottom: 4 },
  pdfButton: { alignSelf: 'center', minHeight: 44, paddingHorizontal: 22 },
  cameraBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  age: { fontFamily: fonts.bold, fontSize: 14, color: colors.textMuted, marginTop: -4 },
  section: { fontFamily: fonts.extraBold, fontSize: 17, color: colors.text, marginTop: 8 },
  infoInput: { minHeight: 110 },
  label: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.text, marginBottom: -4 },
  hint: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  keeper: { gap: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepperValue: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  stepButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: { opacity: 0.45 },
  stepButtonText: { fontFamily: fonts.extraBold, fontSize: 24, color: colors.primary, lineHeight: 28 },
  confirmText: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  pressed: { opacity: 0.8 },
  footer: { gap: 8, paddingTop: 10, paddingHorizontal: 16, paddingBottom: 24 },
});
