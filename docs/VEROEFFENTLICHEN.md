# Felltagebuch veröffentlichen – Schritt für Schritt

Diese Anleitung führt dich vom fertigen Code bis in den App Store und zu Google Play. Du brauchst dafür **keinen neuen Mac**. Die Apps werden in der Cloud gebaut (Expo „EAS“), und den einen Befehl, den du einmal eingeben musst, tippst du in ein Browserfenster (GitHub Codespaces).

Die Menünamen bei Apple, Google und Expo können leicht anders heißen als hier beschrieben. Wenn du hängst: Bildschirmfoto machen und mir schicken.

**Kosten im Überblick**
- Expo (Bauen der Apps): kostenlos. Im kostenlosen Tarif gibt es jeden Monat eine begrenzte Zahl Builds; das reicht für uns locker.
- GitHub Codespaces: kostenlos im Rahmen des monatlichen Freikontingents.
- Google Play: einmalig 25 US-Dollar.
- Apple Developer Program: 99 € pro Jahr.
- Ggf. Impressums-Adresse: ein paar Euro im Monat.

---

## Teil 0 – Vorher erledigen

1. **Impressum ausfüllen:** Öffne auf GitHub `src/legal/rechtliches.json`, klicke auf den Stift („Edit“) und ersetze oben bei `anbieter` die Platzhalter in eckigen Klammern durch deinen Namen und die Adresse. Bei einer gemieteten Impressums-Adresse kommt die c/o-Angabe in `zusatz`. Unten auf „Commit changes“. Die App und die Webseiten übernehmen das automatisch.
2. **Markenprüfung:** Prüfe vor der Veröffentlichung im DPMAregister (register.dpma.de), ob „Felltagebuch“ für ähnliche Waren/Dienste (Klassen 9 und 44 sind für Apps/Tier-Themen typisch) schon geschützt ist.
3. **Supabase:** Unter *Authentication → URL Configuration* die **Site URL** auf `https://pandusferandus.github.io/felltagebuch/` ändern (die App selbst nutzt Codes, das ist nur zur Ordnung).
4. **Auftragsverarbeitung (empfohlen):** In Supabase unter *Organization → Legal Documents* (o. ä.) kannst du den Vertrag zur Auftragsverarbeitung (DPA) anfordern, ausfüllen und an Supabase zurückschicken. Brevo regelt das über seine Nutzungsbedingungen.
5. **Datenschutzerklärung lesen:** Ich habe sie nach bestem Wissen geschrieben, bin aber kein Anwalt. Wenn du ganz sicher gehen willst, lass sie einmal prüfen oder vergleiche sie mit einem Generator (z. B. eRecht24).

Nach dem Zusammenführen sind die Seiten hier erreichbar (diese Links brauchst du in den Stores):
- Datenschutz: https://pandusferandus.github.io/felltagebuch/datenschutz.html
- Impressum / Support: https://pandusferandus.github.io/felltagebuch/impressum.html
- Konto löschen: https://pandusferandus.github.io/felltagebuch/konto-loeschen.html

---

## Teil A – Konten anlegen

1. **Expo:** Auf https://expo.dev ein kostenloses Konto anlegen (am besten mit `felltagebuch@gmail.com`).
2. **Google Play Console:** https://play.google.com/console → als **privates** Entwicklerkonto registrieren (25 $), Ausweis hochladen. Die Prüfung dauert ein paar Tage.
3. **Apple Developer Program:** https://developer.apple.com/programs/enroll → als **Einzelperson** registrieren (99 €/Jahr). Dafür brauchst du eine Apple-ID mit Zwei-Faktor-Schutz. Auch hier dauert die Freischaltung oft ein bis zwei Tage.

Du kannst mit Teil B (Android-Test) schon anfangen, während Apple und Google noch prüfen.

---

## Teil B – Das erste Mal bauen (einmalig, im Browser)

1. Öffne das Repository auf GitHub → grüner Knopf **„Code“** → Reiter **„Codespaces“** → **„Create codespace on main“**. Es öffnet sich ein Editor im Browser, unten ist ein **Terminal** (schwarzes Feld).
2. Tippe ins Terminal (jeweils Enter):
   ```
   npm ci
   npx eas-cli@latest login --no-browser
   ```
   Melde dich mit deinem Expo-Konto an. (Ohne `--no-browser` öffnet sich eine Webseite, die im Codespace mit „Server nicht gefunden“ endet. Hast du bei Expo kein Passwort, nimm `login --device`.)
3. Projekt mit Expo verbinden:
   ```
   npx eas-cli@latest init
   ```
   Fragen mit Enter bestätigen. Dabei wird `app.json` um eine Projekt-Kennung ergänzt. Speichere das in GitHub:
   ```
   git add app.json && git commit -m "Expo-Projekt verbunden" && git push
   ```
4. **Android-Testversion bauen** (kostenlos, ohne Google Play):
   ```
   npx eas-cli@latest build --platform android --profile test
   ```
   Bei der Frage nach einem „Keystore“ (dem digitalen Schlüssel der App) **Ja / generate new** wählen. Expo bewahrt ihn sicher auf – **nicht löschen**, sonst kannst du die App später nicht mehr aktualisieren.
   Nach ca. 15–60 Minuten gibt es einen Link bzw. QR-Code. Öffne ihn auf deinem **Android-Handy** und installiere die App (Android fragt evtl., ob du Apps aus dieser Quelle erlauben willst).
