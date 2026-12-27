import { useEffect, useRef, useState, type ReactNode } from "react"
import { istAktuell, istFertig, type Buch } from "./buecher"
import { STATUS_AKTUELL, STATUS_FERTIG } from "./config"

/** Welche Spalten zugeordnet sind und welche Werte sie kennen. */
export type Auswahl = {
  status: string[]
  art: string[]
  bewertung: string[]
  mitAutor: boolean
  mitBeendet: boolean
  mitSeiten: boolean
  mitAktuellerSeite: boolean
  mitNotizen: boolean
}

export type Aenderung = Partial<Pick<Buch, "status" | "bewertung" | "beendet" | "aktuelleSeite">>

export function heute(): string {
  const d = new Date()
  const zwei = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`
}

const klein = (text: string) => text.toLocaleLowerCase("de")
/** Der erste Name aus `namen`, den es in der Datenbank gibt. */
export const ersterVorhandener = (namen: string[], optionen: string[]) =>
  namen.map((name) => optionen.find((option) => klein(option) === klein(name))).find(Boolean)

type Offen = { nr: number; aenderung: Aenderung; bestaetigt: boolean }

const enthaelt = (buch: Buch, aenderung: Aenderung) =>
  (Object.keys(aenderung) as (keyof Aenderung)[]).every((feld) => buch[feld] === aenderung[feld])

/**
 * Speichert Änderungen und zeigt den neuen Wert, bis Notion ihn selbst liefert. Der Stand liegt
 * außerhalb der Karte, damit er beim Umblättern erhalten bleibt.
 */
export function useKartenstand(buch: Buch, speichere: (aenderung: Aenderung) => Promise<string | null>) {
  const [offen, setOffen] = useState<Offen[]>([])
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null)
  const zaehler = useRef(0)
  const entferne = (nr: number) => setOffen((alle) => alle.filter((o) => o.nr !== nr))

  async function aendern(aenderung: Aenderung) {
    const nr = ++zaehler.current
    setOffen((alle) => [...alle, { nr, aenderung, bestaetigt: false }])
    setMeldung(null)
    const fehler = await speichere(aenderung)
    if (fehler) {
      entferne(nr)
      setMeldung({ text: fehler, fehler: true })
      return
    }
    setOffen((alle) => alle.map((o) => (o.nr === nr ? { ...o, bestaetigt: true } : o)))
    setMeldung((vorher) => (vorher?.fehler ? vorher : { text: "Gespeichert", fehler: false }))
    // Falls Notion etwas anderes liefert als gespeichert, gilt nach kurzer Zeit wieder Notion.
    setTimeout(() => entferne(nr), 4000)
  }
  useEffect(() => {
    setOffen((alle) => {
      const rest = alle.filter((o) => !(o.bestaetigt && enthaelt(buch, o.aenderung)))
      return rest.length === alle.length ? alle : rest
    })
  }, [buch, offen])
  useEffect(() => {
    if (!meldung || meldung.fehler) return
    const uhr = setTimeout(() => setMeldung(null), 2200)
    return () => clearTimeout(uhr)
  }, [meldung])

  const jetzt = offen.reduce<Buch>((stand, o) => ({ ...stand, ...o.aenderung }), buch)
  return { jetzt, aendern, meldung, speichert: offen.some((o) => !o.bestaetigt) }
}

/** Die Bibliothekskarte vorn im Buch: Lesestand, Status und Bewertung zum Ändern. */
export function Karte(props: { buch: Buch; auswahl: Auswahl; stand: ReturnType<typeof useKartenstand> }) {
  const { buch, auswahl } = props
  const { jetzt, meldung, speichert } = props.stand

  function aendern(aenderung: Aenderung) {
    const abgeschlossen = aenderung.status && istFertig(aenderung.status)
    const beendet = abgeschlossen && auswahl.mitBeendet && !jetzt.beendet
    void props.stand.aendern({ ...aenderung, ...(beendet && { beendet: heute() }) })
  }

  const fertig = ersterVorhandener(STATUS_FERTIG, auswahl.status)
  const aktuell = ersterVorhandener(STATUS_AKTUELL, auswahl.status)
  const anteil =
    jetzt.seiten && jetzt.aktuelleSeite !== null
      ? Math.max(0, Math.min(1, jetzt.aktuelleSeite / jetzt.seiten))
      : null

  return (
    <div className="karte" aria-busy={speichert}>
      <header>
        <strong>{buch.titel}</strong>
        {(buch.autor || buch.art) && <span>{[buch.autor, buch.art].filter(Boolean).join(" · ")}</span>}
      </header>
      <div className="kartenzeilen">
        {auswahl.status.length > 0 && (
          <Zeile name="Status">
            <Wahl
              name="Status"
              wert={jetzt.status}
              optionen={auswahl.status}
              waehle={(status) => aendern({ status })}
            />
          </Zeile>
        )}
        {auswahl.bewertung.length > 0 && (
          <Zeile name="Bewertung">
            <Wahl
              name="Bewertung"
              wert={jetzt.bewertung}
              optionen={auswahl.bewertung}
              waehle={(bewertung) => aendern({ bewertung })}
            />
          </Zeile>
        )}
        {auswahl.mitAktuellerSeite && (
          <Zeile name="Lesezeichen">
            <Seitenfeld
              wert={jetzt.aktuelleSeite}
              hoechstens={buch.seiten}
              setze={(aktuelleSeite) => aendern({ aktuelleSeite })}
            />
            {buch.seiten !== null && <span className="von">von {buch.seiten}</span>}
          </Zeile>
        )}
        {auswahl.mitBeendet && (
          <Zeile name="Beendet am">
            <Datumsfeld wert={jetzt.beendet.slice(0, 10)} setze={(beendet) => aendern({ beendet })} />
          </Zeile>
        )}
      </div>
      {anteil !== null && (
        <div className="fortschritt" role="img" aria-label={`${Math.round(anteil * 100)} Prozent gelesen`}>
          <i style={{ transform: `scaleX(${anteil})` }} />
        </div>
      )}
      <footer>
        {fertig && istAktuell(jetzt.status) ? (
          <button
            type="button"
            className="stempel"
            onClick={() =>
              aendern({
                status: fertig,
                ...(auswahl.mitAktuellerSeite && buch.seiten !== null && { aktuelleSeite: buch.seiten }),
              })
            }
          >
            Ausgelesen
          </button>
        ) : aktuell && !istAktuell(jetzt.status) && !jetzt.beendet && !istFertig(jetzt.status) ? (
          <button type="button" className="stempel" onClick={() => aendern({ status: aktuell })}>
            Jetzt lesen
          </button>
        ) : jetzt.beendet && istFertig(jetzt.status) ? (
          <span className="abdruck" key={jetzt.beendet}>
            Ausgelesen
          </span>
        ) : null}
        <span className={meldung?.fehler ? "kartenfehler" : "kartenmeldung"} role={meldung?.fehler ? "alert" : "status"}>
          {speichert ? "Speichert …" : meldung?.text}
        </span>
      </footer>
    </div>
  )
}

function Zeile({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="kartenzeile">
      <span aria-hidden>{name}</span>
      <div>{children}</div>
    </div>
  )
}

function Wahl(props: { name: string; wert: string; optionen: string[]; waehle: (wert: string) => void }) {
  return (
    <select aria-label={props.name} value={props.wert} onChange={(e) => props.waehle(e.target.value)}>
      <option value="">–</option>
      {props.optionen.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  )
}

/** Speichert erst beim Verlassen oder mit Enter, nicht bei jeder Ziffer. */
function Seitenfeld(props: { wert: number | null; hoechstens: number | null; setze: (wert: number | null) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [eingabe, setEingabe] = useState<string | null>(null)
  const gespeichert = props.wert === null ? "" : String(props.wert)
  function uebernehmen() {
    if (eingabe === null) return
    setEingabe(null)
    // Eine ungültige Zahl wie „12e“ meldet der Browser als leer: dann nichts löschen.
    if (eingabe === gespeichert || ref.current?.validity.badInput) return
    const zahl = Math.max(0, Math.round(Number(eingabe)))
    props.setze(eingabe === "" ? null : props.hoechstens ? Math.min(props.hoechstens, zahl) : zahl)
  }
  return (
    <input
      ref={ref}
      type="number"
      inputMode="numeric"
      min={0}
      max={props.hoechstens ?? undefined}
      aria-label="Gelesen bis Seite"
      placeholder="–"
      value={eingabe ?? gespeichert}
      onChange={(e) => setEingabe(e.target.value)}
      onBlur={uebernehmen}
      onKeyDown={(e) => e.key === "Enter" && uebernehmen()}
    />
  )
}

function Datumsfeld({ wert, setze }: { wert: string; setze: (wert: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [eingabe, setEingabe] = useState<string | null>(null)
  function uebernehmen() {
    // Ein halb getipptes Datum ist leer, aber ungültig: dann nichts löschen.
    if (eingabe !== null && eingabe !== wert && !ref.current?.validity.badInput) setze(eingabe)
    setEingabe(null)
  }
  return (
    <input
      ref={ref}
      type="date"
      aria-label="Beendet am"
      value={eingabe ?? wert}
      onChange={(e) => setEingabe(e.target.value)}
      onBlur={uebernehmen}
      onKeyDown={(e) => e.key === "Enter" && uebernehmen()}
    />
  )
}
