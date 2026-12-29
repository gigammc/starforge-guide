# SerienTracker V1.1.1 – Girls und Panzer

Eine erweiterbare Serienbibliothek für GitHub Pages. Ohne Server, Supabase, Firebase, externe Bibliotheken, API-Schlüssel oder Online-Datenbank. Enthalten ist **The Magnificent Kotobuki** (2019), Staffel 1 mit allen 12 deutschen Episodentiteln, sowie **Girls und Panzer** mit 26 Einträgen in empfohlener Schau-Reihenfolge.

## Update von V1.1.0 auf V1.1.1

1. Im bisherigen Browser anmelden und vorsichtshalber eine JSON-Sicherung herunterladen. Die Sicherung privat behalten.
2. ZIP entpacken und die sechs Webdateien (`index.html`, `styles.css`, `catalog.js`, `tracker-core.js`, `local-db.js`, `app.js`) im bestehenden GitHub-Pages-Ordner ersetzen.
3. Dieselbe Website-Adresse im selben Browser wieder öffnen (gegebenenfalls Strg+F5). Kein neues Benutzerkonto nötig.
4. Links **Girls und Panzer** auswählen. Der nächste offene Eintrag erscheint automatisch in der richtigen Reihenfolge.

Die Datenbank, Verschlüsselung, Profil- und bisherigen Katalog-IDs sind unverändert. Identische IDs werden beim Laden zusammengeführt; eine manuell angelegte Serie mit anderer ID bleibt unangetastet.

### Girls und Panzer – empfohlene Reihenfolge

- TV-Folgen 1–7 (optional Rückblick 5.5 nach Folge 5).
- **This is the Real Anzio Battle!**: nach Folge 7. Die Szene nach dem Abspann bitte erst nach Folge 12 anschauen (Spoiler).
- TV-Folgen 8–12 (optional Rückblick 10.5 nach Folge 10).
- Die sechs Bonus-OVAs der OVA-Collection (optional).
- **Girls und Panzer: Der Film** (2015).
- **Girls und Panzer: Das Finale**, Teil 1–4, aufsteigend.

Die 26 Einträge enthalten die acht optionalen Rückblicke und Bonus-OVAs; auch sie lassen sich einzeln abhaken. Die OVA-Sammlung spielt teilweise während der TV-Handlung, ist aber für eine spoilerarme Erstsichtung als Block nach Folge 12 angeordnet. Teil 5 ist für das erste Halbjahr 2027 auf Deutsch angekündigt; Teil 6 hat noch keinen bestätigten deutschen Termin. Beide sind deshalb vorerst nicht im Fortschrittszähler enthalten. Bei einer Erweiterung werden neue IDs ergänzt. Weitere Specials und Ableger ohne bestätigte deutsche Vertonung wurden nicht eingerechnet. Informationsstand: 29.12.2026.

Quellen für die Episodentitel: https://www.fernsehserien.de/girls-und-panzer/episodenguide

## Update von V1.0.0

1. **Vor dem Update** nach Möglichkeit über „Sicherung“ eine JSON-Datei mit dem aktuellen Stand herunterladen. Nicht ins öffentliche GitHub-Repository hochladen.
2. ZIP entpacken und alle sechs Webdateien (`index.html`, `styles.css`, `catalog.js`, `tracker-core.js`, `local-db.js`, `app.js`) in den bisherigen Seitenordner hochladen. README und Tests sind optional und müssen nicht auf die Website.
3. Bestehende Dateien ersetzen, `local-db.js` hinzufügen. Den bisherigen Katalog in `catalog.js` behalten, falls er seit V1.0.0 bereits manuell erweitert wurde.
4. Sobald GitHub Pages die neue Version veröffentlicht hat, die **bisherige Adresse im bisherigen Browser** öffnen und neu laden.
5. „Registrieren“ wählen und dein erstes lokales Konto erstellen. Ist der alte V1.0.0-Speicherstand vorhanden, bietet die Seite dessen Übernahme an. Nach erfolgreicher Übernahme wird die alte, unverschlüsselte Kopie nur bei aktivierter Option und unverändertem Altstand entfernt. Falls du die Adresse oder den Browser gewechselt hast, importiere deine frühere JSON-Sicherung stattdessen nach der Anmeldung.
6. Das erste lokal erstellte Konto erhält die Katalog-Administratorrolle. Erstelle es also für dich selbst.

