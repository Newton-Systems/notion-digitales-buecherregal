import {
  NotionDataSource,
  type AvailableDataSource,
  type DataSourceState,
} from "@notionhq/custom-blocks/data-sources"
import { openExternalUrl, openPage } from "@notionhq/custom-blocks/navigation"
import {
  createPage,
  type NotionPagePropertyWrite,
  type NotionPagePropertyWrites,
} from "@notionhq/custom-blocks/pages"
import { useQuerySubscription } from "@notionhq/custom-blocks/react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { buchAusNotion, type Buch } from "./buecher"
import { ladeSchriften } from "./gestaltung"
import type { Aenderung, Auswahl } from "./Karte"
import type { Gespeichert, NeuesBuch } from "./NeuesBuch"
import { useAbgleich, useLiegengebliebene } from "./notizen"
import { Regal } from "./Regal"

const quelle = NotionDataSource.fromKey("books")
const abfrage = quelle.createQuery()

/** Notion begrenzt die Länge eines einzelnen Textstücks, deshalb lange Texte aufteilen. */
function inStuecken(text: string) {
  return (text.match(/[^]{1,1900}(?![\uDC00-\uDFFF])/g) ?? []).map((plainText) => ({ plainText }))
}

/** Prüft, ob eine Datenbank verbunden ist, und sagt sonst, was zu tun ist. */
export function App() {
  const [verbindung, setVerbindung] = useState<DataSourceState | null>(null)
  const [schriftenDa, setSchriftenDa] = useState(false)
  useEffect(() => quelle.subscribe(setVerbindung), [])
  useEffect(() => void ladeSchriften().then(() => setSchriftenDa(true)), [])

  if (
    !schriftenDa ||
    !verbindung ||
    (verbindung.status === "success" && verbindung.type === "loading")
  ) {
    return <p role="status">Lädt …</p>
  }
  if (verbindung.status === "error") {
    return <p role="alert">Die Datenbank lässt sich nicht prüfen: {verbindung.error.message}</p>
  }
  if (verbindung.type === "not_bound") {
    return <p>Verbinde in den Block-Einstellungen unter „Data access“ deine Bücher-Datenbank.</p>
  }
  if (verbindung.type !== "available") {
    return <p>Du hast keinen Zugriff auf die verbundene Datenbank.</p>
  }
  if (!verbindung.getPropertyByKey("title")) {
    return <p>Ordne in den Block-Einstellungen die Spalte „Titel“ zu.</p>
  }
  return <VerbundenesRegal datenbank={verbindung} />
}