5. Den Codespace kannst du danach schließen. Unter github.com/codespaces kannst du ihn löschen, damit kein Kontingent verbraucht wird.

**Was du auf dem Android-Handy testen solltest:** App öffnen, Hund anlegen, Profilbild per Kamera **und** aus der Galerie, Tag eintragen, Kalender, „Gewicht & Symptome“ und „Als PDF teilen“ (Zeitraum wählen, PDF teilen per WhatsApp/E-Mail), Konto erstellen (Code-E-Mail kommt an?), Hund mit einer zweiten Person teilen, Abmelden, Konto löschen, Datenschutz und Impressum in den Einstellungen.

---

## Teil C – iPhone testen (sobald Apple dich freigeschaltet hat)

Auf dem iPhone testet man am einfachsten über **TestFlight** (kostenlose App von Apple).

1. In App Store Connect (https://appstoreconnect.apple.com) → **Apps → „+“ → Neue App**: Plattform iOS, Name **Felltagebuch**, Sprache Deutsch, Bundle-ID **io.github.pandusferandus.felltagebuch** (falls sie nicht in der Liste steht, legt der nächste Schritt sie an – dann die App danach anlegen), SKU z. B. `felltagebuch`.
2. Im Codespace (wie in Teil B öffnen):
   ```
   npx eas-cli@latest build --platform ios --profile production
   ```
   Mit deiner Apple-ID anmelden, wenn gefragt. Zertifikate und Profile lässt du **von Expo erzeugen** (immer „Ja“).
3. Danach hochladen:
   ```
   npx eas-cli@latest submit --platform ios --latest
   ```
4. Nach einiger Zeit erscheint der Build in App Store Connect unter **TestFlight**. Trage dich dort als interne Testerin ein, installiere **TestFlight** auf dem iPhone und dann Felltagebuch. Gleiche Testliste wie oben.

---

## Teil D – Google Play: Pflicht-Test mit 12 Personen

Neue private Entwicklerkonten müssen die App erst **14 Tage lang mit mindestens 12 Testerinnen und Testern** in einem geschlossenen Test haben, bevor sie öffentlich werden darf. Plane dafür Familie, Freunde, Hundeschule, Tierarzt-Wartezimmer-Bekanntschaften ein. Alle brauchen ein Google-Konto und ein Android-Handy und müssen 14 Tage lang angemeldet bleiben (App einfach installiert lassen).

1. Play Console → **App erstellen**: Name „Felltagebuch“, Sprache Deutsch, App, kostenlos.
2. Im Codespace die Store-Version bauen und hochladen:
   ```
   npx eas-cli@latest build --platform android --profile production
   npx eas-cli@latest submit --platform android --latest
   ```
   Beim ersten Hochladen verlangt Expo einen „Google Service Account Key“. Die Anleitung dazu: https://github.com/expo/fyi/blob/main/creating-google-service-account.md. Alternativ lädst du die `.aab`-Datei von expo.dev herunter und ziehst sie in der Play Console unter **Testen → Geschlossener Test → Neuer Release** hinein. Für den allerersten Upload ist das sogar einfacher.
3. **Geschlossener Test** einrichten: Tester-Liste mit den E-Mail-Adressen anlegen, Link an alle schicken. Jede Person muss über den Link „Tester werden“ und dann die App installieren.
4. Parallel alles unter **App-Inhalte** ausfüllen (siehe `docs/STORE-TEXTE.md`: Datenschutz, Datensicherheit, Konto löschen, Altersfreigabe, Zielgruppe).
5. Nach 14 Tagen in der Play Console **Produktionszugriff beantragen**. Google prüft dann noch einmal (ca. eine Woche).

---

## Teil E – App Store einreichen

1. In App Store Connect bei der App alles ausfüllen (Texte, Schlüsselwörter, Kategorie, Datenschutz-URL, Support-URL, Altersfreigabe, App-Datenschutz) – Vorlagen in `docs/STORE-TEXTE.md`.
2. **Bildschirmfotos:** mindestens eins für iPhone (6,9" bzw. 6,5"). Wenn dein iPhone eine andere Größe hat, sag mir Bescheid – ich helfe dir, passende Bilder zu erstellen.
3. **Hinweise für die Prüfung (App Review):** Lege ein Testkonto an (z. B. mit einer zweiten Gmail-Adresse) und trage E-Mail und Passwort bei „Anmeldeinformationen“ ein. Erwähne, dass die App auch ohne Konto nutzbar ist.
4. Den TestFlight-Build auswählen → **Zur Prüfung einreichen**. Die Prüfung dauert meist 1–3 Tage.

---

## Später: Updates

Für jede neue Version: Änderungen zusammenführen, dann im Codespace zuerst `git pull && npm ci` eingeben und die Build- und Submit-Befehle aus Teil C bzw. D wiederholen. Die Versionsnummer zählt Expo automatisch hoch.
