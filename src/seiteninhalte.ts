import type { CapabilityContext } from "@notionhq/workers"

type Client = CapabilityContext["notion"]

/**
 * Custom Blocks können den Inhalt einer Seite nicht lesen, nur ihre Eigenschaften.
 * Deshalb überträgt der Worker den Inhalt jeder Buchseite als Text in eine eigene Datenbank,
 * und der Block liest ihn dort. Übertragen wird nur, was sich geändert hat.
 */

/** Seiten-ID → zuletzt übertragener Bearbeitungsstand. */
export type Stand = Record<string, string>
export type Zustand = { stand?: Stand }

export type Seite = { id: string; titel: string; bearbeitet: string }
export type Aenderung =
  | { art: "uebertragen"; seite: Seite; inhalt: string }
  | { art: "entfernen"; id: string }

/** So viele Seiten liest ein Durchlauf. Der Rest folgt direkt im nächsten. */
export const SEITEN_JE_LAUF = 20
/** Längere Seiten werden gekürzt, damit der Text in eine Spalte passt. */
export const MAX_ZEICHEN = 90_000
export const GEKUERZT = "*Hier endet die Übertragung. Weiter geht es in Notion.*"

/** Entfernt Adressen von Bildern und Dateien. Sie enthalten Zugangsschlüssel und laufen ab. */
export function bereinige(markdown: string): string {
  const text = markdown
    .replace(/!\[(.*)\]\(.*\)/g, "![$1]()")
    .replace(/<(image|file|pdf|video|audio)\b[^>]*?(\/>|>)/g, "<$1$2")
    // Zur Sicherheit: Was sonst noch einen Zugangsschlüssel trägt, fällt ganz weg.
    .replace(/https?:\/\/[^\s"<>]*X-Amz-[^\s"<>]*/gi, "")
    .trim()
  if (text.length <= MAX_ZEICHEN) return text
  const ende = text.lastIndexOf("\n", MAX_ZEICHEN)
  return `${text.slice(0, ende > 0 ? ende : MAX_ZEICHEN)}\n\n${GEKUERZT}`
}

/** Findet neue, geänderte und gelöschte Seiten. */
export function vergleiche(seiten: Seite[], stand: Stand) {
  const vorhanden = new Set(seiten.map((seite) => seite.id))
  const offen = seiten.filter((seite) => stand[seite.id] !== seite.bearbeitet)
  // Gerade bearbeitete Seiten ("") kommen zuletzt, damit sie die übrigen nicht aufhalten.
  const dringend = offen.filter((seite) => stand[seite.id] !== "")
  return {
    offen: [...dringend, ...offen.filter((seite) => stand[seite.id] === "")],
    mehr: dringend.length > SEITEN_JE_LAUF,
    weg: Object.keys(stand).filter((id) => !vorhanden.has(id)),
  }
}

/** Liest die ID aus einem Link oder nimmt sie, wie sie ist. */
export function idAus(eingabe: string): string {
  const treffer = eingabe.split("?")[0].replaceAll("-", "").match(/[0-9a-f]{32}(?![0-9a-f])/i)
  if (!treffer) throw new Error("BUECHER_DATENBANK muss der Link oder die ID deiner Datenbank sein.")
  return treffer[0].toLowerCase()
}

/** Ein Link zeigt auf die Datenbank, abgefragt wird die Datenquelle darin. */
async function datenquelle(notion: Client, id: string): Promise<string> {
  try {
    const datenbank = await notion.databases.retrieve({ database_id: id })
    if ("data_sources" in datenbank && datenbank.data_sources[0]) return datenbank.data_sources[0].id
  } catch (fehler) {
    // Dann ist es schon die ID der Datenquelle.
    if ((fehler as { code?: string }).code !== "object_not_found") throw fehler
  }
  return id
}

async function leseSeiten(notion: Client, quelle: string): Promise<Seite[]> {
  const seiten: Seite[] = []
  let weiter: string | undefined
  do {
    const antwort = await notion.dataSources.query({
      data_source_id: quelle,
      page_size: 100,
      start_cursor: weiter,
    })
    for (const zeile of antwort.results) {
      if (zeile.object !== "page" || !("properties" in zeile)) continue
      const titel = Object.values(zeile.properties).find((wert) => wert.type === "title")
      seiten.push({
        id: zeile.id.replaceAll("-", ""),
        titel: titel?.type === "title" ? titel.title.map((teil) => teil.plain_text).join("") : "",
        bearbeitet: zeile.last_edited_time,
      })
    }
    weiter = antwort.next_cursor ?? undefined
  } while (weiter)
  return seiten
}

export async function gleicheAb(notion: Client, datenbank: string, stand: Stand, jetzt = Date.now()) {
  const seiten = await leseSeiten(notion, await datenquelle(notion, idAus(datenbank)))
  const { offen, weg, mehr } = vergleiche(seiten, stand)
  const neuerStand = { ...stand }
  const aenderungen: Aenderung[] = weg.map((id) => ({ art: "entfernen", id }))
  for (const id of weg) delete neuerStand[id]

  for (const seite of offen.slice(0, SEITEN_JE_LAUF)) {
    let inhalt: string
    try {
      const antwort = await notion.pages.retrieveMarkdown({ page_id: seite.id })
      inhalt = bereinige(antwort.markdown)
      // Bei sehr langen Seiten liefert Notion selbst nur den Anfang.
      if (antwort.truncated && !inhalt.endsWith(GEKUERZT)) inhalt += `\n\n${GEKUERZT}`
    } catch (fehler) {
      const code = (fehler as { code?: string }).code
      console.log(`Seite ${seite.id} nicht gelesen: ${code ?? fehler}`)
      // Zu viele Anfragen: Bisheriges behalten, den Rest holt der nächste planmäßige Lauf.
      if (code === "rate_limited") return { aenderungen, stand: neuerStand, mehr: false }
      // Sonst später erneut versuchen, ohne die übrigen Seiten aufzuhalten.
      neuerStand[seite.id] = ""
      continue
    }
    aenderungen.push({ art: "uebertragen", seite, inhalt })
    // Notion nennt den Bearbeitungsstand nur auf die Minute genau. Wird die Seite gerade
    // bearbeitet, merken wir uns den Stand noch nicht und lesen sie beim nächsten Mal erneut.
    const frisch = jetzt - Date.parse(seite.bearbeitet) < 120_000
    neuerStand[seite.id] = frisch ? "" : seite.bearbeitet
  }
  return { aenderungen, stand: neuerStand, mehr }
}
