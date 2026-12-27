# Prompts

Ersetze vor dem Kopieren alles in `[eckigen Klammern]`. Die Prompts 1, 2 und 4 sind für die Notion-KI
gedacht, die übrigen für Claude Code, Codex, Cursor oder einen anderen Coding-Agenten. Prompt 1 funktioniert
in beiden.

## 1. Einrichten

In Notion `/custom` tippen, **Custom block** wählen und diesen Prompt in den Chat der Notion-KI kopieren.
Hast du schon eine Bücher-Datenbank, trag ihren Link in der ersten Zeile unter „Datenbank“ ein.

```text
Richte das digitale Bücherregal aus https://github.com/Newton-Systems/notion-digitales-buecherregal als
funktionierenden Custom Block in meinem Workspace ein. Nimm den mitgelieferten Zielblock. Gibt es keinen,
frag mich, auf welche Seite er soll. Sprich Deutsch mit mir und erkläre Fachbegriffe kurz.

Code
- Lies zuerst AGENTS.md im Repo. Übernimm Oberfläche, Bilder, Schriften und src/index.ts unverändert. Baue
  nichts nach und ersetze den Block nicht durch eine Tabelle, eine Einbettung oder einen Entwurf.
- Kommst du nicht an das Repo, hör auf und bitte mich um die ZIP-Datei.
- Lege einen neuen Worker mit eigener Kennung an.
- Der Block braucht keinen API-Zugang, keine Verbindung und keine Synchronisierung. Richte so etwas nicht
  ein und frag mich nicht nach Schlüsseln.

Datenbank: [Link zu meiner Bücher-Datenbank oder „neu anlegen“]
Lege sie auf derselben Seite unter dem Namen „Bücher“ an, wenn ich noch keine habe, mit genau diesen Spalten:
- Titel: Titel
- Autor: Text
- Status: Auswahl mit Lese ich, Leseliste, Fertig, Abgebrochen
- Beendet am: Datum
- Buchart: Auswahl mit Roman, Sachbuch, Krimi, Lyrik, Biografie
- Bewertung: Auswahl mit ⭐⭐⭐⭐⭐, ⭐⭐⭐⭐, ⭐⭐⭐, ⭐⭐, ⭐
- Seitenzahl: Zahl
- Aktuelle Seite: Zahl
- Cover: Dateien und Medien
- Notizen: Text
Trag drei Beispielbücher ein: eins mit Status „Lese ich“, eins mit „Leseliste“ und eins mit „Fertig“ und
Datum in „Beendet am“. Schreib bei einem in „Notizen“ einen kurzen Text mit einer Zeile „# Überschrift“ und
zwei Zeilen „- Punkt“.
Habe ich schon eine Datenbank, zeig mir, welche meiner Spalten du wofür nimmst und welche fehlen. Ergänze
fehlende erst nach meinem Okay. Ändere und lösche keine vorhandenen Einträge.

Verbinden und prüfen
- Der Block schreibt in „Notizen“ reinen Text. Hat meine Textspalte schon Links oder Formatierungen, lege
  eine neue Spalte „Notizen“ an, statt sie zu verwenden.
- Verbinde den Schlüssel books mit der Datenbank und ordne alle Spalten zu: title, author, status, finished,
  genre, rating, pages, currentPage, cover, notes (in der Reihenfolge der Liste oben).
- Heißen meine Status oder Bewertungen anders, ergänze sie in blocks/buecherregal/src/config.ts.
- Führe "npm run check" aus, veröffentliche den Block und prüfe, ob die Zuordnung angekommen ist.
- Sag mir am Ende, was du wirklich geprüft hast und was ich noch tun muss. Gib mir die Links zum Block und
  zur Datenbank.
```

## 2. Notizen übernehmen

Für die Notion-KI. Nur nötig, wenn du schon Notizen auf den Seiten deiner Bücher hast.

```text
Kopiere in meiner Bücher-Datenbank [Link] den Text jeder Buchseite in die Textspalte „Notizen“ derselben Zeile.

1. Fehlt die Spalte „Notizen“ vom Typ Text, lege sie an.
2. Übernimm den Text wörtlich. Kürze nichts, fasse nichts zusammen, verbessere nichts.
3. Schreib ihn als reinen Text, eine Zeile je Absatz, und behalte die Form mit diesen Zeichen: „# “ für
   Überschriften, „- “ für Listenpunkte, „1. “ für Nummern, „> “ für Zitate, „- [ ] “ und „- [x] “ für
   Aufgaben. Rücke Unterpunkte je Ebene mit zwei Leerzeichen ein. Die Zeichen sollen in der Spalte sichtbar dastehen.
4. Lass Bilder, Dateien und eingebettete Datenbanken weg.
5. Überspringe leere Seiten und Zeilen, in denen schon Notizen stehen.
6. Ändere nichts auf den Seiten selbst.

Beginne mit einem Buch und zeig mir das Ergebnis. Mach erst nach meinem Okay weiter. Nenne mir am Ende die
Bücher, bei denen etwas weggefallen ist.
```

## 3. An meine Datenbank anpassen

```text
Lies AGENTS.md. Passe das Bücherregal an meine Datenbank an: [Link zur Datenbank].

Das ist bei mir anders: [z. B. Status ist vom Typ „Status“ statt „Auswahl“, Autor ist eine
Verknüpfung].
Die Böden sollen so sortiert sein: [z. B. nach Genre statt nach Jahr].

Ergänze oder ändere die Spalten in src/index.ts und in data/worker_books.json, fordere nur die
nötigen Rechte an und führe am Ende "npm run check" aus. Zeig mir das Ergebnis mit Beispieldaten,
bevor du etwas veröffentlichst.
```

## 4. Cover ergänzen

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

## 5. Aussehen ändern

```text
Lies AGENTS.md. Ändere das Aussehen des Bücherregals so: [z. B. helles Eichenholz, andere Deko,
Regal in der Farbe meiner Seite, oder Screenshot].

Holzfarben stehen am Anfang von index.css, Buchfarben und Schriften in gestaltung.ts, Covermotive in
Motive.tsx, Deko in Deko.tsx. Nutze nur eigene Grafiken. Prüfe hellen und dunklen Modus und eine
schmale Spalte von etwa 320 Pixeln. Die Funktion soll gleich bleiben.
```

## 6. Den Zettel ändern

```text
Lies AGENTS.md. Am Regal klemmt ein kleiner Zettel. Darauf soll stehen: [Text, Name].
Der Link soll zu [Adresse] führen und so heißen: [Beschriftung]. [Oder: Entferne den Zettel.]

Ändere ZETTEL in config.ts und die Adresse unter grants in src/index.ts. Ohne Link fällt auch die
Freigabe weg.
```

## 7. Fehler finden

```text
Lies AGENTS.md. Beim Bücherregal passiert Folgendes: [Beschreibung, Fehlermeldung oder Screenshot].
Erwartet hätte ich: [Beschreibung].

Stell den Fehler zuerst mit "npm run dev" nach, erkläre mir die Ursache und behebe sie dann. Führe
am Ende "npm run check" aus.
```
