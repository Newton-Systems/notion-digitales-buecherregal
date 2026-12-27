/** Zerlegt Notizen, auch aus Notion kopiertes Markdown, in Absätze, Listen, Zitate und so weiter. */

export type Knoten =
  | { art: "ueberschrift"; ebene: 1 | 2 | 3; text: string; kinder: Knoten[] }
  | { art: "absatz" | "zitat" | "punkt"; text: string; kinder: Knoten[] }
  | { art: "nummer"; nr: number; text: string; kinder: Knoten[] }
  | { art: "aufgabe"; erledigt: boolean; text: string; kinder: Knoten[] }
  | { art: "kasten"; zeichen: string; kinder: Knoten[] }
  | { art: "gruppe"; kinder: Knoten[] }
  | { art: "code" | "formel"; text: string }
  | { art: "tabelle"; zeilen: string[][] }
  | { art: "verweis"; text: string }
  | { art: "linie" }

type Zeile = { tiefe: number; text: string }

const tiefeVon = (zeile: string) => zeile.match(/^\t*/)![0].length

/** Unterpunkte dürfen auch mit Leerzeichen eingerückt sein, üblich sind zwei bis vier je Ebene. */
function mitTabs(text: string): string {
  const EINGERUECKT = /^( {2,})(?=(?:[-*]|\d+\.) )/gm
  const einheit = Math.min(4, ...[...text.matchAll(EINGERUECKT)].map((treffer) => treffer[1].length))
  return text.replace(EINGERUECKT, (leer) => "\t".repeat(Math.round(leer.length / einheit)))
}

/** Nur Elemente aus Notions Export verschwinden. Andere spitze Klammern hat jemand so geschrieben. */
const ELEMENTE =
  "span|mention-[a-z-]+|br|u|callout|columns?|synced_block(?:_reference)?|details|summary|table|colgroup|col|tr|td|empty-block|database|data-source|page|image|video|audio|file|pdf|embed|bookmark|unknown|meeting-notes|notes|transcript|table_of_contents"
const NUR_ELEMENT = new RegExp(`^</?(?:${ELEMENTE})(?:\\s[^>]*)?/?>$`)
const attribut = (tag: string, name: string) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? ""

/** Farben und Ähnliches am Zeilenende, etwa `{color="gray"}`. */
const ohneAngaben = (text: string) => text.replace(/\s*\{[a-z_]+="[^"]*"(\s+[a-z_]+="[^"]*")*\}\s*$/, "")

/** Notion-Elemente, die im Buch nur als Hinweis stehen. */
const VERWEISE: Record<string, string> = {
  database: "Datenbank",
  data: "Datenbank",
  page: "Seite",
  image: "Bild",
  video: "Video",
  audio: "Audio",
  file: "Datei",
  pdf: "PDF",
  embed: "Einbettung",
  bookmark: "Lesezeichen",
  unknown: "Inhalt",
}

