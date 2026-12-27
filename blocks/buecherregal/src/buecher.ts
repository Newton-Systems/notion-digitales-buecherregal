import type { NotionPageData } from "@notionhq/custom-blocks/pages"
import {
  BODEN_AKTUELL,
  BODEN_OHNE_ANGABE,
  LIEBLINGE,
  STATUS_AKTUELL,
  STATUS_FERTIG,
} from "./config"

export type Buch = {
  id: string
  titel: string
  autor: string
  status: string
  /** ISO-Datum oder leer. */
  beendet: string
  art: string
  bewertung: string
  seiten: number | null
  /** Gelesen bis Seite. */
  aktuelleSeite: number | null
  /** Letzte Änderung an der Notion-Seite, ISO oder leer. */
  bearbeitet: string
  coverUrl: string | null
  /** Text im Buch, mit einfachen Zeichen wie „# “ und „- “ gegliedert. `null`: für diese Person gesperrt. */
  notizen: string | null
}

export type Gruppe = { name: string; buecher: Buch[] }

const klein = (text: string) => text.trim().toLocaleLowerCase("de")
const aktuell = new Set(STATUS_AKTUELL.map(klein))
const fertig = new Set(STATUS_FERTIG.map(klein))
const lieblinge = new Set(LIEBLINGE.map(klein))

export const wirdGelesen = (buch: Buch) => aktuell.has(klein(buch.status))
export const istAktuell = (status: string) => aktuell.has(klein(status))
export const istFertig = (status: string) => fertig.has(klein(status))
export const istLiebling = (buch: Buch) => lieblinge.has(klein(buch.bewertung))

/** Liest eine Zeile der Datenbank. Fehlende oder gesperrte Spalten ergeben leere Werte. */
export function buchAusNotion(id: string, data: NotionPageData): Buch {
  function text(key: string): string {
    const wert = data.getPropertyByKey(key)
    if (!wert || ("restricted" in wert && wert.restricted)) return ""
    switch (wert.type) {
      case "title":
        return (wert.title ?? []).map((teil) => teil.plainText).join("").trim()
      case "rich_text":
        return (wert.richText ?? []).map((teil) => teil.plainText).join("").trim()
      case "select":
        return wert.select?.name ?? ""
      case "status":
        return wert.status?.name ?? ""
      case "date":
        return wert.date?.start ?? ""
      default:
        return ""
    }
  }

  function zahl(key: string): number | null {
    const wert = data.getPropertyByKey(key)
    return wert?.type === "number" && !wert.restricted ? wert.number : null
  }

  const notizen = data.getPropertyByKey("notes")
  const cover = data.getPropertyByKey("cover")
  const datei = cover?.type === "files" && !cover.restricted ? cover.files?.[0] : undefined

  return {
    id,
    titel: text("title") || "Ohne Titel",
    autor: text("author"),
    status: text("status"),
    beendet: text("finished"),
    art: text("genre"),
    bewertung: text("rating"),
    seiten: zahl("pages"),
    aktuelleSeite: zahl("currentPage"),
    bearbeitet: data.lastEditedTime ?? "",
    coverUrl:
      datei?.type === "file"
        ? datei.file.url
        : datei?.type === "external"
          ? datei.external.url
          : null,
    notizen: notizen && "restricted" in notizen && notizen.restricted ? null : text("notes"),
  }
}

/**
 * Verteilt Bücher auf Böden: zuerst was gerade gelesen wird, dann ein Boden je
 * Abschlussjahr (neueste zuerst), dann der Rest nach Status, in der Reihenfolge
 * der Optionen in Notion.
 */
export function gruppiere(buecher: Buch[], statusOptionen: string[]): Gruppe[] {
  const oben: Buch[] = []
  const jahre = new Map<string, Buch[]>()
  const rest = new Map<string, Buch[]>()
  const ablegen = (ziel: Map<string, Buch[]>, name: string, buch: Buch) => {
    const liste = ziel.get(name)
    if (liste) liste.push(buch)
    else ziel.set(name, [buch])
  }

  for (const buch of buecher) {
    if (wirdGelesen(buch)) oben.push(buch)
    else if (buch.beendet) ablegen(jahre, buch.beendet.slice(0, 4), buch)
    else ablegen(rest, buch.status || BODEN_OHNE_ANGABE, buch)
  }

  const nachTitel = (a: Buch, b: Buch) => a.titel.localeCompare(b.titel, "de")
  const nachDatum = (a: Buch, b: Buch) => b.beendet.localeCompare(a.beendet) || nachTitel(a, b)
  const rang = (name: string) => {
    const stelle = statusOptionen.indexOf(name)
    return stelle < 0 ? statusOptionen.length : stelle
  }
  const alsGruppen = (quelle: Map<string, Buch[]>) =>
    [...quelle].map(([name, liste]): Gruppe => ({ name, buecher: liste }))

  return [
    ...(oben.length ? [{ name: BODEN_AKTUELL, buecher: oben.sort(nachTitel) }] : []),
    ...alsGruppen(jahre)
      .sort((a, b) => b.name.localeCompare(a.name))
      .map((g) => ({ ...g, buecher: g.buecher.sort(nachDatum) })),
    ...alsGruppen(rest)
      .sort((a, b) => rang(a.name) - rang(b.name))
      .map((g) => ({ ...g, buecher: g.buecher.sort(nachTitel) })),
  ]
}

export type Filter = { status: string[]; art: string[]; bewertung: string[] }
export const KEIN_FILTER: Filter = { status: [], art: [], bewertung: [] }

/** Innerhalb einer Spalte gilt „oder“, zwischen den Spalten „und“. */
export function suche(buecher: Buch[], eingabe: string, filter: Filter): Buch[] {
  const woerter = klein(eingabe).split(/\s+/).filter(Boolean)
  return buecher.filter((buch) => {
    const text = klein(`${buch.titel} ${buch.autor} ${buch.notizen ?? ""}`)
    return (
      woerter.every((wort) => text.includes(wort)) &&
      (["status", "art", "bewertung"] as const).every(
        (feld) => filter[feld].length === 0 || filter[feld].includes(buch[feld]),
      )
    )
  })
}