function VerbundenesRegal({ datenbank }: { datenbank: AvailableDataSource }) {
  const ergebnis = useQuerySubscription(abfrage, { limit: 999 })
  const [fehler, setFehler] = useState<string | null>(null)

  const buecher = useMemo(
    () => ergebnis.items.map(({ page, data }) => buchAusNotion(page.target.pageId, data)),
    [ergebnis.items],
  )

  useAbgleich(buecher)
  const liegengeblieben = useLiegengebliebene()

  const inNotion = useCallback(async (buch: Buch) => {
    setFehler(null)
    const antwort = await openPage(quelle.page(buch.id), { mode: "side_peek" })
    if (antwort.status === "error") {
      setFehler(`„${buch.titel}“ lässt sich nicht öffnen: ${antwort.error.message}`)
    }
  }, [])

  const auswahl = useMemo<Auswahl>(() => {
    const optionen = (key: string) => {
      const spalte = datenbank.getPropertyByKey(key)
      return spalte?.type === "select" || spalte?.type === "status"
        ? (spalte.options ?? []).map((option) => option.name)
        : []
    }
    const da = (key: string) => datenbank.getPropertyByKey(key) !== null
    return {
      status: optionen("status"),
      art: optionen("genre"),
      bewertung: optionen("rating"),
      mitAutor: da("author"),
      mitBeendet: da("finished"),
      mitSeiten: da("pages"),
      mitAktuellerSeite: da("currentPage"),
      mitNotizen: da("notes"),
    }
  }, [datenbank])

  /** Übersetzt Werte eines Buchs in Notion-Spalten. Nicht zugeordnete Spalten fallen weg. */
  function spalten(werte: Partial<NeuesBuch & Aenderung & { notizen: string }>): NotionPagePropertyWrites {
    const properties: NotionPagePropertyWrites = {}
    const setze = (key: string, wert: NotionPagePropertyWrite) => {
      if (datenbank.getPropertyByKey(key)) properties[key] = wert
    }
    const wahl = (key: string, name: string) => {
      const option = name ? { name } : null
      setze(
        key,
        datenbank.getPropertyByKey(key)?.type === "status"
          ? { type: "status", status: option }
          : { type: "select", select: option },
      )
    }
    if (werte.titel !== undefined) setze("title", { type: "title", title: [{ plainText: werte.titel }] })
    if (werte.autor !== undefined) {
      setze("author", { type: "rich_text", richText: werte.autor ? [{ plainText: werte.autor }] : [] })
    }
    if (werte.status !== undefined) wahl("status", werte.status)
    if (werte.art !== undefined) wahl("genre", werte.art)
    if (werte.bewertung !== undefined) wahl("rating", werte.bewertung)
    if (werte.beendet !== undefined) {
      setze("finished", { type: "date", date: werte.beendet ? { start: werte.beendet } : null })
    }
    if (werte.seiten !== undefined) setze("pages", { type: "number", number: werte.seiten })
    if (werte.aktuelleSeite !== undefined) {
      setze("currentPage", { type: "number", number: werte.aktuelleSeite })
    }
    if (werte.notizen !== undefined) {
      setze("notes", { type: "rich_text", richText: inStuecken(werte.notizen) })
    }
    return properties
  }

  async function hinzufuegen(neu: NeuesBuch): Promise<Gespeichert> {
    // Leere Angaben gar nicht erst mitschicken, dann greifen Vorgaben der Datenbank.
    const werte = Object.fromEntries(
      Object.entries(neu).filter(([, wert]) => wert !== "" && wert !== null),
    ) as Partial<NeuesBuch>
    const antwort = await createPage({ parent: quelle, properties: spalten(werte) })
    return antwort.status === "error"
      ? {
          fehler: `Nicht bestätigt: ${antwort.error.message} Prüfe die Datenbank, bevor du es erneut versuchst.`,
        }
      : { id: antwort.page.target.pageId }
  }

  async function aendern(buch: Buch, aenderung: Aenderung): Promise<string | null> {
    const antwort = await quelle.page(buch.id).updateByKey({ properties: spalten(aenderung) })
    return antwort.status === "error" ? `Nicht gespeichert: ${antwort.error.message}` : null
  }

  async function schreiben(buch: Buch, notizen: string): Promise<string | null> {
    const antwort = await quelle.page(buch.id).updateByKey({ properties: spalten({ notizen }) })
    return antwort.status === "error" ? antwort.error.message : null
  }

  async function linkOeffnen(url: string): Promise<string | null> {
    const antwort = await openExternalUrl(url)
    if (antwort.status !== "error" || antwort.error.code === "user_decline") return null
    return antwort.error.code === "grant_required"
      ? `Notion hat die Adresse noch nicht freigegeben: ${url}`
      : antwort.error.message
  }

  if (ergebnis.status === "loading" && buecher.length === 0) return <p role="status">Lädt …</p>
  if (ergebnis.status === "error" && buecher.length === 0) {
    return <p role="alert">Bücher konnten nicht geladen werden: {ergebnis.error.message}</p>
  }
  return (
    <>
      {ergebnis.status === "error" && (
        <p role="alert">Der Stand ist vielleicht veraltet: {ergebnis.error.message}</p>
      )}
      {fehler && <p role="alert">{fehler}</p>}
      {liegengeblieben &&
        liegengeblieben.split("\n").map((titel) => (
          <p role="alert" key={titel}>
            Deine Notizen zu „{titel}“ sind noch nicht gespeichert. Schlag das Buch wieder auf, dein Text ist noch da.
          </p>
        ))}
      <Regal
        buecher={buecher}
        unvollstaendig={ergebnis.hasMore}
        auswahl={auswahl}
        hinzufuegen={hinzufuegen}
        aendern={aendern}
        schreiben={schreiben}
        linkOeffnen={linkOeffnen}
        inNotion={inNotion}
      />
    </>
  )
}
