import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { baueRegal, buecherAuf, type Boden } from "./aufstellung"
import { findeBuch, rolleInsBild, ruhig, sichtbarerBereich } from "./bewegung"
import { StueckAnsicht, type BuchAktionen } from "./Buch"
import type { Bereich } from "./Buehne"
import { KEIN_FILTER, gruppiere, suche, type Buch, type Filter } from "./buecher"
import { BOEDEN_EINGEKLAPPT, TITEL, ZETTEL } from "./config"
import { Deko } from "./Deko"
import type { Aenderung, Auswahl } from "./Karte"
import { NeuesBuchBuehne, type Gespeichert, type NeuesBuch } from "./NeuesBuch"
import { OffenesBuch, Pfeil } from "./OffenesBuch"
import { useUmstellen } from "./umstellen"
import { Zettel } from "./Zettel"

type Props = {
  buecher: Buch[]
  /** Es gibt mehr Zeilen, als Notion ausliefert. */
  unvollstaendig?: boolean
  auswahl: Auswahl
  hinzufuegen: (buch: NeuesBuch) => Promise<Gespeichert>
  /** Diese beiden liefern eine Fehlermeldung oder `null`, wenn es geklappt hat. */
  aendern: (buch: Buch, aenderung: Aenderung) => Promise<string | null>
  linkOeffnen: (url: string) => Promise<string | null>
  inNotion: (buch: Buch) => void
  schreiben: (buch: Buch, notizen: string) => Promise<string | null>
}

/** Was gerade vor dem Regal liegt. */
type Vorne = { bereich: Bereich } & (
  | { art: "buch"; buch: Buch }
  | { art: "neu" }
  | { art: "zettel"; element: HTMLElement }
)

const warte = (ms: number) => new Promise((weiter) => setTimeout(weiter, ms))

const FILTERNAMEN: Record<keyof Filter, string> = {
  status: "Status",
  art: "Buchart",
  bewertung: "Bewertung",
}

const anzahl = (n: number) => (n === 1 ? "1 Buch" : `${n} Bücher`)

function useBreite() {
  const ref = useRef<HTMLDivElement>(null)
  const [breite, setBreite] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const beobachter = new ResizeObserver(([eintrag]) =>
      setBreite(Math.floor(eintrag.contentRect.width)),
    )
    beobachter.observe(element)
    return () => beobachter.disconnect()
  }, [])
  return [ref, breite] as const
}

