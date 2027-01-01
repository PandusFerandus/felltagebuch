# Felltagebuch – Bauanleitung

## 1. Worum es geht

Felltagebuch (früherer Arbeitsname: Felltracker) ist eine Tagebuch-App für Hunde, vom Prinzip ähnlich wie die Perioden-App Flo: Man tippt pro Tag an, was war, und sieht den Verlauf. Später soll die App auch für Katzen oder andere Tiere erweiterbar sein. Ziel: Apple App Store und Google Play. Die App bringt kein Geld ein, laufende Kosten sollen möglichst bei null liegen.

Vorlage ist `prototyp.dc.html` in diesem Repository. Es ist der klickbare Prototyp: Im Markup stehen Aufbau, Texte, Farben und Abstände, im Skript unten das Verhalten. Die Datei läuft nicht eigenständig, sie ist nur zum Lesen da. Beispieldaten (Bella, Milo, Kim, Alex), das feste Datum 27.11.2026 und alle "Vorschau:"-Meldungen gehören **nicht** in die echte App.

Wo diese Anleitung vom Prototyp abweicht, gilt die Anleitung.

## 2. So arbeitest du mit mir

- Ich kann **nicht programmieren**. Erkläre alles auf Deutsch, in einfachen Worten, mit "du".
- Arbeite in **größeren Paketen**: am besten eine ganze Etappe (siehe Abschnitt 8) auf einmal, mit einem Pull Request. Höre nach jedem Paket auf. Brauchst du vorher Entscheidungen oder Konten von mir, frage zuerst danach.
- Prüfe vor dem Abschluss selbst: Typprüfung (`npx tsc --noEmit`), Tests für die Datenlogik, Web-Build. Sage ehrlich, was du nicht prüfen konntest.
- Sage mir am Ende jedes Pakets: was fertig ist, was ich anklicken muss (z. B. Pull Request zusammenführen) und was ich ausprobieren soll.
- Frage vorher, wenn etwas Geld kostet, Daten löscht oder von dieser Anleitung abweicht.
- Keine Passwörter oder geheimen Schlüssel in den Code. Das Repository kann öffentlich sein.
- Das Repository heißt `felltagebuch` (früher `felltracker`); interne Speichernamen (`felltracker:v1:…`) bleiben so, damit vorhandene Daten erhalten bleiben.

## 3. Technik

- Expo (React Native) mit TypeScript und Expo Router, aktuelle stabile Version. Prüfe die Versionen beim Anlegen, statt sie aus dem Gedächtnis zu wählen.
- Ein Code für iOS, Android und Web.
- **Web-Vorschau:** Bei jeder Änderung auf `main` baut eine GitHub Action die Web-Version und veröffentlicht sie über GitHub Pages (`baseUrl` passend zum Repository-Namen setzen). So kann ich auf jedem Handy im Browser testen.
- Nimm nur Bibliotheken, die auch im Web laufen, oder baue für Web einen einfachen Ersatz.
- Lokaler Speicher: AsyncStorage, hinter einer eigenen Speicher-Schicht, damit in Etappe 2 der Server dazukommen kann, ohne die Screens umzubauen.
- Profilbild: `expo-image-picker`, vor dem Speichern quadratisch zuschneiden und auf höchstens 512 px verkleinern.
- PDF: `expo-print` und `expo-sharing`.

## 4. Design

- Sprache: Deutsch. Grünes Design, **kein Rot**.
- Name überall nur "Felltagebuch", ohne Zusatz. **Nicht** "Hundetagebuch" nennen, weil später Katzen und Pferde dazukommen sollen. Ein Slogan kommt später.
- Farben: Hintergrund `#F0F6EF`, Schrift `#1C2E22`, gedämpfte Schrift `#4F6356`, Hauptfarbe `#2F6B45`, helle Fläche `#DAEBDC`, Rahmen `#B5CCB9`, Karten weiß.
- Kategorienfarben: Ereignisse `#1F5C99`, Haut/Ohren `#B26B00`, Verdauung `#6A4590`, Gelenke `#B03A7A`.
- Schrift: Nunito (500, 700, 800). Runde Karten und Knöpfe.
- Tippflächen mindestens 44 px. Keine Emojis als Symbole. Beschriftungen für Bildschirmleser.
- Startseite ohne große Leerflächen: Knopf zum Eintragen unten Mitte, etwas vom Rand nach oben gesetzt.

