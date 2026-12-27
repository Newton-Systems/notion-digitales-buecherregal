/** Hier anpassen: Texte und Regeln, die von deiner Datenbank abhängen. */

export const TITEL = "Bücherregal"

/** Bücher mit diesem Status stehen auf dem obersten Boden. Groß- und Kleinschreibung ist egal. */
export const STATUS_AKTUELL = [
  "Lese ich",
  "Lese ich gerade",
  "Höre ich",
  "In Arbeit",
  "Reading",
  "Current Read",
  "Current Listen",
]

/**
 * Der erste davon, den es in deiner Datenbank gibt, gehört zum Knopf „Ausgelesen“.
 * Bei jedem dieser Status trägt der Block das heutige Datum als Abschluss ein, wenn noch keins da ist.
 */
export const STATUS_FERTIG = ["Fertig", "Gelesen", "Beendet", "Finished", "Done", "Read"]

/** Beschriftung des obersten Bodens. */
export const BODEN_AKTUELL = "Lese ich"

/** Beschriftung für Bücher ohne Abschlussdatum und ohne Status. */
export const BODEN_OHNE_ANGABE = "Weitere"

/** Bücher mit dieser Bewertung zeigen bevorzugt ihr Cover. */
export const LIEBLINGE = ["⭐⭐⭐⭐⭐", "Lieblingsbuch", "Life changing"]

/** So viele Regalböden sind vor „Alle zeigen“ sichtbar. */
export const BOEDEN_EINGEKLAPPT = 4

/**
 * Ein kleiner Zettel klemmt vorne am Regal. Wer ihn findet, kann ihn auffalten.
 * `null` blendet ihn aus. Für einen anderen Link auch die Adresse unter `grants` in
 * src/index.ts ändern, sonst öffnet Notion ihn nicht.
 */
export const ZETTEL: { gruss: string; text: string; name: string; link?: { text: string; url: string } } | null = {
  gruss: "Oh, du hast ihn gefunden!",
  text: "Ich hoffe, dein neues Bücherregal gefällt dir. Falls noch ein Platz frei ist: In meiner Buchliste stehen weitere Empfehlungen.",
  name: "Luis",
  link: { text: "Zur Buchliste", url: "https://newtonsystems.de/buchliste" },
}

/** Mit diesen Kapiteln beginnt ein leeres Buch auf Wunsch. `null` blendet den Knopf aus. */
export const GLIEDERUNG: string[] | null = ["📖 Worum es geht", "💡 Was hängen bleibt", "📝 Zitate"]
