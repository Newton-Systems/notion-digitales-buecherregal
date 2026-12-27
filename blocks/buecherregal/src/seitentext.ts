import { NotionDataSource, type DataSourceState } from "@notionhq/custom-blocks/data-sources"
import { useEffect, useState } from "react"
import type { Seitentext } from "./OffenesBuch"

const quelle = NotionDataSource.fromKey("contents")

/**
 * Holt den Text einer Buchseite aus der Datenbank „Seiteninhalte“. Direkt lesen kann ein Block
 * ihn nicht, dort trägt ihn der Worker ein (siehe src/seiteninhalte.ts).
 */
export function useSeitentext(id: string): Seitentext {
  const [verbindung, setVerbindung] = useState<DataSourceState | null>(null)
  const [text, setText] = useState<Seitentext>({ art: "laedt" })
  useEffect(() => quelle.subscribe(setVerbindung), [])
  const verbunden =
    verbindung?.status === "success" &&
    verbindung.type === "available" &&
    verbindung.getPropertyByKey("pageId") !== null &&
    verbindung.getPropertyByKey("text") !== null

  useEffect(() => {
    if (!verbunden) return
    setText({ art: "laedt" })
    const abfrage = quelle.createQuery({
      filter: { key: "pageId", richText: { equals: id.replaceAll("-", "") } },
    })
    return abfrage.subscribe({
      limit: 1,
      onSnapshot(stand) {
        const zeile = stand.items[0]
        if (zeile) {
          const wert = zeile.data.getPropertyByKey("text")
          setText({
            art: "da",
            markdown:
              wert?.type === "rich_text" ? (wert.richText ?? []).map((teil) => teil.plainText).join("") : "",
          })
        } else if (stand.status === "success") setText({ art: "fehlt" })
        else if (stand.status === "error") setText({ art: "fehler", meldung: stand.error.message })
      },
    })
  }, [id, verbunden])

  if (verbunden) return text
  if (!verbindung || (verbindung.status === "success" && verbindung.type === "loading")) return { art: "laedt" }
  if (verbindung.status === "error") return { art: "fehler", meldung: verbindung.error.message }
  return { art: "nicht_eingerichtet" }
}
