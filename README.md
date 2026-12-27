# Digitales Bücherregal für Notion

Deine Bücher-Datenbank als Holzregal, direkt auf deiner Notion-Seite. Zieh ein Buch heraus, schlag es
auf und blättere durch deine Notizen.

![Holzregal mit Buchrücken, liegenden Stapeln und Covern, sortiert nach Lesejahr](docs/vorschau.jpg)

![Aufgeschlagenes Buch, dessen Seite gerade umgeblättert wird](docs/aufgeschlagen.jpg)

## Das kann es

- **Oberster Boden:** Bücher, die du gerade liest, mit rotem Lesebändchen.
- **Darunter:** ein Boden je Jahr, in dem du ein Buch beendet hast. Alles andere steht nach Status.
- **Echte Cover** aus deiner Datenbank. Bücher ohne Bild bekommen ein eigenes gestaltetes Cover, das
  immer gleich bleibt.
- **Dicke Bücher sind dick:** Die Seitenzahl bestimmt die Breite des Buchrückens.
- **Bücher aufschlagen:** Ein Klick zieht das Buch aus dem Regal. Darin steht, was du auf seiner
  Notion-Seite geschrieben hast, auf echten Seiten zum Umblättern. Fahnen am Rand springen zu den
  Überschriften.
- **Lesestand pflegen:** Vorn im Buch klebt eine Karte für Status, Bewertung, Lesezeichen und
  Abschlussdatum. „Ausgelesen“ füllt alles aus, und das Buch wandert auf den passenden Boden.
- **Neue Bücher einstellen:** Du siehst das Buch beim Ausfüllen entstehen, danach fliegt es an seinen
  Platz.
- **Eigene Ansicht fürs Handy:** größere Bücher, Böden zum Wischen, Blättern mit dem Daumen und ein
  Kapitelverzeichnis. Auch quer gehalten und in schmalen Notion-Spalten passt sich das Regal an.
- Suchen, filtern und alles mit der Tastatur bedienen.
- Irgendwo klemmt ein kleiner Zettel.

## Du brauchst

- einen Notion-Workspace mit Business- oder Enterprise-Plan, in dem Workers aktiviert sind und du
  Workers erstellen darfst
