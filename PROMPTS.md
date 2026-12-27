# Prompts

Die Prompts 1, 2 und 4 sind für die Notion-KI gedacht. Du kopierst sie, wie sie sind, die KI fragt nach allem,
was sie wissen muss. Die übrigen sind für Claude Code, Codex, Cursor oder einen anderen Coding-Agenten. Ersetze
dort vorher alles in `[eckigen Klammern]`. Prompt 1 funktioniert in beiden.

## 1. Einrichten

In Notion `/custom` tippen, **Custom block** wählen und diesen Prompt in den Chat der Notion-KI kopieren. Du
musst nichts ausfüllen. Zuerst stellt dir die KI ein paar Fragen, erst nach deiner Antwort legt sie etwas an.

```text
Richte das digitale Bücherregal aus https://github.com/Newton-Systems/notion-digitales-buecherregal als
funktionierenden Custom Block in meinem Workspace ein. Sprich Deutsch mit mir und erkläre Fachbegriffe kurz.

SCHRITT 1: ERST FRAGEN
Lege nichts an und ändere nichts, bevor ich geantwortet habe. Stell mir die Fragen zusammen in einer
Nachricht und warte dann. Lass Fragen weg, die ich schon beantwortet habe.

1. Habe ich schon eine Datenbank mit meinen Büchern? Such vorher selbst in meinem Workspace danach und nenne
   mir passende Treffer mit Link, damit ich nur auswählen muss. Findest du keine, sag das und frag trotzdem,
   ob es eine gibt. Entscheide nicht selbst, welche es ist.
2. Falls ich keine habe: Soll die neue Datenbank drei Beispielbücher enthalten oder leer sein?
3. Wohin soll das Regal? Hat Notion dir schon einen Zielblock oder eine Zielseite mitgegeben, nenne mir die
   Seite und nimm sie, ohne zu fragen. Sonst frag mich, ob es auf eine vorhandene Seite soll (welche?) oder
   ob du eine neue Seite „Bücherregal“ anlegen sollst.

Ist eine Antwort unklar, frag noch einmal nach, statt zu raten.

SCHRITT 2: DATENBANK VORBEREITEN
Der Block nutzt diese Spalten. In Klammern steht der Schlüssel im Code:
- Titel (title): Titel
- Autor (author): Text
- Status (status): Auswahl mit Lese ich, Leseliste, Fertig, Abgebrochen
- Beendet am (finished): Datum
- Buchart (genre): Auswahl mit Roman, Sachbuch, Krimi, Lyrik, Biografie
- Bewertung (rating): Auswahl mit ⭐⭐⭐⭐⭐, ⭐⭐⭐⭐, ⭐⭐⭐, ⭐⭐, ⭐
- Seitenzahl (pages): Zahl
- Aktuelle Seite (currentPage): Zahl
- Cover (cover): Dateien und Medien
- Notizen (notes): Text

Wenn ich schon eine Datenbank habe:
- Zeig mir in einer kurzen Tabelle, welche meiner Spalten du wofür nimmst und welche fehlen. Die Namen dürfen
  anders sein, der Typ muss stimmen (bei Status geht auch der Typ „Status“). Pflicht ist nur der Titel.
- Frag mich, welche fehlenden Spalten du ergänzen darfst, und warte auf mein Okay. Ohne „Notizen“ kann ich im
  Buch nicht schreiben, sag mir das dazu.
- Der Block speichert in „Notizen“ reinen Text. Hat meine Textspalte schon Links oder Formatierungen, schlag
  mir eine neue Spalte vor.
- Ändere und lösche keine vorhandenen Einträge, Spalten oder Auswahlwerte.

Wenn ich noch keine habe:
- Lege die Datenbank „Bücher“ mit genau diesen Spalten auf der Seite an, auf die das Regal kommt.
- Will ich Beispielbücher, trag drei ein: eins mit „Lese ich“, eins mit „Leseliste“ und eins mit „Fertig“ und
  einem Datum in „Beendet am“. Schreib bei einem in „Notizen“ einen kurzen Text mit einer Zeile
  „# Überschrift“ und zwei Zeilen „- Punkt“.

SCHRITT 3: BLOCK BAUEN
- Lies zuerst AGENTS.md im Repo. Kommst du nicht an das Repo, hör auf und bitte mich um die ZIP-Datei.
- Übernimm den Code, die Bilder und die Schriften aus dem Repo. Baue nichts nach und ersetze den Block nicht
  durch eine Tabelle, eine Einbettung oder einen Entwurf.
- Ändere nur, was meine Datenbank verlangt: Heißen meine Status oder Bewertungen anders, ergänze sie in
  blocks/buecherregal/src/config.ts. Hat meine Spalte den Typ „Status“ statt „Auswahl“, geh vor, wie es in
  AGENTS.md steht.
- Lege einen neuen Worker mit eigener Kennung an.
- Der Block braucht keinen API-Zugang, keine Verbindung und keine Synchronisierung. Richte so etwas nicht
  ein und frag mich nicht nach Schlüsseln.
- Führe "npm run check" aus und veröffentliche den Block.

SCHRITT 4: VERBINDEN UND PRÜFEN
- Setz den Block an die Stelle aus Schritt 1.
- Verbinde den Schlüssel books mit der Datenbank und ordne jede vorhandene Spalte ihrem Schlüssel zu.
- Prüfe, ob die Zuordnung angekommen ist.
- Sag mir am Ende, was du wirklich geprüft hast und was ich noch tun muss. Gib mir die Links zum Block und
  zur Datenbank.
- Hatte ich schon eine Datenbank, frag mich, ob auf den Seiten meiner Bücher Notizen stehen. Wenn ja, verweise
  mich auf den Prompt „Notizen übernehmen“ in PROMPTS.md.
```

## 2. Notizen übernehmen

Für die Notion-KI. Nur nötig, wenn du schon Notizen auf den Seiten deiner Bücher hast.

```text
Kopiere in meiner Bücher-Datenbank den Text jeder Buchseite in die Textspalte „Notizen“ derselben Zeile.
Such zuerst die Datenbank, nenne mir deine Treffer mit Link und frag mich, welche es ist. Ändere vorher nichts.

1. Fehlt die Spalte „Notizen“ vom Typ Text, frag mich, ob du sie anlegen darfst.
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
Ergänze in meiner Bücher-Datenbank die fehlenden Cover. Such zuerst die Datenbank, nenne mir deine Treffer mit
Link und frag mich, welche es ist. Ändere vorher nichts.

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
