# SerienTracker V1.0.0

Eine persönliche Watchlist für Serien und Anime. Die Website funktioniert statisch ohne Backend, Anmeldung, externe Bibliotheken oder API-Schlüssel. Enthalten ist **The Magnificent Kotobuki** (2019), Staffel 1 mit 12 deutschen Episodentiteln.

## GitHub Pages einrichten

1. ZIP entpacken.
2. Auf GitHub ein neues Repository erstellen, z. B. `serientracker`. Für GitHub Free ein öffentliches Repository verwenden. Persönliche Fortschrittssicherungen **nicht** hochladen.
3. Im Repository die Dateien `index.html`, `styles.css`, `catalog.js`, `tracker-core.js` und `app.js` direkt auf der obersten Ebene hochladen (Add file → Upload files → Commit changes). README und Tests sind optional.
4. Unter Settings → Pages → Build and deployment bei Source **Deploy from a branch** wählen.
5. Als Branch `main` (bzw. den tatsächlich verwendeten Branch) und als Ordner `/ (root)` auswählen, dann Save.
6. Nach dem Deployment zeigt GitHub die öffentliche Website-Adresse an. Typischerweise: `https://DEIN-BENUTZERNAME.github.io/serientracker/`.

Anleitung von GitHub: https://docs.github.com/de/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

Es sind keine GitHub Actions, Server oder API-Schlüssel erforderlich. Alternativ lässt sich die Website lokal öffnen, indem alle fünf Dateien im selben Ordner bleiben und `index.html` im Browser gestartet wird. Manche Browser beschränken Speicherung bei lokalen Dateien; GitHub Pages ist für die dauerhafte Nutzung empfehlenswert.

## Benutzung

- Serie auswählen und Folgen einzeln abhaken oder über „Folge abhaken“ die nächste offene Episode markieren.
- Fortschritt aller Staffeln einer Serie sowie der gesamten Bibliothek anzeigen.
- Mit „+ Serie“ neue Serien lokal anlegen (Titel, Jahr, Genre, Staffel und Folgenzahl; Episodentitel optional).
- Mit „+ Staffel“ weitere Staffeln hinzufügen. Episodentitel können beim Hinzufügen zeilenweise angegeben werden.
- Filter „Offen“ und „Gesehen“ sowie Serien-Suche nutzen.
- Über „Sicherung“ eine JSON-Datei herunterladen oder einen früheren Stand wiederherstellen. Ein Import ersetzt den lokalen Stand nach Bestätigung.

## Speicherung und Datenschutz

GitHub Pages stellt nur die Website bereit. Alle persönlichen Häkchen und selbst hinzugefügten Serien speichert der Browser in `localStorage` unter `gigammc.serientracker.v1`. Sie werden nicht an GitHub gesendet und stehen nicht automatisch auf anderen Geräten zur Verfügung. Beim Schließen und erneuten Öffnen der Seite bleiben sie auf demselben Browserprofil und derselben Website-Origin erhalten, sofern Browserdaten nicht gelöscht oder blockiert werden. Private Browserfenster können den Stand beim Schließen verwerfen. Sichere deinen Stand regelmäßig und vor Browserwechseln.

Der Katalog im öffentlichen Repository ist für alle sichtbar, nicht aber dein lokaler Fortschritt. Die exportierte JSON-Datei enthält deinen persönlichen Stand und sollte nicht versehentlich ins öffentliche Repository gelangen.

## Spätere Katalog-Updates

Neue Serien lassen sich direkt im Browser hinzufügen, ohne dass ein GitHub-Update nötig ist. Für alle gewünschten, recherchierten deutschen Episodentitel können wir gemeinsam `catalog.js` aktualisieren. Nur diese Datei muss danach im Repository ersetzt werden.

Beispiel für einen zusätzlichen Katalogeintrag (ein **Beispiel**, nicht Teil des tatsächlichen Katalogs):

```js
{
  id: "eindeutiger-serientitel",
  title: "Serientitel",
  year: "2026",
  genre: "Anime",
  seasons: [
    { id: "s1", number: 1, episodes: [
      { id: "e1", title: "Folge 1" },
      { id: "e2", title: "Folge 2" }
    ]}
  ]
}
```

Wichtig: Bereits veröffentlichte Serien-, Staffel- und Folgen-IDs nicht ändern. Sie sind die Schlüssel für gespeicherte Häkchen. Titel dürfen korrigiert, Folgen angehängt und neue Staffeln hinzugefügt werden. Stimmen die ID einer lokal angelegten Serie und die ID im neuen Katalog überein, werden ihre Staffeln zusammengeführt; offizielle Titel haben Vorrang. Lokal angelegte zusätzliche Folgen/Staffeln bleiben erhalten. Die Website sollte weiterhin unter derselben Adresse im selben Browser verwendet werden. Bei größeren Updates am Code ist das Speicherformat beizubehalten oder bewusst zu migrieren. Vor jedem Update empfiehlt sich eine Sicherung.

## Tests

`node tests/test-core.cjs` prüft Katalog, Fortschritt, Mehrstaffel-Fortsetzung, Katalogupdates und Datensicherung.
`node tests/test-ui.cjs` prüft die zentralen Browser-Handler mit einem simulierten DOM und lokalem Speicher.

Eine echte Veröffentlichung und ein Test im persönlichen Browser müssen nach dem Hochladen erfolgen.

Quelle der deutschen Kotobuki-Episodentitel:
https://www.fernsehserien.de/the-magnificent-kotobuki/episodenguide
