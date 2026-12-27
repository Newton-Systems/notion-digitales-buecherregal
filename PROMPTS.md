# Prompts

Zum Kopieren in Claude Code, Codex, Cursor oder einen anderen Coding-Agenten. Ersetze vorher alles
in `[eckigen Klammern]`.

## 1. Einrichten

```text
Richte den Notion Custom Block aus https://github.com/Newton-Systems/notion-digitales-buecherregal in
meinem Workspace ein.

1. Prüfe, ob Node.js 24 oder neuer und die Notion CLI (ntn) installiert sind. Fehlt etwas, sag mir,
   was du installieren willst, und warte auf mein Okay.
2. Prüfe mit "ntn workers availability", ob mein Workspace Custom Blocks erlaubt. Wenn ich nicht
   angemeldet bin, lass mich "ntn login" selbst ausführen. Wenn der Workspace nicht passt, hör auf
   und erkläre mir, was fehlt.
3. Lege das Projekt mit "ntn workers new buecherregal --template <Repo-Adresse>" an, installiere
   die Abhängigkeiten und lies AGENTS.md.
4. Führe "npm run check" aus und zeig mir den Block mit "npm run dev" mit Beispieldaten.
5. Frag mich, welche Bücher-Datenbank und welche Notion-Seite ich nutzen will. Zeig mir, welche
   meiner Spalten du wofür verwendest und welche fehlen. Wenn ich noch keine Datenbank habe, schlag
   mir eine vor und lege sie erst nach meinem Okay an.
6. Vergleiche meine Status und Bewertungen mit blocks/buecherregal/src/config.ts und passe die Datei
   an.
7. Veröffentliche den Block erst nach meinem Okay, füge ihn auf der Seite ein, verbinde die
   Datenbank und gib mir den Link.
8. Führe mich durch den Abschnitt „Seiteninhalte“ in der README, damit meine Notizen in den Büchern
   stehen. Den Zugang erstelle und hinterlege ich selbst. Frag mich nicht danach, sondern gib mir nur
   den Befehl. Verbinde danach die Datenbank „Bücherregal: Seiteninhalte“ mit dem Block.

Ändere nichts an meiner Datenbank, ohne vorher zu fragen.
```

## 2. An meine Datenbank anpassen

```text
Lies AGENTS.md. Passe das Bücherregal an meine Datenbank an: [Link zur Datenbank].

Das ist bei mir anders: [z. B. Status ist vom Typ „Status“ statt „Auswahl“, Autor ist eine
Verknüpfung].
Die Böden sollen so sortiert sein: [z. B. nach Genre statt nach Jahr].

Ergänze oder ändere die Spalten in src/index.ts und in data/worker_books.json, fordere nur die
nötigen Rechte an und führe am Ende "npm run check" aus. Zeig mir das Ergebnis mit Beispieldaten,
bevor du etwas veröffentlichst.
```

## 3. Cover ergänzen

```text
Ergänze in meiner Bücher-Datenbank die fehlenden Cover: [Link zur Datenbank].

1. Prüfe, ob es eine Spalte „Cover“ vom Typ „Dateien und Medien“ gibt. Wenn nicht, frag mich, ob du
   sie anlegen darfst.
2. Suche für jedes Buch ohne Cover das passende Bild, zum Beispiel bei Open Library
   (openlibrary.org/developers/api). Übertrage dabei nur Titel und Autor.
3. Zeig mir zuerst eine Liste mit Buch, gefundener Ausgabe und Bild. Markiere unsichere Treffer.
4. Lade die Bilder nach meinem Okay in Notion hoch, statt sie zu verlinken. Nur so zeigt der Block
   sie an. Überschreibe keine vorhandenen Cover.
```

## 4. Aussehen ändern

```text
Lies AGENTS.md. Ändere das Aussehen des Bücherregals so: [z. B. helles Eichenholz, andere Deko,
Regal in der Farbe meiner Seite, oder Screenshot].

Holzfarben stehen am Anfang von index.css, Buchfarben und Schriften in gestaltung.ts, Covermotive in
Motive.tsx, Deko in Deko.tsx. Nutze nur eigene Grafiken. Prüfe hellen und dunklen Modus und eine
schmale Spalte von etwa 320 Pixeln. Die Funktion soll gleich bleiben.
```

## 5. Den Zettel ändern

```text
Lies AGENTS.md. Am Regal klemmt ein kleiner Zettel. Darauf soll stehen: [Text, Name].
Der Link soll zu [Adresse] führen und so heißen: [Beschriftung]. [Oder: Entferne den Zettel.]

Ändere ZETTEL in config.ts und die Adresse unter grants in src/index.ts. Ohne Link fällt auch die
Freigabe weg.
```

## 6. Fehler finden

```text
Lies AGENTS.md. Beim Bücherregal passiert Folgendes: [Beschreibung, Fehlermeldung oder Screenshot].
Erwartet hätte ich: [Beschreibung].

Stell den Fehler zuerst mit "npm run dev" nach, erkläre mir die Ursache und behebe sie dann. Führe
am Ende "npm run check" aus.
```
