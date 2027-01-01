# Supabase und Brevo einrichten (einmalig)

Diese Schritte machst du **einmal**, am besten am Computer. Die Menünamen bei Supabase und Brevo können leicht anders heißen als hier beschrieben.

**Wichtig:** Den Supabase-Schlüssel „secret“/„service_role“, dein Datenbank-Passwort und den Brevo-SMTP-Schlüssel gibst du nur direkt bei Supabase bzw. Brevo ein – niemals in den Chat oder in den Code.

---

## Teil A – Datenbank anlegen

1. Öffne auf GitHub im Repository die Datei `supabase/migrations/20261128000000_etappe2.sql`.
2. Klicke oben rechts auf **„Raw“** (oder das Symbol „Copy raw file“) und kopiere den **ganzen** Text.
3. Öffne dein Supabase-Projekt → links **SQL Editor** → **New query**.
4. Füge den Text ein und klicke auf **Run**.
5. Unten sollte **„Success. No rows returned“** stehen. Bei einer Fehlermeldung: Bildschirmfoto machen und mir schicken.

Diese Datei darf nur **einmal** ausgeführt werden. Ein zweites Mal gibt eine Fehlermeldung („already exists“) – das ist dann harmlos.

## Teil B – Anmeldung einstellen

Links **Authentication**:

1. **Sign In / Providers → Email**: „Enable Email provider“ an, **„Confirm email“ an**. Speichern.
2. Gleiche Seite oder **Policies/Passwords**: **Minimum password length = 8**. Speichern.
3. **URL Configuration → Site URL**: `https://pandusferandus.github.io/felltagebuch/` eintragen. Speichern.

## Teil C – E-Mail-Vorlagen (mit Code statt Link)

Die App arbeitet mit einem **Code aus der E-Mail**. Dafür muss in den Vorlagen der Platzhalter `{{ .Token }}` stehen.

Links **Authentication → Emails → Templates**:

**„Confirm signup“**
- Betreff: `Dein Code für Felltagebuch`
- Inhalt (alles ersetzen):

```html
<h2>Willkommen bei Felltagebuch</h2>
<p>Dein Bestätigungscode lautet:</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
<p>Gib diesen Code in der App ein. Wenn du kein Konto erstellt hast, kannst du diese E-Mail ignorieren.</p>
```

**„Reset Password“**
- Betreff: `Neues Passwort für Felltagebuch`
- Inhalt (alles ersetzen):

```html
<h2>Passwort zurücksetzen</h2>
<p>Dein Code lautet:</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
<p>Gib diesen Code in der App ein und lege dann ein neues Passwort fest. Wenn du das nicht angefordert hast, kannst du diese E-Mail ignorieren.</p>
```

Jeweils **Save** klicken.

## Teil D – E-Mails über Brevo verschicken

**In Brevo:**
1. Melde dich bei brevo.com an.
2. Oben rechts auf deinen Namen → **Senders, Domains & Dedicated IPs** → **Senders** → **Add a sender**. Name `Felltagebuch`, deine E-Mail-Adresse. Brevo schickt dir einen Bestätigungslink – anklicken.
3. Oben rechts auf deinen Namen → **SMTP & API** → Reiter **SMTP**.
   - Notiere dir **SMTP Server** (meist `smtp-relay.brevo.com`), **Port** (`587`) und **Login** (sieht aus wie `…@smtp-brevo.com`).
   - Klicke **Generate a new SMTP key**, Name z. B. `Supabase`. Den Schlüssel kopieren (er wird nur einmal angezeigt).

**In Supabase** → **Authentication → Emails → SMTP Settings** → **Enable Custom SMTP**:
- Sender email: die in Brevo bestätigte Adresse
- Sender name: `Felltagebuch`
- Host: `smtp-relay.brevo.com`
- Port: `587`
- Username: der **Login** aus Brevo
- Password: der **SMTP-Schlüssel** aus Brevo

**Save** klicken.

Hinweis: E-Mails, die über Brevo im Namen einer Gmail-/Googlemail-Adresse verschickt werden, landen manchmal im Spam-Ordner. Zum Testen ist das in Ordnung; für die Veröffentlichung (Etappe 3) ist eine eigene Absender-Domain besser.

## Teil E – Ausprobieren