export function Regal(props: Props) {
  const { buecher, auswahl } = props
  const statusOptionen = auswahl.status
  const [eingabe, setEingabe] = useState("")
  const [filter, setFilter] = useState<Filter>(KEIN_FILTER)
  const [filterOffen, setFilterOffen] = useState(false)
  const [vorne, setVorne] = useState<Vorne | null>(null)
  /** Dieses Buch ist gerade in der Hand, sein Platz im Regal bleibt so lange leer. */
  const [entnommen, setEntnommen] = useState<string | null>(null)
  const haupt = useRef<HTMLElement>(null)
  const [alleZeigen, setAlleZeigen] = useState(false)
  const [info, setInfo] = useState<{ buch: Buch; x: number; y: number; unten: boolean } | null>(null)
  const [ref, breite] = useBreite()

  const filterAnzahl = filter.status.length + filter.art.length + filter.bewertung.length
  const gefiltert = eingabe.trim() !== "" || filterAnzahl > 0
  const treffer = useMemo(() => suche(buecher, eingabe, filter), [buecher, eingabe, filter])

  // Auf schmalen Bildschirmen sind die Bücher größer, dafür lassen sich die Böden wischen.
  // Dieselbe Grenze wie in index.css, gemessen am ganzen Block.
  const schmal = matchMedia("(max-width: 520px)").matches
  const s = schmal ? 1.15 : 1
  const boeden = useMemo(
    () => (breite > 0 ? baueRegal(gruppiere(treffer, statusOptionen), breite - 12, s, schmal) : []),
    [treffer, statusOptionen, breite, s, schmal],
  )
  // Steht nach einer Änderung ein anderes Buch unter dem Zeiger, passt die Karte nicht mehr.
  useEffect(() => setInfo(null), [boeden])

  const eingeklappt = !alleZeigen && !gefiltert
  const sichtbar = eingeklappt ? boeden.slice(0, BOEDEN_EINGEKLAPPT) : boeden
  const aufstellung = useMemo(() => ({ boeden, n: sichtbar.length }), [boeden, sichtbar.length])
  useUmstellen(ref, aufstellung, breite)
  const nichtSichtbar = treffer.length - sichtbar.reduce((n, boden) => n + buecherAuf(boden), 0)

  /** Bekommt den Tastaturfokus zurück, wenn kein Buch dafür da ist. */
  const ausloeser = useRef<HTMLElement | null>(null)
  const [fehler, setFehler] = useState<string | null>(null)
  const nimm = useCallback(async (was: { art: "buch"; buch: Buch } | { art: "neu" } | { art: "zettel"; element: HTMLElement }) => {
    if (!haupt.current) return
    ausloeser.current = document.activeElement as HTMLElement | null
    setInfo(null)
    setFehler(null)
    const bereich = await sichtbarerBereich()
    setVorne({ ...was, bereich })
    if (was.art === "buch") setEntnommen(was.buch.id)
  }, [])
  const aktionen = useMemo<BuchAktionen>(
    () => ({
      oeffnen: (buch) => void nimm({ art: "buch", buch }),
      zeigeInfo(buch, element) {
        const r = element.getBoundingClientRect()
        const unten = r.top < 110
        setInfo({ buch, x: r.left + r.width / 2, y: unten ? r.bottom + 6 : r.top - 12, unten })
      },
      versteckeInfo: () => setInfo(null),
    }),
    [nimm],
  )

  const zurueck = useRef<HTMLElement | null>(null)
  const weglegen = useCallback(() => {
    setEntnommen((id) => {
      zurueck.current = (id && findeBuch(id)) || ausloeser.current
      return null
    })
    setVorne(null)
  }, [])
  // Erst wenn das Regal wieder bedienbar ist, kann ein Buch den Fokus bekommen.
  useEffect(() => {
    if (vorne) return
    zurueck.current?.focus({ preventScroll: true })
    zurueck.current = null
  }, [vorne])

  const aktuelle = useRef(buecher)
  useEffect(() => {
    aktuelle.current = buecher
  }, [buecher])
  /** Wartet, bis Notion das neue Buch liefert, und klappt das Regal bei Bedarf auf. */
  const zeigeImRegal = useCallback(async (id: string) => {
    setEingabe("")
    setFilter(KEIN_FILTER)
    setEntnommen(id)
    for (let ms = 0; ms < 6000; ms += 60) {
      const element = findeBuch(id)
      if (element) {
        rolleInsBild(element)
        element.scrollIntoView({ block: "nearest", behavior: "smooth" })
        return true
      }
      if (aktuelle.current.some((buch) => buch.id === id)) setAlleZeigen(true)
      await warte(60)
    }
    return false
  }, [])

  const offen = useRef(vorne)
  useEffect(() => {
    offen.current = vorne
  }, [vorne])
  /** Ist das Buch schon wieder zu, steht ein Fehler über dem Regal statt auf der Karte. */
  async function aendern(buch: Buch, aenderung: Aenderung) {
    const meldung = await props.aendern(buch, aenderung)
    if (meldung && offen.current?.art !== "buch") setFehler(`„${buch.titel}“: ${meldung}`)
    return meldung
  }

  const inHand =
    vorne?.art === "buch" ? (buecher.find((buch) => buch.id === vorne.buch.id) ?? vorne.buch) : null

  return (
    <main ref={haupt}>
      {entnommen && <style>{`[data-buch="${CSS.escape(entnommen)}"] { visibility: hidden }`}</style>}
      <div inert={vorne !== null} onKeyDown={(e) => e.key === "Escape" && setFilterOffen(false)}>
      <header>
        <h1>{TITEL}</h1>
        <span className="zahl" role="status">
          {gefiltert ? `${treffer.length} von ${anzahl(buecher.length)}` : anzahl(buecher.length)}
        </span>
        <div className="werkzeuge">
          <input
            type="search"
            placeholder="Suchen"
            aria-label="Titel oder Autor suchen"
            value={eingabe}
            onChange={(e) => setEingabe(e.target.value)}
          />
          <button
            type="button"
            className="pille"
            aria-expanded={filterOffen}
            onClick={() => setFilterOffen(!filterOffen)}
          >
            Filter{filterAnzahl > 0 && ` (${filterAnzahl})`}
          </button>
          <button
            type="button"
            className="pille"
            aria-haspopup="dialog"
            onClick={() => void nimm({ art: "neu" })}
          >
            + Buch<span className="lang"> hinzufügen</span>
          </button>
        </div>
      </header>

      {filterOffen && <FilterFeld buecher={buecher} filter={filter} setFilter={setFilter} />}
      {fehler && (
        <p className="hinweis" role="alert">
          {fehler}
        </p>
      )}
      {props.unvollstaendig && (
        <p className="hinweis">Notion liefert höchstens 999 Bücher. Weitere fehlen hier.</p>
      )}

      <div className="regal" style={{ "--s": s } as CSSProperties}>
        <div className="innen" ref={ref}>
          {sichtbar.map((boden, nr) => (
            <div className="boden" key={nr}>
              <Bahn boden={boden} auswahl={`${eingabe} ${JSON.stringify(filter)}`} aktionen={aktionen} />
              {boden.frei > 110 && <Deko nr={nr} s={s} />}
              {boden.frei > 260 && <Deko nr={nr + 1} s={s} />}
            </div>
          ))}
          {breite > 0 && sichtbar.length === 0 && (
            <div className="boden leer">
              <p>{gefiltert ? "Kein Buch gefunden." : "Hier ist noch Platz für dein erstes Buch."}</p>
              {!gefiltert && (
                <button type="button" className="stempel" onClick={() => void nimm({ art: "neu" })}>
                  Erstes Buch hinzufügen
                </button>
              )}
            </div>
          )}
        </div>
        {ZETTEL && (
          <button
            type="button"
            className="zettelchen"
            aria-label="Ein kleiner Zettel"
            aria-haspopup="dialog"
            style={{ visibility: vorne?.art === "zettel" ? "hidden" : undefined }}
            onClick={(e) => void nimm({ art: "zettel", element: e.currentTarget })}
          />
        )}
      </div>

      {eingeklappt && nichtSichtbar > 0 && (
        <button type="button" className="pille mehr" onClick={() => setAlleZeigen(true)}>
          Alle {anzahl(buecher.length)} zeigen
        </button>
      )}
      {alleZeigen && !gefiltert && boeden.length > BOEDEN_EINGEKLAPPT && (
        <button type="button" className="pille mehr" onClick={() => setAlleZeigen(false)}>
          Weniger zeigen
        </button>
      )}

      {info && <InfoKarte {...info} />}
      </div>
      {inHand && vorne && (
        <OffenesBuch
          key={inHand.id}
          buch={inHand}
          bereich={vorne.bereich}
          auswahl={auswahl}
          aendern={aendern}
          inNotion={props.inNotion}
          schreiben={props.schreiben}
          fertig={weglegen}
        />
      )}
      {vorne?.art === "neu" && (
        <NeuesBuchBuehne
          bereich={vorne.bereich}
          auswahl={auswahl}
          hinzufuegen={props.hinzufuegen}
          zeigeImRegal={zeigeImRegal}
          fertig={weglegen}
        />
      )}
      {vorne?.art === "zettel" && (
        <Zettel bereich={vorne.bereich} herkunft={vorne.element} oeffnen={props.linkOeffnen} fertig={weglegen} />
      )}
    </main>
  )
}