## 5. Screens und Verhalten

### Anmelden (kommt erst in Etappe 2)
Anmelden, Registrieren, Passwort vergessen, darunter **"Ohne Konto starten"** mit Hinweis, dass die Daten dann nur auf diesem Handy bleiben. In Etappe 1 startet die App direkt ohne Konto. Gibt es noch keinen Hund, wird zuerst einer angelegt (Name genügt).

### Startseite
- Oben: Monat und Jahr, rechts Einstellungen.
- Kalenderleiste zum seitlichen Scrollen mit farbigen Punkten je Kategorie. Mindestens 12 Monate zurück und 6 Monate voraus; ältere Einträge bleiben erreichbar. Beim Öffnen steht heute in der Mitte. Die Tage um heute werden immer gezeichnet, unabhängig von Scroll-Meldungen (keine FlatList, sonst kann die Leiste auf dem iPhone leer bleiben).
- Rundes Profilbild (Tippen öffnet das Hundeprofil), Hundename mit Pfeil zum Hundewechsel, Rasse und Alter, bei geteilten Hunden "Gemeinsam mit …".
- Status und Einträge des gewählten Tages.
- Drei Kacheln nebeneinander: "Kalender", "Gewicht & Symptome" (Verlauf) und "Als PDF teilen" (Export).
- Hauptknopf: "Heutigen Tag eingeben" bzw. "bearbeiten"; für künftige Tage "Termin eintragen"; für vergangene Tage "<Datum> eingeben/bearbeiten".

### Tag eintragen
- Nur antippen, **keine Skala**.
- Ereignisse: Urlaub, Unfall, Deckakt, Läufigkeit, Impfung, Tierarztbesuch, Wurmkur, Floh-/Zeckenschutz, Hundefriseur, Gebadet, Hundesport, Physiotherapie, Futterwechsel
- Haut, Haar & Ohren: Pfoten lecken, Schütteln, Ohren kratzen, Haarausfall, Juckreiz, Rötung, Schuppen, Hotspot, Ohrgeruch, Fellgeruch
- Verdauung: Durchfall, Weicher Kot, Kein Kotabsatz, Ungewöhnliche Farbe, Blut im Kot, Erbrechen, Blähungen, Appetitlos, Gras fressen
- Gelenke & Muskeln: Muskelzittern, Humpeln, Steifheit, Mühe beim Aufstehen, Meidet Treppen, Springt nicht, Schonhaltung, Schmerzlaute, Bewegungsunlust
- Je Kategorie eigene Einträge anlegen; sie bleiben dauerhaft zum Antippen. Gibt es den Namen schon (Groß-/Kleinschreibung egal), wird der vorhandene ausgewählt.
- Eigene Einträge haben ein kleines x zum Entfernen (mit Rückfrage). Sie verschwinden nur aus der Liste für künftige Einträge; frühere Tage mit diesem Punkt bleiben unverändert und zeigen ihn weiter an.
- Umbenannte feste Punkte (z. B. früher "Kein Haufen", jetzt "Kein Kotabsatz") werden in alten Einträgen beim Lesen auf den neuen Namen umgestellt (`src/data/catalog/dog.ts`, `dogRenamedItems`).
- Gewicht in kg: Komma oder Punkt, größer 0 und kleiner 120, eine Nachkommastelle.
- Freitext "Weitere Notizen".
- **Kein Foto-Upload** bei Tageseinträgen.
- Künftige Tage: nur Ereignisse und "Notiz zum Termin".
- Ein leer gespeicherter Eintrag wird gelöscht.

### Kalender
Monatsansicht (Montag zuerst) mit Punkten, Legende, Details zum gewählten Tag, Knopf zum Eintragen. Verlauf und Export erreicht man von der Startseite, nicht von hier.

### Zeitraum (Verlauf und Export)
Oben wählbar: "Letzter Monat", "Letzte 3 Monate", "Letzte 6 Monate", "Letzte 12 Monate" – jeweils rückwärts ab heute (z. B. am 13.12. "Letzter Monat" = 14.11.–13.12.). Logik: `src/data/month-logic.ts` (`lastMonthsRange`).