1. Web-Vorschau öffnen → **Mein Konto → Konto erstellen**.
2. Name, E-Mail, Passwort (mind. 8 Zeichen) → **Registrieren**.
3. Code aus der E-Mail eingeben (auch im Spam-Ordner schauen).
4. Danach sollten deine bisherigen Einträge im Konto sein. In Supabase unter **Table Editor → dogs** siehst du deinen Hund.

## Gut zu wissen

- **Pausiert:** Ohne Nutzung pausiert Supabase das kostenlose Projekt nach etwa einer Woche. Dann im Dashboard das Projekt öffnen und **Restore/Resume** klicken. Die App funktioniert in der Zeit weiter, gleicht aber nicht ab. Damit das möglichst nicht passiert, gibt es „Server wachhalten“ (siehe unten).
- **Keine automatischen Sicherungen** im kostenlosen Tarif.

## Server wachhalten (einmalig einrichten)

GitHub schickt alle 6 Stunden automatisch ein Lebenszeichen an die Datenbank, damit Supabase sie nicht pausiert. Gespeichert wird dabei nur der Zeitpunkt. Das kostet nichts.

1. Falls das Projekt gerade pausiert ist: im Supabase-Dashboard öffnen und **Restore/Resume** klicken.
2. Öffne auf GitHub die Datei `supabase/migrations/20270101000000_lebenszeichen.sql` und kopiere den ganzen Inhalt („Copy raw file“).
3. Supabase → links **SQL Editor** → **+** (neue Abfrage) → einfügen → **Run**. Es sollte „Success. No rows returned“ erscheinen.
4. Ausprobieren: GitHub → **Actions** → links **Server wachhalten** → **Run workflow**. Nach kurzer Zeit sollte ein grüner Haken erscheinen.

Schlägt ein Lebenszeichen fehl, zeigt GitHub unter **Actions** ein rotes Kreuz und schickt normalerweise eine E-Mail. Kündigt GitHub an, den Zeitplan wegen Inaktivität abzuschalten, dort auf **Enable workflow** klicken. Eine Garantie gegen das Pausieren gibt Supabase im kostenlosen Tarif nicht.

## Teil F – Update: erweitertes Hundeprofil (einmalig)

Für Chip-Nummer, Fütterung, Krankheiten und Halter*innen braucht die Datenbank eine neue Spalte. **Mach das, bevor du die neue App-Version benutzt** – sonst kann die App das Profil nicht auf den Server übertragen.

1. Öffne auf GitHub die Datei `supabase/migrations/20261129000000_hundeprofil.sql` und klicke auf das Kopier-Symbol („Copy raw file“).
2. Supabase → links **SQL Editor** → **New query** → einfügen → **Run**.
3. Es sollte „Success. No rows returned“ erscheinen.

Ältere App-Versionen (z. B. eine schon installierte Testversion) funktionieren danach weiter.

## Teil G – Update: Erinnerungen (einmalig)

Damit Erinnerungen auch mit anderen geteilt und auf mehreren Geräten abgeglichen werden, braucht die Datenbank eine neue Tabelle. Ohne dieses Update funktionieren Erinnerungen trotzdem auf dem Gerät; sie werden dann übertragen, sobald das Update da ist.

1. Öffne auf GitHub die Datei `supabase/migrations/20261204000000_erinnerungen.sql` und kopiere den ganzen Inhalt („Copy raw file“).
2. Supabase → links **SQL Editor** → **+** (neue Abfrage) → einfügen → **Run**.
3. Es sollte „Success. No rows returned“ erscheinen.


## Teil H – Update: „Passwort vergessen“ erkennt unbekannte E-Mail-Adressen (einmalig)

Damit die App bei „Passwort vergessen“ sagen kann, dass es zu einer E-Mail-Adresse noch kein Konto gibt, braucht die Datenbank eine kleine Prüf-Funktion. Sie verrät nur „gibt es“ oder „gibt es nicht“ – keine Namen oder anderen Daten. Ohne dieses Update funktioniert „Passwort vergessen“ wie bisher, nur ohne diesen Hinweis.

1. Öffne auf GitHub die Datei `supabase/migrations/20261213000000_email_pruefen.sql` und kopiere den ganzen Inhalt („Copy raw file“).
2. Supabase → links **SQL Editor** → **+** (neue Abfrage) → einfügen → **Run**.
3. Es sollte „Success. No rows returned“ erscheinen.