/** Die Bücher auf einem Boden. Passen sie nicht nebeneinander, wischt oder klickt man sich hindurch. */
function Bahn(props: { boden: Boden; auswahl: string; aktionen: BuchAktionen }) {
  const { boden, auswahl, aktionen } = props
  const ref = useRef<HTMLDivElement>(null)
  const [mehr, setMehr] = useState({ links: false, rechts: false })
  const wischt = boden.frei < 0
  const messen = useCallback(() => {
    const bahn = ref.current
    if (!bahn) return
    const links = bahn.scrollLeft > 4
    const rechts = bahn.scrollLeft + bahn.clientWidth < bahn.scrollWidth - 4
    setMehr((alt) => (alt.links === links && alt.rechts === rechts ? alt : { links, rechts }))
  }, [])
  // Nach dem Suchen und Filtern stehen andere Bücher hier: wieder vorn anfangen.
  const gruppe = boden.abteile[0].name
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollLeft = 0
  }, [gruppe, auswahl])
  useEffect(messen, [messen, boden])
  const weiter = (richtung: 1 | -1) =>
    ref.current?.scrollBy({ left: richtung * ref.current.clientWidth * 0.75, behavior: ruhig() ? "auto" : "smooth" })

  const schild = ({ name, anzahl, fortsetzung }: Boden["abteile"][number]) => (
    <span className="schild" aria-hidden>
      <b>{name}</b>
      <span>{fortsetzung ? "…" : `· ${anzahl}`}</span>
    </span>
  )
  return (
    <>
      <div className={wischt ? "bahn bahn-wischt" : "bahn"} ref={ref} onScroll={wischt ? messen : undefined}>
        {boden.abteile.map((abteil) => (
          <section
            className="abteil"
            key={abteil.name}
            style={{ minWidth: abteil.b }}
            aria-label={`${abteil.name}, ${anzahl(abteil.anzahl)}`}
          >
            {abteil.stuecke.map((stueck) => (
              <StueckAnsicht
                key={stueck.art === "stapel" ? `stapel-${stueck.buecher[0].buch.id}` : stueck.buch.id}
                stueck={stueck}
                aktionen={aktionen}
              />
            ))}
            {!wischt && schild(abteil)}
          </section>
        ))}
      </div>
      {wischt && (
        <>
          {/* Das Schild bleibt stehen, während die Bücher vorbeiziehen. */}
          {schild(boden.abteile[0])}
          {(["links", "rechts"] as const).map((seite) => (
            <button
              type="button"
              key={seite}
              className={`bahnrand bahnrand-${seite}`}
              // Mit der Tastatur geht man von Buch zu Buch, der Boden folgt von selbst.
              tabIndex={-1}
              aria-hidden
              data-an={mehr[seite]}
              onClick={() => weiter(seite === "links" ? -1 : 1)}
            >
              <Pfeil rechts={seite === "rechts"} />
            </button>
          ))}
        </>
      )}
    </>
  )
}