### Gewicht & Symptome (Verlauf)
Für den gewählten Zeitraum: Gewichtskurve mit Anfangs- und Endwert, darunter "An wie vielen Tagen?" als Balken, häufigstes zuerst. Nur Tage bis heute. Keine Bewertungen oder Diagnosen.

### Als PDF teilen (Export)
Für den gewählten Zeitraum eine Tabelle als PDF: Hundename, Rasse und Alter, Zeitraum, Erstellungsdatum; Spalten Datum, Ereignisse und Symptome, kg, Notiz (über einen Jahreswechsel mit Jahreszahl). Nur Tage mit Einträgen bis heute. Lange Tabellen sauber auf mehrere Seiten umbrechen.

### Hundeprofil
- Profilbild über einen runden Foto-Knopf mit Auswahl "Foto aufnehmen", "Aus Mediathek wählen", "Foto entfernen", "Abbrechen". Kein Datei-Auswahlfeld sichtbar.
- Felder in dieser Reihenfolge: Hundename, Geburtstag (Alter wird berechnet), Geschlecht (Rüde/Hündin zum Antippen, dazu "Kastriert"), Rasse, Chip-Nummer; bis zu zwei Halter*innen (Name, Geburtsdatum, Wohnhaft in, Telefon), gegendert mit Sternchen; Fütterung: "Welches Futter?", "Futtermenge pro Tag", Anzahl Portionen, eine Uhrzeit je Portion oder "Uhrzeit egal"; Gesundheit: zuerst "Bekannte Krankheiten oder Allergien?", dann "Nimmt Medikamente?", jeweils Ja / Nein / Nicht bekannt – nur bei "Ja" klappen die Felder auf (Krankheiten: ein Textfeld; Medikamente: Welche, Dosierung, Häufigkeit); Haustierarzt (Praxis, Adresse, Telefon); Notfallkontakt über "Notfallkontakt hinzufügen" (Name, Adresse, Telefon), mit "Notfallkontakt entfernen" wieder löschbar; Sonstiges: Wichtige weitere Infos.
- Diese weiteren Angaben liegen im Hund unter `details` (siehe `src/data/dog-details.ts`), auf dem Server in der Spalte `dogs.details`.
- Profilbild: nach dem Aufnehmen/Auswählen und über "Ausschnitt ändern" eigenes Zuschneide-Fenster (verschieben, zoomen), funktioniert auch im Web.
- Der Balken "Profil speichern" erscheint nur bei ungespeicherten Änderungen; Bestätigungen verschwinden beim Scrollen oder nach wenigen Sekunden. "Als PDF teilen" ist ein kleiner Knopf unter dem Profilbild.
- "Als PDF teilen": Vorschau, dann ein Knopf "PDF teilen", der das Teilen-Menü des Handys öffnet (dort WhatsApp oder E-Mail wählen). Im Web: Drucken bzw. als PDF speichern.

### Erinnerungen
- Unten in "Tag eintragen" eine Karte "Erinnerungen" mit "+ Erinnerung hinzufügen"; außerdem Liste unter Einstellungen → Erinnerungen.
- Anlegen: "Woran erinnern?" (Auswahl: Impfung, Wurmkur, Floh-/Zeckenschutz, Tierarztbesuch, Medikament, Hundefriseur, Physiotherapie, Eigene Erinnerung mit eigenem Text), Notiz, "Wie oft?" (Einmalig, Jede Woche, Alle x Wochen, Jeden Monat, Alle x Monate, Einmal im Jahr), erster Termin.
- Farbe Petrol (`colors.reminder`), Symbol Glocke. Im Kalender und in der Kalenderleiste eine Glocke an Tagen mit Erinnerung.
- Fällige und überfällige Erinnerungen erscheinen auf der Startseite ("Heute: Impfung fällig" / "Wurmkur fällig seit …") mit "Erledigt". Erledigt trägt das passende Ereignis in den heutigen Tag ein (bei Medikament und eigenen Erinnerungen eine Zeile in den Notizen). Nur der letzte verpasste Termin je Erinnerung wird angezeigt.
- Pro Erinnerung Schalter "In meinen Kalender eintragen" (nur Handy): Termin direkt in einen Handy-Kalender (iCloud, Google, Outlook …), beim ersten Mal Kalender wählen; Änderungen und Löschen werden mitgezogen; im Kalender von Hand gelöschte Termine werden nicht neu angelegt. Verknüpfung gilt nur für dieses Gerät. Im Browser stattdessen "Als Kalenderdatei herunterladen" (.ics).
- Benachrichtigungen (nur Handy, lokal geplant, kein Push-Server): zentral unter Einstellungen → Benachrichtigungen mit zwei Schaltern "Am Tag der Erinnerung" und "3 Tage vorher" und wählbarer Uhrzeit (Vorgabe 9:00). Gilt für alle Hunde auf diesem Gerät.
- Geräte-Einstellungen (Benachrichtigungen, Kalender) liegen unter `felltagebuch-geraet:v1:optionen` und bleiben beim Abmelden erhalten. Logik: `src/data/reminder-outputs.ts`, Handy-Teile: `src/lib/device-calendar.native.ts`, `src/lib/notifications.native.ts`.
- Daten: `src/data/reminders.ts`, Server-Tabelle `reminders` (gelöschte bleiben als Vermerk), Abgleich wie bei den Einträgen.

