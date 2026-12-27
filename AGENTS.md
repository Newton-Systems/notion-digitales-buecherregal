# AGENTS.md

Hinweise für Coding-Agenten (Claude Code, Codex, Cursor und andere).

## Was das ist

Ein digitales Bücherregal als Notion Custom Block. Die React-Oberfläche liegt in
`blocks/buecherregal/`, angemeldet wird der Block in `src/index.ts`. Er liest eine
Bücher-Datenbank, legt neue Zeilen an und ändert den Lesestand. Aufgeschlagene Bücher zeigen den Text
ihrer Notion-Seite. Den kann ein Block nicht selbst lesen, deshalb kopiert ihn ein Sync des Workers in
eine eigene Datenbank (`src/seiteninhalte.ts`).

Meist sollst du den Block **einrichten** oder **an eine vorhandene Datenbank anpassen**. Sprich mit
der Person in ihrer Sprache und erkläre Fachbegriffe kurz.

## Zuerst lesen

Custom Blocks sind in der Beta. Verlass dich nicht auf dein Vorwissen, sondern lies nach
`npm install`:

- `node_modules/@notionhq/workers/skills/custom-blocks/SKILL.md`: Anmeldung, Rechte, Grenzen, Deploy
- `node_modules/@notionhq/custom-blocks/README.md` und der Ordner `docs/` daneben: SDK
- `node_modules/@notionhq/custom-blocks-dev-shell/docs/`: Beispieldaten

## Befehle

| Befehl                                                              | Zweck                                          |
| ------------------------------------------------------------------- | ---------------------------------------------- |
| `npm run dev`                                                       | Vorschau mit Beispieldaten                     |
| `npm run check`                                                     | Typen und Build prüfen                         |
| `ntn workers availability --json`                                   | Prüfen, ob der Workspace Custom Blocks erlaubt |
| `ntn workers deploy --name buecherregal`                            | Erster Deploy. Spätere Deploys ohne `--name`   |
| `ntn workers env set NAME=wert`                                     | Zugang und Datenbank für den Sync hinterlegen  |
| `ntn workers sync trigger seiteninhalteAbgleichen`                  | Seiteninhalte sofort übertragen                |
| `ntn workers customblocks make --key buecherregal --target <Seite>` | Block auf einer Seite einfügen                 |

## Dateien in `blocks/buecherregal/src/`

| Datei | Inhalt |
| --- | --- |
| `config.ts` | Überschrift, Status, Lieblingsbewertungen, Zettel |
| `App.tsx` | Verbindung zu Notion: lesen, anlegen, ändern, öffnen, Fehlerzustände |
| `Regal.tsx` | Kopfzeile, Filter, Böden und was gerade vor dem Regal liegt |
| `buecher.ts` | Zeile in Buch umwandeln, Böden bilden, suchen und filtern |
| `aufstellung.ts` | Rechnet aus, welches Buch als Rücken, im Stapel oder mit Cover dasteht |
| `gestaltung.ts`, `schriften.ts` | Festes Aussehen je Titel, Text in Rücken und Cover einpassen |
| `Buch.tsx`, `Motive.tsx`, `Deko.tsx` | Rücken, liegendes Buch, Cover und eigene Zeichnungen |
| `bewegung.ts`, `umstellen.ts` | Alle Bewegungen: herausziehen, aufschlagen, einstellen, umräumen |
| `Buehne.tsx` | Das große Buch, seine Maße, Tastatur im Dialog |
| `OffenesBuch.tsx` | Aufgeschlagenes Buch: Seitenumbruch, Blättern, Fahnen |
| `Karte.tsx` | Karte vorn im Buch mit dem Lesestand |
| `NeuesBuch.tsx`, `Zettel.tsx` | Neues Buch mit Vorschau, Zettel am Regal |
| `seitentext.ts`, `markdown.ts`, `Inhalt.tsx` | Seitentext holen, zerlegen und setzen |

## Benötigte Daten

| Schlüssel | Spaltentyp | Zugriff |
| --- | --- | --- |
| `books.title` | Titel, Pflicht | lesen, anlegen |
| `books.author` | Text | lesen, anlegen |
| `books.status` | Auswahl | lesen, anlegen, ändern |
| `books.finished` | Datum | lesen, anlegen, ändern |
| `books.genre` | Auswahl | lesen, anlegen |
| `books.rating` | Auswahl | lesen, anlegen, ändern |
| `books.pages` | Zahl | lesen, anlegen |
| `books.currentPage` | Zahl | lesen, ändern |
| `books.cover` | Dateien und Medien | lesen |
| `contents.book` | Titel | lesen |
| `contents.pageId` | Text, Seiten-ID ohne Bindestriche | lesen |
| `contents.text` | Text, Markdown der Seite | lesen |

