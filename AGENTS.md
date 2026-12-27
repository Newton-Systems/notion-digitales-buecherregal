# AGENTS.md

Hinweise für Coding-Agenten (Claude Code, Codex, Cursor und andere).

## Was das ist

Ein digitales Bücherregal als Notion Custom Block. Die React-Oberfläche liegt in
`blocks/buecherregal/`, angemeldet wird der Block in `src/index.ts`. Er liest eine
Bücher-Datenbank, legt neue Zeilen an und ändert Lesestand und Notizen. Aufgeschlagene Bücher zeigen die
Textspalte „Notizen“, geschrieben wird direkt im Buch. Der Worker liefert nur den Block aus: Es gibt keinen
Sync, keinen API-Zugang und keine zweite Datenbank. Das soll so bleiben, damit andere den Block ohne
technische Einrichtung nutzen können.

Meist sollst du den Block **einrichten** oder **an eine vorhandene Datenbank anpassen**. Sprich mit
der Person in ihrer Sprache und erkläre Fachbegriffe kurz.

Frag vor dem Einrichten, ob es schon eine Bücher-Datenbank gibt und auf welche Seite der Block soll, und warte
auf die Antwort. Gibt es keine Datenbank, legst du eine neue an. Der Ablauf steht in `PROMPTS.md` unter
„Einrichten“.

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
| `notizen.ts` | Notizen speichern, Fehler und gleichzeitige Änderungen in Notion |
| `Schreibseite.tsx` | Seite zum Schreiben mit Knöpfen |
| `markdown.ts`, `Inhalt.tsx` | Notizen zerlegen und setzen |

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
| `books.notes` | Text, reiner Text mit Zeichen wie `# ` und `- ` | lesen, ändern |

Blöcke können den Text einer Notion-Seite nicht lesen, nur ihre Spalten. Vorhandene Seitennotizen kopiert
der Prompt „Notizen übernehmen“ aus `PROMPTS.md` einmalig in die Spalte.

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
- Geschriebenes darf nie verloren gehen: nicht beim Zuklappen, nicht bei einem Fehler und nicht, wenn
  jemand den Text gleichzeitig in Notion ändert. Das regelt `notizen.ts`.
- Kein `<form>`: Notion blockiert das Absenden in Custom Blocks.
- Keine fremden Coverbilder, Logos oder Schriften ohne passende Lizenz ins Repo legen.
- Zustände für „lädt“, „nicht verbunden“, „kein Zugriff“, „leer“ und „Fehler“ erhalten.

## Vor dem Abschluss prüfen

1. `npm run check` läuft ohne Fehler.
2. In der Vorschau: suchen, filtern, Buch aufschlagen, blättern, Notizen schreiben, Lesestand ändern, Buch hinzufügen,
   heller und dunkler Modus, nur mit der Tastatur.
   Dann alles noch einmal schmal, mit Touch: als Block mit 280 und 350 Pixeln, und in der Dev Shell
   unter **Layout > Page** mit 390 × 700 und quer mit 844 × 340. So öffnet die Notion-App den Block.
3. Bewegungen auch unter Druck prüfen: Esc mitten im Öffnen, schnell blättern, Richtung wechseln.
4. Nach dem Deploy: in Notion ein Buch aufschlagen und mit einer Testzeile anlegen und ändern.

Die Vorschau bildet Notions Rechte und Netzwerkfreigaben nicht vollständig ab. Sag deutlich, wenn du
nur dort getestet hast.
