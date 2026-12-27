# Digitales Bücherregal für Notion

Deine Bücher-Datenbank als Holzregal, direkt auf deiner Notion-Seite. Zieh ein Buch heraus, schlag es
auf, blättere durch deine Notizen und schreib direkt darin weiter.

![Holzregal mit Buchrücken, liegenden Stapeln und Covern, sortiert nach Lesejahr](docs/vorschau.jpg)

![Aufgeschlagenes Buch, dessen Seite gerade umgeblättert wird](docs/aufgeschlagen.jpg)

![Rechts wird geschrieben, links entsteht die gesetzte Buchseite](docs/schreiben.jpg)

## Das kann es

- **Oberster Boden:** Bücher, die du gerade liest, mit rotem Lesebändchen.
- **Darunter:** ein Boden je Jahr, in dem du ein Buch beendet hast. Alles andere steht nach Status.
- **Echte Cover** aus deiner Datenbank. Bücher ohne Bild bekommen ein eigenes gestaltetes Cover, das
  immer gleich bleibt.
- **Dicke Bücher sind dick:** Die Seitenzahl bestimmt die Breite des Buchrückens.
- **Bücher aufschlagen:** Ein Klick zieht das Buch aus dem Regal. Darin stehen deine Notizen auf
  echten Seiten zum Umblättern. Fahnen am Rand springen zu den Überschriften.
- **Im Buch schreiben:** Knöpfe für Überschrift, Fett, Liste, Zitat und Aufgabe, daneben entsteht die
  gesetzte Seite. Gespeichert wird von selbst, in einer Textspalte deiner Datenbank.
- **Lesestand pflegen:** Vorn im Buch klebt eine Karte für Status, Bewertung, Lesezeichen und
  Abschlussdatum. „Ausgelesen“ füllt alles aus, und das Buch wandert auf den passenden Boden.
- **Neue Bücher einstellen:** Du siehst das Buch beim Ausfüllen entstehen, danach fliegt es an seinen
  Platz.
- **Eigene Ansicht fürs Handy:** größere Bücher, Böden zum Wischen, Blättern mit dem Daumen und ein
  Kapitelverzeichnis. Auch quer gehalten und in schmalen Notion-Spalten passt sich das Regal an.
- Suchen, auch in den Notizen, filtern und alles mit der Tastatur bedienen.
- Irgendwo klemmt ein kleiner Zettel.

## Du brauchst

- einen Notion-Workspace mit Business- oder Enterprise-Plan, in dem Workers aktiviert sind und du
  Workers erstellen darfst

Sonst nichts. Du musst keine Verbindung, keinen API-Zugang und keine Synchronisierung einrichten. Eine
Bücher-Datenbank kannst du mitbringen oder anlegen lassen.

Der Block ist ein Custom Block. Custom Blocks sind bei Notion noch in der Beta. Befehle und Menüs
können sich ändern.

## Einrichten mit der Notion-KI

1. Öffne am Computer eine Notion-Seite, tippe `/custom` und wähle **Custom block**. Für ein Regal, das
   die ganze Seite füllt, nimm **Custom page**.