`contents` ist die Datenbank „Bücherregal: Seiteninhalte“. Der Deploy legt sie an, nur der Sync
schreibt hinein. Der Sync braucht am Worker `NOTION_API_TOKEN` und `BUECHER_DATENBANK` (Link oder ID).
Fehlt eines davon, tut er nichts. Den Zugang erstellt und hinterlegt die Person selbst. Lass ihn dir
nie in den Chat schicken.

Nutze vorhandene Datenbanken und Spalten der Person. Zugeordnet wird in den Block-Einstellungen unter
**Data access** oder über die Notion API. Eine neue Spalte oder Datenbank legst du nur nach
Rückfrage an. Ist der Status in Notion vom Typ „Status“, genügt es, in `src/index.ts` und
`data/worker_books.json` den Typ von `select` auf `status` zu ändern. Der übrige Code kann beides.

## Regeln

- Vor dem ersten Deploy und vor jeder Änderung an einer Datenbank das Okay der Person einholen. Ein
  Deploy ändert den Block auf allen Seiten, die ihn nutzen.
- Im Code nur Schlüssel verwenden, nie IDs aus Notion.
- Kommt eine Spalte dazu: `src/index.ts`, `data/worker_books.json` und die Tabelle oben anpassen.
- Außer dem Titel darf jede Spalte fehlen. Der Block muss dann trotzdem funktionieren.
- Unter `grants` nur Rechte eintragen, die der Block wirklich braucht.
- Keine Passwörter oder API-Schlüssel in `blocks/`. Wer den Block sieht, kann den Code lesen.
- Kopfzeile, Felder und Infokarte über Notion-Design-Tokens (`var(--…)`) färben. Nur Regal und
  Bücher haben eigene Farben.
- Maße der Bücher stehen in `aufstellung.ts`. `ABSTAND` dort muss zum Außenabstand von `.stapel` und
  `.cover` in `index.css` passen.
- Bewegt werden nur `transform`, `translate` und `opacity`. Jede Bewegung muss sich mittendrin
  abbrechen oder umkehren lassen und bei „Bewegung reduzieren“ entfallen.
- Schmal gilt nach Blockbreite, nicht nach Gerät: bis 520 Pixel größere Bücher und Böden zum Wischen
  (`Regal.tsx`), unter 700 Pixeln eine Buchseite statt zwei (`buehnenmasse` in `Buehne.tsx`).
- Für Finger: Ziele der Bedienung ab 42 Pixeln, Eingabefelder ab 16 Pixeln Schrift, nichts nur über Hover.
- Keine SVG-Filter auf großen Flächen, die Vorschau ruckelt sonst. Holz und Leinen sind deshalb
  gerasterte Bilder, ihre Quellen liegen in `assets/quelle/`.
- `PERSPEKTIVE` in `bewegung.ts` muss zu `perspective` von `.raum` in `index.css` passen.
- In die Datenbank der Seiteninhalte dürfen keine Bildadressen von Notion gelangen. Sie enthalten
  Zugangsschlüssel. Dafür sorgt `bereinige` in `src/seiteninhalte.ts`.
- Kein `<form>`: Notion blockiert das Absenden in Custom Blocks.
- Keine fremden Coverbilder, Logos oder Schriften ohne passende Lizenz ins Repo legen.
- Zustände für „lädt“, „nicht verbunden“, „kein Zugriff“, „leer“ und „Fehler“ erhalten.

## Vor dem Abschluss prüfen

1. `npm run check` läuft ohne Fehler.
2. In der Vorschau: suchen, filtern, Buch aufschlagen, blättern, Lesestand ändern, Buch hinzufügen,
   heller und dunkler Modus, nur mit der Tastatur.
   Dann alles noch einmal schmal, mit Touch: als Block mit 280 und 350 Pixeln, und in der Dev Shell
   unter **Layout > Page** mit 390 × 700 und quer mit 844 × 340. So öffnet die Notion-App den Block.
3. Bewegungen auch unter Druck prüfen: Esc mitten im Öffnen, schnell blättern, Richtung wechseln.
4. Nach dem Deploy: in Notion ein Buch aufschlagen und mit einer Testzeile anlegen und ändern.

Die Vorschau bildet Notions Rechte und Netzwerkfreigaben nicht vollständig ab. Sag deutlich, wenn du
nur dort getestet hast.