### Einstellungen
Hundeprofil, Erinnerungen, Benachrichtigungen, Gemeinsam verwalten, Meine Hunde, Mein Konto. Datenschutz und Impressum stehen unten im Hinweistext als Links (keine eigenen Kacheln).

### Meine Hunde
Hund wechseln (Kennzeichnung "dein Hund" / "mit dir geteilt"), neuen Hund hinzufügen.

### Gemeinsam verwalten
Ohne Konto: Hinweis "Dafür brauchst du ein Konto" mit "Konto erstellen", "Mit vorhandenem Konto anmelden" und "Später". Mit Konto: je Hund die Personen und offenen Einladungen sehen, entfernen bzw. zurückziehen. Einladen per E-Mail; bei mehreren eigenen Hunden wählt man, welche die Person mitverwalten darf. Die App verschickt **keine** Einladungs-E-Mail: Nach dem Einladen gibt es "Nachricht an die Person schicken" (Teilen-Menü mit fertigem Text). Nur die Besitzerperson lädt ein und entfernt.

### Passwortfelder
Jedes Passwortfeld hat einen Augen-Knopf zum Anzeigen/Verbergen.

### Mein Konto
Ohne Konto: Hinweis, dass die Daten nur auf dem Handy liegen, "Konto erstellen" und "Alle Daten löschen" mit Rückfrage. Mit Konto: Name, E-Mail, "Abmelden", "Konto löschen" mit Rückfrage. Kein sichtbarer "Abgleich"-Bereich; der Abgleich läuft im Hintergrund.

In Etappe 1 zeigen "Konto erstellen" nur den Hinweis "Kommt bald".

## 6. Daten

- Hund: `id`, `species` (vorerst immer `dog`), Name, Geburtstag, Rasse, Medikamente, Futterart, Futtermenge, Haustierarzt, Infos, Profilbild.
- Tageseintrag: höchstens einer je Hund und Datum; ausgewählte Punkte als Liste aus Kategorie und Bezeichnung, Gewicht, Notiz, geändert am.
- Eigene Punkte: Kategorie und Bezeichnung, für alle eigenen Hunde nutzbar.
- Datum immer als lokales Datum `JJJJ-MM-TT` speichern (keine Zeitzonen-Verschiebung).
- Den Punktekatalog je Tierart getrennt ablegen, damit später Katzen dazukommen können. Jetzt **keine** Katzenfunktionen bauen.
- IDs als UUID, damit lokale Daten später ohne Konflikte auf den Server wandern.

## 7. Server (Etappe 2)

- Supabase, kostenloser Tarif, Region **Frankfurt**. Grenzen vorher aktuell prüfen und mir nennen (Speicher, Pausieren bei wenig Nutzung, Sicherungen, E-Mail-Versand für Bestätigung und Passwort).
- Anmeldung mit E-Mail und Passwort.
- Man bleibt angemeldet, bis man sich selbst abmeldet oder der Server die Anmeldung ablehnt – auch ohne Internet (`savedAccount` in `src/lib/supabase.ts`).
- Zugriffsregeln (Row Level Security) für jede Tabelle: Jede Person sieht nur eigene und mit ihr geteilte Hunde. Mit Tests belegen.
- Einladung: wird an die E-Mail-Adresse geknüpft und erscheint, sobald sich die Person damit anmeldet und annimmt.
- Beim Erstellen eines Kontos die lokalen eigenen Hunde samt Einträgen und eigenen Punkten übernehmen. Nichts lokal löschen, bevor die Übertragung bestätigt ist.
- Ohne Internet weiter eintragen können; bei Konflikten am selben Tag gewinnt die neuere Änderung, und das wird angezeigt.
- "Konto löschen" in der App löscht die Daten auch auf dem Server. Vorher mit mir klären, was mit geteilten Hunden passiert, wenn die Besitzerperson ihr Konto löscht.
- Gegen das Pausieren im kostenlosen Tarif schickt `.github/workflows/server-wachhalten.yml` alle 6 Stunden ein Lebenszeichen (Funktion `lebenszeichen_senden`).
- Gäste ohne Konto senden keine Daten an den Server.