## Neue GitHub-Pages-Seite

1. Repository erstellen (bei GitHub Free in der Regel öffentlich), oder den vorhandenen Veröffentlichungsordner verwenden.
2. Alle sechs Webdateien gemeinsam in einen Ordner legen. Bei einer vorhandenen Website kann dieser beispielsweise `SerienTracker/` heißen. Bei Veröffentlichung aus `docs` liegt der Unterordner innerhalb von `docs`.
3. Falls Pages noch nicht aktiv ist: Settings → Pages → Build and deployment → Deploy from a branch → Branch `main` (bzw. der verwendete Branch) und `/ (root)` oder `/docs` → Save.
4. Adresse aufrufen, z. B. `https://DEIN-BENUTZERNAME.github.io/DEIN-REPOSITORY/SerienTracker/`.

https://docs.github.com/de/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

HTTPS (GitHub Pages) oder localhost verwenden. Web Crypto erfordert einen sicheren Kontext; direktes Öffnen per file:// funktioniert abhängig vom Browser nicht zuverlässig. Für einen lokalen Test kann man in diesem Ordner z. B. `python -m http.server 8000` starten und `http://localhost:8000/` aufrufen. Der lokale Test und GitHub Pages haben unterschiedliche Browser-Speicher.

## Konten und Katalog

- Lokale Registrierung mit Benutzername und Passwort (mindestens 10 Zeichen, idealerweise ein langes, eigenes Passwort).
- Ein Login ist jeweils für den aktuellen Tab gültig. Nach Seitenneustart oder Abmeldung erfolgt eine erneute Anmeldung. Es gibt keine Online-Benutzerkonten.
- Eigene Serien und Staffeln, gesehen/nicht gesehen, Fortschritt, nächste Folge sowie zuletzt gewählte Serie/Staffel bleiben im jeweiligen Konto gespeichert.
- Erstes Konto: lokaler Administrator. Über „+ Serie“ oder „+ Staffel“ kann es zwischen eigener Bibliothek und dem gemeinsamen Katalog dieses Browsers wählen. Weitere Konten sehen die gemeinsamen Serien beim nächsten Anmelden. Die Fortschritte bleiben getrennt. Es gibt keinen weltweiten gemeinsamen Katalog; Änderungen an `catalog.js` im GitHub-Repository stehen dagegen allen Besuchern der Seite zur Verfügung.
- Weitere Konten können ihren eigenen Katalog erweitern, nicht den gemeinsamen Katalog über die vorgesehene Bedienoberfläche.
- Im Profil kann das Passwort mit dem alten Passwort geändert werden. Ohne korrektes Passwort gibt es **keine Passwort-Wiederherstellung** für ein verschlüsseltes Konto.

## Interne Datenbank und Sicherheit

IndexedDB, Datenbank `gigammc.serientracker.local` mit zwei Object Stores:

- `profiles`: Benutzername, lokale Rolle, Salz, Revisionsnummer und verschlüsselte persönliche Serien-/Fortschrittsdaten.
- `meta`: gemeinsam sichtbare lokale Katalogeinträge, nicht persönliche Häkchen.