function InfoKarte({ buch, x, y, unten }: { buch: Buch; x: number; y: number; unten: boolean }) {
  const fakten = [
    buch.status,
    buch.beendet && `beendet am ${datum(buch.beendet)}`,
    buch.art,
    buch.seiten && `${buch.seiten} Seiten`,
  ].filter(Boolean)
  const halb = 120
  const links = Math.max(halb + 4, Math.min(document.documentElement.clientWidth - halb - 4, x))
  return (
    <div className={`info ${unten ? "info-unten" : ""}`} style={{ left: links, top: y }} aria-hidden>
      <strong>{buch.titel}</strong>
      {buch.autor && <span>{buch.autor}</span>}
      {buch.bewertung && <span>{buch.bewertung}</span>}
      {fakten.length > 0 && <small>{fakten.join(" · ")}</small>}
    </div>
  )
}

function datum(iso: string): string {
  const [jahr, monat, tag] = iso.slice(0, 10).split("-")
  return `${Number(tag)}.${Number(monat)}.${jahr}`
}

function FilterFeld(props: { buecher: Buch[]; filter: Filter; setFilter: (f: Filter) => void }) {
  const { buecher, filter, setFilter } = props
  const felder = (Object.keys(FILTERNAMEN) as (keyof Filter)[])
    .map((feld) => ({
      feld,
      werte: [...new Set([...buecher.map((buch) => buch[feld]), ...filter[feld]])]
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, "de")),
    }))
    .filter(({ werte }) => werte.length > 0)

  return (
    <div className="feld">
      {felder.length === 0 && <p>Es gibt noch keine Angaben, nach denen du filtern kannst.</p>}
      {felder.map(({ feld, werte }) => (
        <div className="reihe" role="group" aria-label={FILTERNAMEN[feld]} key={feld}>
          <span className="reihenname">{FILTERNAMEN[feld]}</span>
          {werte.map((wert) => {
            const an = filter[feld].includes(wert)
            return (
              <button
                type="button"
                className="chip"
                key={wert}
                aria-pressed={an}
                onClick={() =>
                  setFilter({
                    ...filter,
                    [feld]: an ? filter[feld].filter((w) => w !== wert) : [...filter[feld], wert],
                  })
                }
              >
                {wert}
              </button>
            )
          })}
        </div>
      ))}
      {felder.some(({ feld }) => filter[feld].length > 0) && (
        <button type="button" className="chip" onClick={() => setFilter(KEIN_FILTER)}>
          Filter zurücksetzen
        </button>
      )}
    </div>
  )
}