- [Node.js](https://nodejs.org) 24 oder neuer
- eine Notion-Datenbank mit deinen Büchern

Der Block ist ein Custom Block. Custom Blocks sind bei Notion noch in der Beta. Befehle und Menüs
können sich ändern.

## Auf dem Handy

In der Notion-App für iOS und Android erscheint der Block auf der Seite als Karte. Tippe darauf, dann
öffnet sich das Regal im Vollbild.

![Regal, aufgeschlagenes Buch und neues Buch auf dem Handy](docs/handy.jpg)

## Einrichten mit einem Coding-Agenten

Kopiere den [Einrichtungs-Prompt](PROMPTS.md#1-einrichten) in Claude Code, Codex oder Cursor. Der
Agent führt dich durch alle Schritte.

## Einrichten von Hand

1. Notion CLI installieren und anmelden:

   ```bash
   npm install -g ntn
   ntn login
   ```

2. Projekt anlegen:

   ```bash
   ntn workers new buecherregal --template https://github.com/newtontemplates/notion-digitales-buecherregal
   cd buecherregal
   npm install
   ```

3. Mit Beispieldaten ausprobieren. Öffne dazu die angezeigte Adresse im Browser:

   ```bash
   npm run dev
   ```

4. In deinen Workspace bringen:

   ```bash
   ntn workers deploy --name buecherregal
   ```

5. Block auf einer Seite einfügen: in Notion `/buecherregal` tippen. Am schönsten sieht das Regal auf
   einer Seite mit voller Breite aus.

6. In den Einstellungen des Blocks unter **Data access** deine Datenbank wählen und die Spalten
   zuordnen. Nur der Titel ist Pflicht:

   | Im Block       | Spaltentyp in Notion | Wofür                                             |
   | -------------- | -------------------- | ------------------------------------------------- |
   | Titel          | Titel                | Buchrücken und Cover                              |
   | Autor          | Text                 | Buchrücken, Cover und Suche                       |
   | Status         | Auswahl              | oberster Boden und Böden für nicht beendete Bücher |
   | Beendet am     | Datum                | Boden je Jahr                                     |
   | Buchart        | Auswahl              | Filter                                            |
   | Bewertung      | Auswahl              | Filter, beste Bücher zeigen eher ihr Cover        |
   | Seitenzahl     | Zahl                 | Breite des Buchrückens                            |
   | Aktuelle Seite | Zahl                 | Lesezeichen und Fortschritt                       |
   | Cover          | Dateien und Medien   | echtes Coverbild                                  |

   Deine Spalten dürfen anders heißen, nur der Typ muss stimmen.

7. Damit deine Notizen in den Büchern stehen, richte noch die [Seiteninhalte](#seiteninhalte) ein.
   Ohne diesen Schritt funktioniert alles andere, die Bücher sind innen nur leer.

Nach Änderungen am Code genügt `ntn workers deploy`, ohne `--name`.

## Seiteninhalte

Ein Custom Block darf die Spalten einer Datenbank lesen, aber nicht den Text der Seiten. Deshalb
kopiert der Worker den Text jeder Buchseite alle fünf Minuten in eine eigene Datenbank, und der Block
liest ihn dort. Übertragen wird nur, was sich geändert hat. Die Datenbank „Bücherregal:
Seiteninhalte“ legt der Deploy selbst an.

1. Erstelle einen Zugang, mit dem der Worker deine Buchseiten lesen darf. Öffne dazu die
   [Notion-Entwicklerseite](https://app.notion.com/developers/connections) und lege eine interne
   Verbindung an, die nur Inhalte lesen darf. Gib ihr danach Zugriff auf deine Bücher-Datenbank.
2. Hinterlege den Zugang und den Link zu deiner Bücher-Datenbank beim Worker. Gib den Zugang nur hier
   ein, nie in eine Datei oder einen Chat:

   ```bash
   ntn workers env set NOTION_API_TOKEN=dein-zugang
   ntn workers env set BUECHER_DATENBANK="link-zu-deiner-datenbank"
   ```

3. Starte die erste Übertragung:

   ```bash
   ntn workers sync trigger seiteninhalteAbgleichen
   ```

4. Wähle in den Einstellungen des Blocks unter **Data access** als zweite Datenbank „Bücherregal:
   Seiteninhalte“ und ordne Buch, Seiten-ID und Inhalt zu.

Überschriften, Listen, Aufgaben, Zitate, Kästen, Tabellen und Code erscheinen wie gesetzt. Bei Bildern
und Dateien steht ein Hinweis, dass sie in Notion liegen. Schreiben kannst du weiter nur in Notion, der
Knopf „In Notion bearbeiten“ bringt dich hin.

## Echte Cover

Lade das Coverbild in die Spalte „Cover“ hoch. Bilder, die in Notion liegen, zeigt der Block ohne
weitere Freigabe. Bei Links zu fremden Seiten erscheint stattdessen das gestaltete Cover, weil Notion
fremde Adressen im Block sperrt.

Bei vielen Büchern hilft der Prompt [Cover ergänzen](PROMPTS.md#3-cover-ergänzen). Buchcover sind
meist urheberrechtlich geschützt. Prüfe das, bevor du eine Seite mit Covern veröffentlichst.

## Anpassen

In [`blocks/buecherregal/src/config.ts`](blocks/buecherregal/src/config.ts) stehen die Überschrift,
die Status für den obersten Boden und für „Ausgelesen“, deine Lieblingsbewertungen, die Zahl der
sichtbaren Böden und der Text auf dem Zettel. Mit `ZETTEL = null` verschwindet er. Die Holzfarben
stehen am Anfang von [`index.css`](blocks/buecherregal/src/index.css). Für alles andere gibt es
[fertige Prompts](PROMPTS.md).

## Wenn etwas nicht klappt

| Problem                                     | Lösung                                                                                             |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `deploy` wird abgelehnt                     | `ntn workers availability` zeigt, ob Plan, Workers und deine Rechte passen.                        |
| Block fragt nach einer Datenbank            | Unter **Data access** die Datenbank wählen und die Spalte „Titel“ zuordnen.                        |
| Alle Bücher stehen auf einem Boden          | „Status“ und „Beendet am“ zuordnen.                                                                |
| Der oberste Boden fehlt                     | Den Namen deines Status in `config.ts` bei `STATUS_AKTUELL` ergänzen.                              |
| Ein echtes Cover erscheint nicht            | Das Bild in Notion hochladen statt zu verlinken. Auf jedem Boden zeigen nur einige Bücher ihr Cover. |
| Status lässt sich nicht zuordnen            | Der Block erwartet den Typ „Auswahl“. Für „Status“ gibt es einen [Prompt](PROMPTS.md#2-an-meine-datenbank-anpassen). |
| Andere sehen den Block, aber keine Bücher   | Auch die Datenbank für diese Personen freigeben. Der Block zeigt nur, was sie selbst sehen dürfen. |
| Im Buch steht „Noch ohne Text“              | Die zweite Datenbank unter **Data access** verbinden, siehe [Seiteninhalte](#seiteninhalte).       |
| Im Buch steht dauerhaft „Frisch gedruckt“   | `ntn workers sync status` zeigt, ob die Übertragung läuft. Meist fehlt der Zugang oder die Freigabe der Datenbank. |
| Eine Änderung fehlt im Buch                 | Bis zu sieben Minuten warten. Eine Seite, an der du gerade schreibst, kommt zuletzt dran.          |
| Buch lässt sich nicht hinzufügen            | Die Person braucht Bearbeitungsrechte in der Datenbank.                                            |
| Nicht alle Bücher erscheinen                | Notion liefert höchstens 999 Zeilen pro Abfrage. Der Block weist dann darauf hin.                  |

## Datenschutz

Der Block liest die verbundenen Datenbanken. In deiner Bücher-Datenbank legt er neue Bücher an und
ändert Status, Bewertung, Lesezeichen und Abschlussdatum, wenn du sie im Buch änderst. Alles bleibt in
deinem Notion-Workspace. Auch die Schriften liegen im Block selbst.

Die Datenbank „Bücherregal: Seiteninhalte“ enthält eine Kopie deiner Notizen. Wer sie sehen darf, kann
alle Notizen lesen. Gib sie also nur Personen frei, die auch deine Buchseiten sehen dürfen.

Freigegeben ist eine einzige fremde Adresse: der Link auf dem Zettel. Er öffnet sich erst, wenn du ihn
anklickst und Notions Rückfrage bestätigst. Welche Rechte der Block anfordert, steht unter `grants` in
[`src/index.ts`](src/index.ts).

## Lizenz

[MIT](LICENSE). Die Schriften kommen über [Fontsource](https://fontsource.org) und stehen unter der
SIL Open Font License 1.1. Dieses Projekt steht in keiner Verbindung zu Notion Labs, Inc.