export function liesInhalt(markdown: string): Knoten[] {
  const zeilen: Zeile[] = mitTabs(markdown.replace(/\r/g, ""))
    .split("\n")
    .map((zeile) => ({ tiefe: tiefeVon(zeile), text: zeile.replace(/^\t+/, "").trimEnd() }))
  let i = 0

  function ebene(tiefe: number): Knoten[] {
    const knoten: Knoten[] = []
    while (i < zeilen.length) {
      const zeile = zeilen[i]
      if (zeile.text === "") {
        i++
        continue
      }
      if (zeile.tiefe < tiefe) break
      const neu = lies(zeile)
      if (neu) knoten.push(neu)
    }
    return knoten
  }

  function lies(zeile: Zeile): Knoten | null {
    const { text, tiefe } = zeile
    i++
    const kinder = () => ebene(tiefe + 1)

    if (text.startsWith("```")) {
      const code: string[] = []
      while (i < zeilen.length && !zeilen[i].text.startsWith("```")) {
        const { tiefe: t, text: inhalt } = zeilen[i++]
        code.push("  ".repeat(Math.max(0, t - tiefe)) + inhalt)
      }
      i++
      return { art: "code", text: code.join("\n") }
    }
    if (text === "$$") {
      const formel: string[] = []
      while (i < zeilen.length && zeilen[i].text !== "$$") formel.push(zeilen[i++].text)
      i++
      return { art: "formel", text: formel.join("\n") }
    }
    if (/^<table\b/.test(text)) return tabelle()
    if (/^<\/|^<empty-block/.test(text) && NUR_ELEMENT.test(text)) return null

    const tag = text.match(/^<([a-z]+)[a-z_-]*\b[^>]*>/)
    if (tag && /^<(callout|columns|column|synced_block|synced_block_reference|details)\b/.test(text)) {
      const zeichen = attribut(tag[0], "icon")
      const inhalt = kinder()
      return text.startsWith("<callout")
        ? { art: "kasten", zeichen: zeichen.length <= 8 ? zeichen : "", kinder: inhalt }
        : { art: "gruppe", kinder: inhalt }
    }
    const zusammenfassung = text.match(/^<summary>(.*?)(<\/summary>)?$/)
    if (zusammenfassung) return { art: "ueberschrift", ebene: 3, text: zusammenfassung[1], kinder: [] }
    if (tag && VERWEISE[tag[1]] && !text.startsWith("<mention")) {
      const name = text.slice(tag[0].length).replace(/<\/.*$/, "").trim()
      return { art: "verweis", text: name ? `${VERWEISE[tag[1]]}: ${name}` : VERWEISE[tag[1]] }
    }

    if (text.startsWith("<meeting-notes")) {
      kinder()
      return { art: "verweis", text: "Besprechungsnotizen" }
    }
    // Unbekannte Elemente nie als Code zeigen, sondern nur, was darin steht.
    if (NUR_ELEMENT.test(text) && !text.startsWith("<mention")) {
      const inhalt = kinder()
      return inhalt.length > 0 ? { art: "gruppe", kinder: inhalt } : null
    }

    const bild = text.match(/^!\[(.*?)\]\(.*\)/)
    if (bild) return { art: "verweis", text: bild[1] ? `Bild: ${bild[1]}` : "Bild" }
    if (/^-{3,}$/.test(text)) return { art: "linie" }

    const ueberschrift = text.match(/^(#{1,6})\s+(.*)$/)
    if (ueberschrift) {
      const stufe = Math.min(3, ueberschrift[1].length) as 1 | 2 | 3
      const titel = ohneAngaben(ueberschrift[2])
      const inhalt = kinder()
      return titel ? { art: "ueberschrift", ebene: stufe, text: titel, kinder: inhalt } : null
    }
    const aufgabe = text.match(/^- \[( |x)\]\s?(.*)$/i)
    if (aufgabe) {
      return {
        art: "aufgabe",
        erledigt: aufgabe[1] !== " ",
        text: ohneAngaben(aufgabe[2]),
        kinder: kinder(),
      }
    }
    const liste = text.match(/^(-|\*|\d+\.)(?:\s+(.*))?$/)
    if (liste) {
      const inhalt = ohneAngaben(liste[2] ?? "")
      const unter = kinder()
      if (!inhalt && unter.length === 0) return null
      return /\d/.test(liste[1])
        ? { art: "nummer", nr: parseInt(liste[1]), text: inhalt, kinder: unter }
        : { art: "punkt", text: inhalt, kinder: unter }
    }
    const zitat = text.match(/^>\s?(.*)$/)
    if (zitat) return { art: "zitat", text: ohneAngaben(zitat[1]), kinder: kinder() }
    return { art: "absatz", text: ohneAngaben(text), kinder: kinder() }
  }

  function tabelle(): Knoten {
    const reihen: string[][] = []
    while (i < zeilen.length && !zeilen[i].text.startsWith("</table>")) {
      const { text } = zeilen[i++]
      if (text.startsWith("<tr")) reihen.push([])
      for (const zelle of text.matchAll(/<td[^>]*>(.*?)<\/td>/g)) reihen.at(-1)?.push(zelle[1])
    }
    i++
    return { art: "tabelle", zeilen: reihen.filter((reihe) => reihe.length > 0) }
  }

  return ebene(0)
}

export type Stueck = { text: string; stil?: "fett" | "kursiv" | "durch" | "code" | "verweis"; teile?: Stueck[] }

const MUSTER = new RegExp(
  /\\([\\*~`$[\]<>{}|^_#-])|`([^`]+)`|\*\*(.+?)\*\*(?!\*)|\*([^*\s](?:[^*]*[^*\s])?)\*|~~(.+?)~~|\$`([^`]+)`\$|\[([^\]]+)\]\((?:[^()]|\([^)]*\))*\)|<mention-[a-z-]+[^>]*?(?:\/>|>(.*?)<\/mention-[a-z-]+>)|<br\s*\/?>/.source + `|</?(?:${ELEMENTE})(?:\\s[^>]*)?/?>`,
)

/** Zerlegt eine Zeile in fette, kursive und andere Stücke. */
export function liesZeile(text: string): Stueck[] {
  const stuecke: Stueck[] = []
  const einfach = (t: string) => {
    if (!t) return
    const letztes = stuecke.at(-1)
    if (letztes && !letztes.stil) letztes.text += t
    else stuecke.push({ text: t })
  }
  let rest = text
  for (let treffer = rest.match(MUSTER); treffer; treffer = rest.match(MUSTER)) {
    einfach(rest.slice(0, treffer.index))
    rest = rest.slice(treffer.index! + treffer[0].length)
    const [ganz, zeichen, code, fett, kursiv, durch, formel, link, erwaehnt] = treffer
    if (zeichen) einfach(zeichen)
    else if (code ?? formel) stuecke.push({ text: code ?? formel, stil: "code" })
    else if (fett) stuecke.push({ text: "", stil: "fett", teile: liesZeile(fett) })
    else if (kursiv) stuecke.push({ text: "", stil: "kursiv", teile: liesZeile(kursiv) })
    else if (durch) stuecke.push({ text: "", stil: "durch", teile: liesZeile(durch) })
    else if (link) stuecke.push({ text: "", stil: "verweis", teile: liesZeile(link) })
    else if (erwaehnt) stuecke.push({ text: erwaehnt, stil: "verweis" })
    else if (ganz.startsWith("<mention-date")) einfach(attribut(ganz, "start"))
    else if (ganz.startsWith("<br")) einfach("\n")
  }
  einfach(rest)
  return stuecke
}

export const alsText = (text: string): string =>
  liesZeile(text)
    .map((stueck) => stueck.text + (stueck.teile ?? []).map((teil) => teil.text).join(""))
    .join("")

/** Damit Silben richtig getrennt werden: Notizen mischen oft Deutsch und Englisch. */
export function sprache(text: string): "de" | "en" {
  const zaehle = (muster: RegExp) => text.match(muster)?.length ?? 0
  const en = zaehle(/\b(the|and|of|to|is|are|that|with|for|you|your|this|have|it|as|not)\b/gi)
  const de = zaehle(/\b(der|die|das|und|ist|nicht|mit|ein|eine|zu|den|von|man|auf|sich|es|im)\b|[äöüß]/gi)
  return en > de ? "en" : "de"
}