2. Kopiere den [Einrichtungs-Prompt](PROMPTS.md#1-einrichten) in den Chat der Notion-KI. Lass den Verweis
   auf den Block stehen, den Notion dort einträgt.
3. Beantworte die Fragen der KI: ob du schon eine Bücher-Datenbank hast und wohin das Regal soll. Erst danach
   legt sie etwas an.
4. Öffne den fertigen Block und bestätige Notions Frage nach dem Zugriff auf deine Datenbank.

Die KI holt den Code aus diesem Repo, legt die Datenbank an oder nutzt deine und verbindet beides. Das
verbraucht Notion-Credits. Den Block zu benutzen kostet keine.

Kommt die KI nicht an das Repo, lade es hier unter **Code > Download ZIP** herunter und hänge die Datei an
den Chat an. Klappt auch das nicht, nimm den nächsten Weg.

## Auf dem Handy

In der Notion-App für iOS und Android erscheint der Block auf der Seite als Karte. Tippe darauf, dann
öffnet sich das Regal im Vollbild.

![Regal, aufgeschlagenes Buch und neues Buch auf dem Handy](docs/handy.jpg)

## Einrichten mit einem Coding-Agenten

Derselbe [Einrichtungs-Prompt](PROMPTS.md#1-einrichten) funktioniert in Claude Code, Codex oder Cursor.
Dafür brauchst du [Node.js](https://nodejs.org) 24 oder neuer und meldest dich einmal mit `ntn login` bei
Notion an.

## Einrichten von Hand

1. Notion CLI installieren und anmelden:

   ```bash
   npm install -g ntn
   ntn login
   ```

2. Projekt anlegen und, wenn du magst, mit Beispieldaten ausprobieren:

   ```bash
   ntn workers new buecherregal --template https://github.com/Newton-Systems/notion-digitales-buecherregal
   cd buecherregal
   npm install
   npm run dev
   ```

3. In deinen Workspace bringen:

   ```bash
   ntn workers deploy --name buecherregal
   ```

4. Block auf einer Seite einfügen: in Notion `/buecherregal` tippen. Am schönsten sieht das Regal auf
   einer Seite mit voller Breite aus.

5. In den Einstellungen des Blocks unter **Data access** deine [Datenbank](#die-datenbank) wählen und die
   Spalten zuordnen.

Nach Änderungen am Code genügt `ntn workers deploy`, ohne `--name`.

## Die Datenbank

Eine Zeile je Buch. Nur der Titel ist Pflicht. Deine Spalten dürfen anders heißen, nur der Typ muss stimmen.

| Spalte         | Typ in Notion      | Wofür                                              |
| -------------- | ------------------ | -------------------------------------------------- |
| Titel          | Titel              | Buchrücken und Cover                               |
| Autor          | Text               | Buchrücken, Cover und Suche                        |
| Status         | Auswahl            | oberster Boden und Böden für nicht beendete Bücher |
| Beendet am     | Datum              | Boden je Jahr                                      |
| Buchart        | Auswahl            | Filter                                             |
| Bewertung      | Auswahl            | Filter, beste Bücher zeigen eher ihr Cover         |
| Seitenzahl     | Zahl               | Breite des Buchrückens                             |
| Aktuelle Seite | Zahl               | Lesezeichen und Fortschritt                        |
| Cover          | Dateien und Medien | echtes Coverbild                                   |
| Notizen        | Text               | was im Buch steht                                  |

## Notizen im Buch

Schlag ein Buch auf und tippe auf **Schreiben**, auf dem Handy auf den Stift. Der Text landet in der Spalte
„Notizen“. Du kannst ihn auch dort in Notion bearbeiten, das Buch zieht sofort nach.

Die Spalte speichert reinen Text. Schreibst du im Buch, fallen Links und Formatierungen weg, die du in Notion
in die Spalte gesetzt hast. Nimm deshalb am besten eine neue Spalte. Einfache Zeichen am Zeilenanfang geben ihm seine Form, die Knöpfe setzen
sie für dich:

| Zeichen      | Im Buch                     |
| ------------ | --------------------------- |
| `# Text`     | Überschrift und Fahne       |
| `**Text**`   | fett                        |
| `- Text`     | Listenpunkt                 |
| `1. Text`    | nummerierte Liste           |
| `> Text`     | Zitat                       |
| `- [ ] Text` | Aufgabe, mit `[x]` erledigt |

**Du hast schon Notizen auf den Seiten deiner Bücher?** Den Text einer Seite kann ein Block nicht lesen. Mit
dem Prompt [Notizen übernehmen](PROMPTS.md#2-notizen-übernehmen) kopiert ihn die Notion-KI einmalig in
die Spalte. Die Seiten selbst bleiben, wie sie sind.

## Echte Cover

Lade das Coverbild in die Spalte „Cover“ hoch. Bilder, die in Notion liegen, zeigt der Block ohne
weitere Freigabe. Bei Links zu fremden Seiten erscheint stattdessen das gestaltete Cover, weil Notion
fremde Adressen im Block sperrt.

Bei vielen Büchern hilft der Prompt [Cover ergänzen](PROMPTS.md#4-cover-ergänzen). Buchcover sind
meist urheberrechtlich geschützt. Prüfe das, bevor du eine Seite mit Covern veröffentlichst.

## Anpassen

In [`blocks/buecherregal/src/config.ts`](blocks/buecherregal/src/config.ts) stehen die Überschrift,
die Status für den obersten Boden und für „Ausgelesen“, deine Lieblingsbewertungen, die Zahl der
sichtbaren Böden, die Gliederung für neue Notizen und der Text auf dem Zettel. Mit `ZETTEL = null` verschwindet er. Die Holzfarben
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
| Status lässt sich nicht zuordnen            | Der Block erwartet den Typ „Auswahl“. Für „Status“ gibt es einen [Prompt](PROMPTS.md#3-an-meine-datenbank-anpassen). |
| Andere sehen den Block, aber keine Bücher   | Auch die Datenbank für diese Personen freigeben. Der Block zeigt nur, was sie selbst sehen dürfen. |
| Im Buch steht „Noch ohne Stift“            | Eine Textspalte anlegen und unter **Data access** bei „Notizen“ zuordnen.                          |
| Alte Notizen fehlen im Buch                 | Sie stehen noch auf den Notion-Seiten, siehe [Notizen im Buch](#notizen-im-buch).                  |
| Notizen lassen sich nicht speichern         | Die Person braucht Bearbeitungsrechte in der Datenbank. Der Text bleibt im Buch, bis es klappt oder du die Seite neu lädst. |
| Buch lässt sich nicht hinzufügen            | Die Person braucht Bearbeitungsrechte in der Datenbank.                                            |
| Nicht alle Bücher erscheinen                | Notion liefert höchstens 999 Zeilen pro Abfrage. Der Block weist dann darauf hin.                  |

## Datenschutz

Der Block liest die verbundene Bücher-Datenbank. Er legt darin neue Bücher an und ändert Notizen, Status,
Bewertung, Lesezeichen und Abschlussdatum, wenn du sie im Buch änderst. Alles bleibt in deinem
Notion-Workspace. Auch die Schriften liegen im Block selbst. Wer die Datenbank sehen darf, kann auch die
Notizen lesen.

Freigegeben ist eine einzige fremde Adresse: der Link auf dem Zettel. Er öffnet sich erst, wenn du ihn
anklickst und Notions Rückfrage bestätigst. Welche Rechte der Block anfordert, steht unter `grants` in
[`src/index.ts`](src/index.ts).

## Lizenz

[MIT](LICENSE). Die Schriften kommen über [Fontsource](https://fontsource.org) und stehen unter der
SIL Open Font License 1.1. Dieses Projekt steht in keiner Verbindung zu Notion Labs, Inc.