PBKDF2-HMAC-SHA-256 (600.000 Iterationen, zufälliges 16-Byte-Salz pro Profil) leitet beim Login den AES-256-GCM-Schlüssel ab. Der private Datensatz erhält pro Speicherung einen neuen zufälligen 12-Byte-IV. Passwörter und Schlüssel werden nicht in IndexedDB oder localStorage gespeichert, der Schlüssel bleibt während der Anmeldung im Arbeitsspeicher. Datenstände haben eine Revisionsprüfung, die unbemerktes Überschreiben durch einen zweiten offenen Tab verhindert.

Das schützt insbesondere den verschlüsselten persönlichen Datensatz im lokalen Speicher. Es ist **keine serverseitige Zugriffskontrolle**: Benutzer mit Kontrolle über den Browser bzw. das Gerät können die App oder lokale Datenbank verändern, Einträge löschen und Passwörter offline erraten. Für echte öffentliche Online-Konten mit zentralen Rechten und geräteübergreifender Synchronisierung wäre ein vertrauenswürdiger Server notwendig. Lokale Rollen und Benutzernamen sind nicht geheim; der gemeinsame lokale Katalog ist nicht verschlüsselt. Diese Version sendet keine Daten an einen externen Dienst und verbietet Netzwerk-API-Aufrufe per Content Security Policy. Der optionale Quellenlink öffnet auf ausdrücklichen Klick eine externe Informationsseite.

IndexedDB ist an Browserprofil und Website-Origin (Schema, Host und Port) gebunden. Andere Geräte, andere Browserprofile oder eine andere Domain haben eine eigene Datenbank. Das Löschen der Websitedaten, privater Modus, Speicherbereinigung oder Geräteschaden kann den Stand entfernen. Ein Website-Update löscht ihn normalerweise nicht, solange dieselbe Origin und das Speicherformat beibehalten werden. Browser können lokal gespeicherte Daten dennoch entfernen.

## Sicherung / manueller Gerätewechsel

Regelmäßig im eingeloggten Profil „Sicherung“ → „Sicherung herunterladen“ benutzen. Die JSON-Datei enthält Fortschritt und lokale Katalog-Ergänzungen, jedoch kein Konto-Passwort. Sie ist **Klartext** und sollte privat aufbewahrt werden. Eine Sicherung auf einem anderen Gerät kann in einem dort neu erstellten Konto wiederhergestellt werden. Beim Import wird der persönliche Stand nach Bestätigung ersetzt. Gemeinsame lokale Kataloge werden dadurch nicht öffentlich geteilt; die relevanten Serien sind in der Sicherung als persönliche Ergänzungen enthalten.

## Weiterentwicklung

`catalog.js` enthält den offiziellen Katalog. Stabile IDs (Serie, Staffel, Episode) dürfen bei Updates nicht geändert werden; Titel können korrigiert und neue Staffeln/Folgen ergänzt werden. Neue Katalogdaten haben bei gleicher ID Vorrang, persönliche Zusatzstaffeln bleiben erhalten. Zukünftige Versionen müssen den Speicher `gigammc.serientracker.local` und sein Datenformat erhalten oder migrieren.

## Tests

`node tests/test-core.cjs` – Katalog, Fortschritt, Mehrstaffel-Fortsetzung, Sicherung.
`node tests/test-db.cjs` – Datenbankadapter mit simuliertem IndexedDB, echte Node-WebCrypto-Verschlüsselung, mehrere Konten, falsches Passwort, Passwortwechsel, Katalogrolle, Schreibkonflikte.
`node tests/test-ui.cjs` – simulierte Oberfläche und Datenbank, echte Verschlüsselung, V1-Übernahme, Konto-Wechsel, private/gemeinsame Serie, Staffel, Fortschritt und Import.

Die Tests laufen ohne Zusatzpakete mit Node.js (moderne Version mit Web Crypto). Eine echte Browserprüfung der nativen IndexedDB und die Veröffentlichung müssen im Zielbrowser/auf GitHub erfolgen.

Quelle der deutschen Kotobuki-Episodentitel:
https://www.fernsehserien.de/the-magnificent-kotobuki/episodenguide