**Entschieden (Etappe 2):**
- Löscht die Besitzerperson ihr Konto, geht ein geteilter Hund an die Person über, die am längsten mitverwaltet. Hunde ohne weitere Personen werden mit allen Einträgen gelöscht.
- E-Mails (Bestätigung, Passwort vergessen) laufen über einen eigenen kostenlosen SMTP-Dienst (Brevo). Die App nutzt einen Code aus der E-Mail statt eines Links. Einrichtung: `docs/SUPABASE-EINRICHTEN.md`.
- Mitverwaltende dürfen eintragen und das Hundeprofil ändern; nur die Besitzerperson lädt ein und entfernt.
- Meldet man sich mit einem bestehenden Konto an und es gibt Daten ohne Konto auf dem Gerät, fragt die App, ob sie übernommen werden sollen. Beim Erstellen eines Kontos werden sie automatisch übernommen.
- Registrieren mit schon vorhandener E-Mail: Hinweis mit "Passwort vergessen?" und "Stattdessen anmelden". "Passwort vergessen" mit unbekannter E-Mail: Hinweis, dass es kein Konto gibt, mit "Neues Konto erstellen" (Datenbank-Funktion `email_registered`, verrät nur ja/nein).
- Datenbank-Schema und Zugriffsregeln: `supabase/migrations/`, Tests dazu: `supabase/tests/` (`npm run test:db`, braucht PostgreSQL).

## 8. Etappen

**Etappe 1 – App ohne Konto**
1. Projekt anlegen, Farben und Schrift, leere Startseite, Web-Vorschau über GitHub Pages.
2. Speicher-Schicht, Hund anlegen, Startseite mit Kalenderleiste.
3. Tag eintragen mit eigenen Punkten, Gewicht, Notiz.
4. Kalender und Verlauf.
5. Hundeprofil mit Profilbild, mehrere Hunde.
6. Monatsexport und Profil als PDF.

**Etappe 2 – Konten und gemeinsames Verwalten** (Abschnitt 7)

**Etappe 3 – Veröffentlichung**
App-Symbol, Startbild, Datenschutzerklärung, Impressum, Hinweis "ersetzt keinen Tierarzt", Konto-Löschung prüfen, Test auf echten Handys, Store-Einträge. Aktuelle Anforderungen von Apple und Google vorher nachlesen (Gebühren, Testpflicht für neue Google-Konten, Angaben zum Datenschutz). Vor der Veröffentlichung an die Markenprüfung für den Namen "Felltagebuch" erinnern.

**Entschieden (Etappe 3):**
- Veröffentlichung in beiden Stores; Builds über Expo EAS in der Cloud, Bedienung über GitHub Codespaces (Anleitung: `docs/VEROEFFENTLICHEN.md`, Store-Texte: `docs/STORE-TEXTE.md`).
- Bundle-ID / Paketname: `io.github.pandusferandus.felltagebuch` (nach dem ersten Store-Upload nicht mehr änderbar).
- Impressum, Datenschutz und "Konto löschen" stehen in `src/legal/rechtliches.json`; daraus entstehen die Seiten in der App und beim Web-Build `datenschutz.html`, `impressum.html`, `konto-loeschen.html`. Kontakt-E-Mail: felltagebuch@gmail.com.
- Jeder Pull Request wird durch `.github/workflows/pruefen.yml` geprüft.

**Nicht bauen:** Push-Benachrichtigungen über einen Server, Werbung, Tracking oder Analyse-Dienste, Bezahlfunktionen. (Lokale Benachrichtigungen für Erinnerungen sind erwünscht, siehe Abschnitt Erinnerungen.)
