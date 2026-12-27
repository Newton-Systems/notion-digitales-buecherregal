import {
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { flushSync } from "react-dom"
import {
  Ablauf,
  SANFT,
  aufschlagen,
  dickeAusRegal,
  findeBuch,
  poseImRegal,
  rolleInsBild,
  ruhig,
  type Buchteile,
  type Pose,
} from "./bewegung"
import { Buchkoerper, buchmasse, useBuehne, uebernimmEingabe, useDialog, useMindesthoehe, type Bereich, type Buehnenmasse } from "./Buehne"
import type { Buch } from "./buecher"
import { Inhalt } from "./Inhalt"
import { alsText, liesInhalt, type Knoten } from "./markdown"
import { GLIEDERUNG } from "./config"
import { useNotizen } from "./notizen"
import { Schreibseite } from "./Schreibseite"
import { Karte, useKartenstand, type Aenderung, type Auswahl } from "./Karte"

type Props = {
  buch: Buch
  bereich: Bereich
  auswahl: Auswahl
  aendern: (buch: Buch, aenderung: Aenderung) => Promise<string | null>
  schreiben: (buch: Buch, notizen: string) => Promise<string | null>
  inNotion: (buch: Buch) => void
  /** Das Buch steht wieder im Regal. */
  fertig: () => void
}

const ABSTAND = 40
const BLAETTERN = 720

/** Satzspiegel einer Seite. Die Schrift wächst leicht mit dem Buch. */
function satzspiegel(masse: Buehnenmasse) {
  const w = masse.w - 7
  const h = masse.h - 14
  const rand = Math.round(Math.max(20, w * (masse.einzeln ? 0.075 : 0.1)))
  // Auf dem Handy so groß, dass man ohne Zoomen liest.
  const schrift = masse.einzeln ? 17 : Math.round(Math.max(14, Math.min(16.5, w * 0.04)) * 2) / 2
  // Ganze Zeilen, damit unten nichts angeschnitten wird.
  const zeile = Math.round(schrift * 1.45)
  const breite = w - rand * 2
  const hoehe = Math.floor((h - rand - 46) / zeile) * zeile
  return { rand, schrift, zeile, breite, hoehe }
}

export function OffenesBuch(props: Props) {
  const { buch, bereich } = props
  const notizen = useNotizen(buch, (text) => props.schreiben(buch, text))
  const { text } = notizen
  // Weicht Notion ab, muss die Person erst wählen, welche Fassung gilt.
  const schreibt = notizen.schreibt || notizen.fremd !== null
  const darfSchreiben = props.auswahl.mitNotizen && buch.notizen !== null
  const [buehne, masse] = useBuehne(bereich)
  useMindesthoehe(buehne, masse?.mindesthoehe)
  const teile = useRef<Buchteile>(null)
  const schleier = useRef<HTMLDivElement>(null)
  const leiste = useRef<HTMLDivElement>(null)
  const ablauf = useRef<Ablauf | null>(null)
  const [bereit, setBereit] = useState(false)
  const schliesst = useRef(false)
  const [verzeichnis, setVerzeichnis] = useState(false)
  // Wie das Buch im Regal stand, gilt für die ganze Zeit in der Hand.
  const [herkunft] = useState(() => {
    const element = findeBuch(buch.id)
    return { liegend: element?.dataset.art === "stapel", dicke: element && dickeAusRegal(element, 1) }
  })

  const koerper = useMemo(() => {
    if (!masse) return null
    const eigene = buchmasse(buch, masse)
    return { ...eigene, d: herkunft.dicke ? herkunft.dicke * masse.h : eigene.d }
  }, [masse, buch, herkunft])

  const ziel = useCallback(
    (): Pose => ({ x: masse?.einzeln ? -masse.w / 2 : 0, y: 0, rz: 0, sx: 1, sy: 1, ry: 0 }),
    [masse],
  )
  const heim = useCallback((): Pose | null => {
    const element = findeBuch(buch.id)
    if (!element || !koerper || !teile.current) return null
    return poseImRegal(element, koerper, teile.current.raum.getBoundingClientRect())
  }, [buch.id, koerper])

  // Beim ersten Mal fliegt das Buch heran. Ändert sich nur die Größe, steht es gleich richtig.
  const schonOffen = useRef(false)
  useLayoutEffect(() => {
    if (!teile.current || !masse || schliesst.current) return
    ablauf.current?.beende()
    const neu = aufschlagen(teile.current, heim(), ziel(), { schleier: schleier.current, leiste: leiste.current })
    ablauf.current = neu
    void neu.starte(schonOffen.current ? 5000 : 0, 1).then(() => setBereit(true))
    schonOffen.current = true
    // Nur bei neuer Bühnengröße, nicht bei jeder Änderung am Buch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [masse])
  useEffect(() => () => ablauf.current?.beende(), [])

  const { fertig } = props
  const schliessen = useCallback(() => {
    if (schliesst.current || !teile.current || !ablauf.current) return
    schliesst.current = true
    setVerzeichnis(false)
    uebernimmEingabe(buehne)
    const stelle = Math.max(1, ablauf.current.stelle)
    const platz = findeBuch(buch.id)
    // Fliegt das Buch noch heran, bleibt der Boden stehen, sonst spränge es mitten in der Bewegung.
    if (platz && bereit) rolleInsBild(platz)
    setBereit(false)
    // Der Platz im Regal kann sich geändert haben, etwa weil das Buch jetzt ausgelesen ist.
    const zurueck = aufschlagen(teile.current, heim(), ziel(), {
      schleier: schleier.current,
      leiste: leiste.current,
    })
    ablauf.current.beende()
    ablauf.current = zurueck
    void zurueck.starte(stelle, -1.3).then(fertig)
  }, [heim, ziel, fertig, buehne, buch.id, bereit])
  useEffect(() => buehne.current?.focus({ preventScroll: true }), [buehne])

  // --- Seiten ---

  // Beim Tippen darf der Satz einen Moment hinterherhinken.
  const gesetzt = useDeferredValue(text)
  const knoten = useMemo(() => liesInhalt(gesetzt), [gesetzt])
  const satz = useMemo(() => (masse ? satzspiegel(masse) : null), [masse])
  const messung = useRef<HTMLDivElement>(null)
  const einzeln = masse?.einzeln ?? false
  const standZuSeite = (seite: number) => (einzeln ? seite + 1 : Math.ceil(seite / 2))
  const [roherStand, setStand] = useState(0)
  /** Wie weit im Text man ist, von 0 bis 1. `null` heißt: vorn bei der Karte. */
  const gelesen = useRef<{ satz: Satz | null; anteil: number | null }>({ satz: null, anteil: null })
  const [umbruch, setUmbruch] = useState<{ seiten: number; kapitel: Kapitel[] }>({ seiten: 1, kapitel: [] })
  useLayoutEffect(() => {
    const spalten = messung.current
    if (!spalten || !satz) return
    const schritt = satz.breite + ABSTAND
    const links = spalten.getBoundingClientRect().left
    const seiten = Math.max(1, Math.round((spalten.scrollWidth + ABSTAND) / schritt))
    const { satz: alterSatz, anteil } = gelesen.current
    // Neue Größe, etwa beim Drehen des Handys: an derselben Textstelle weiterlesen.
    if (alterSatz && alterSatz !== satz && anteil !== null) {
      setStand(standZuSeite(Math.min(seiten - 1, Math.round(anteil * seiten))))
    }
    gelesen.current.satz = satz
    setUmbruch({
      seiten,
      kapitel: [...spalten.querySelectorAll<HTMLElement>(":scope > h2")].map((h) => ({
        titel: h.textContent ?? "",
        seite: Math.round((h.getBoundingClientRect().left - links) / schritt),
      })),
    })
    // standZuSeite hängt nur an der Größe, und die steckt in satz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [knoten, satz])

  // --- Schreiben ---

  const feld = useRef<HTMLTextAreaElement>(null)
  const [marke, setMarke] = useState(text.length)
  /** Der Text bis zur Schreibmarke, einmal eigens gesetzt: Seine letzte Seite ist die, an der man schreibt. */
  const bisMarke = useDeferredValue(schreibt ? text.slice(0, zeilenendeNach(text, marke)) : null)
  const markenmessung = useRef<HTMLDivElement>(null)
  const [markenseite, setMarkenseite] = useState(0)
  const knotenBisMarke = useMemo(() => (bisMarke === null ? null : liesInhalt(bisMarke)), [bisMarke])
  useLayoutEffect(() => {
    const spalten = markenmessung.current
    if (!spalten || !satz) return
    setMarkenseite(Math.max(0, Math.round((spalten.scrollWidth + ABSTAND) / (satz.breite + ABSTAND)) - 1))
  }, [knotenBisMarke, satz])

  const hatText = knoten.length > 0
  const seiten = hatText ? umbruch.seiten : 1
  // Zwei Seiten: Karte | 1, dann 2 | 3 … Eine Seite: Karte, dann 1, 2, 3 …
  const letzter = einzeln ? seiten : Math.ceil((seiten - 1) / 2)
  // Wird der Text kürzer, nicht hinter der letzten Seite stehen bleiben.
  const stand = Math.min(roherStand, letzter)
  const blaettern = useBlaettern(stand, setStand, letzter, bereit && !schreibt, buehne, satz)
  const { blatt } = blaettern
  useEffect(() => {
    const ersteSeite = einzeln ? stand - 1 : 2 * stand - 1
    gelesen.current.anteil = stand === 0 || !hatText ? null : ersteSeite / seiten
  }, [stand, einzeln, seiten, hatText])
  function beginne(neuerText?: string) {
    if (blatt || !bereit) return
    const ganz = neuerText ?? text
    const { anteil } = gelesen.current
    // Dort weiterschreiben, wo man gerade liest. Vorn und auf der letzten Seite: am Ende.
    const hinten = anteil === null || stand === letzter
    setMarke(neuerText ? zeilenendeNach(ganz, 0) + 1 : hinten ? ganz.length : zeilenendeNach(ganz, Math.round(anteil * ganz.length)))
    // Sofort zeigen: Handys öffnen die Tastatur nur direkt beim Antippen.
    flushSync(() => {
      setVerzeichnis(false)
      notizen.schreiben(true)
      if (neuerText) notizen.tippe(neuerText)
    })
  }
  function beende() {
    // Erst entscheiden, welche Fassung gilt.
    if (notizen.fremd !== null) return
    notizen.schreiben(false)
    setStand(text.trim() ? standZuSeite(Math.min(markenseite, seiten - 1)) : 0)
    buehne.current?.focus({ preventScroll: true })
  }
  const kartenstand = useKartenstand(buch, (a) => props.aendern(buch, a))
  useEffect(() => setVerzeichnis(false), [einzeln])
  useDialog(buehne, () => (schreibt ? beende() : verzeichnis ? setVerzeichnis(false) : schliessen()), (e) => {
    if ((e.target as HTMLElement).matches("input, select, textarea")) return
    if (e.key === "ArrowRight" || e.key === "PageDown") blaettern.gehe(1)
    else if (e.key === "ArrowLeft" || e.key === "PageUp") blaettern.gehe(-1)
    else return
    e.preventDefault()
  })

  const seite = (nr: number, seitenlage: "links" | "rechts"): ReactNode => {
    if (!satz) return null
    if (nr === 0 && !hatText) {
      return (
        <Papier lage={seitenlage}>
          {schreibt ? null : (
            <Hinweis
              verbunden={props.auswahl.mitNotizen}
              gesperrt={buch.notizen === null}
              schreiben={() => beginne()}
              gliedern={GLIEDERUNG && (() => beginne(GLIEDERUNG!.map((kapitel) => `# ${kapitel}\n\n`).join("\n")))}
              oeffnen={() => props.inNotion(buch)}
            />
          )}
        </Papier>
      )
    }
    if (nr < 0 || nr >= seiten) return <Papier lage={seitenlage} />
    return (
      <Papier lage={seitenlage} nummer={nr + 1}>
        <div
          className="satzspiegel"
          style={{ left: satz.rand, top: satz.rand, width: satz.breite, height: satz.hoehe }}
        >
          <Spalten knoten={knoten} satz={satz} seite={nr} />
        </div>
      </Papier>
    )
  }
  const karte = (seitenlage: "links" | "rechts") => (
    <Papier lage={seitenlage} vorsatz>
      <Karte buch={buch} auswahl={props.auswahl} stand={kartenstand} />
    </Papier>
  )
  const schreibseite = (
    <Papier lage="rechts">
      {satz && (
        <Schreibseite
          feld={feld}
          text={text}
          start={marke}
          schrift={satz.schrift}
          zeile={satz.zeile}
          stand={notizen.stand}
          meldung={notizen.meldung}
          fremd={notizen.fremd !== null}
          tippe={(neu) => notizen.tippe(neu)}
          marke={setMarke}
          entscheide={(eigene) => notizen.entscheide(eigene)}
          fertig={beende}
        />
      )}
    </Papier>
  )
  // Geschrieben wird rechts, links erscheint der gesetzte Text. Auf dem Handy gibt es nur die rechte Seite.
  const links = (n: number) =>
    schreibt && !einzeln ? seite(Math.min(markenseite, seiten - 1), "links") : einzeln ? <Papier lage="links" vorsatz /> : n === 0 ? karte("links") : seite(2 * n - 1, "links")
  const rechts = (n: number) =>
    schreibt ? schreibseite : einzeln ? (n === 0 ? karte("rechts") : seite(n - 1, "rechts")) : seite(2 * n, "rechts")

  const vor = blatt && blatt.nach > blatt.von
  const linksUnten = blatt && !vor ? blatt.nach : (blatt?.von ?? stand)
  const rechtsUnten = blatt && !vor ? blatt.von : (blatt?.nach ?? stand)
  const ansicht = blatt ? blatt.nach : stand

  const anzeige = einzeln
    ? ansicht === 0
      ? "Karte"
      : `${ansicht} / ${seiten}`
    : seiten === 1
      ? "Seite 1"
      : ansicht === 0
        ? `Seite 1 von ${seiten}`
        : 2 * ansicht + 1 <= seiten
          ? `Seite ${2 * ansicht}–${2 * ansicht + 1} von ${seiten}`
          : `Seite ${2 * ansicht} von ${seiten}`

  return (
    <div
      className={einzeln ? "buehne einzeln" : "buehne"}
      ref={buehne}
      role="dialog"
      aria-modal="true"
      aria-label={buch.autor ? `${buch.titel} von ${buch.autor}` : buch.titel}
      tabIndex={-1}
    >
      <div className="schleier" ref={schleier} onClick={schliessen} />
      {masse && koerper && satz && (
        <>
          <div className="wischflaeche" {...blaettern.wischen(masse.w)}>
            <Buchkoerper
              buch={buch}
              masse={koerper}
              liegend={herkunft.liegend}
              mitte={masse.mitte}
              teile={teile}
              links={links(linksUnten)}
              rechts={rechts(rechtsUnten)}
              blatt={
                blatt && (
                  <div
                    className="blatt"
                    ref={blaettern.blattRef}
                    inert
                    style={{ width: masse.w - 7, height: masse.h - 14, top: -masse.h / 2 + 7 }}
                  >
                    <div className="blatt-vorn">
                      {rechts(vor ? blatt.von : blatt.nach)}
                      <i className="blattschatten" />
                    </div>
                    <div className="blatt-hinten">
                      {links(vor ? blatt.nach : blatt.von)}
                      <i className="blattschatten" />
                    </div>
                  </div>
                )
              }
            />
          </div>
          {/* Unsichtbar: misst den Umbruch und liefert Screenreadern den ganzen Text am Stück. */}
          {hatText && (
            <div className="messung" aria-hidden={schreibt || undefined} style={{ width: satz.breite, height: satz.hoehe }}>
              <Spalten knoten={knoten} satz={satz} spalten={messung} />
            </div>
          )}
          {knotenBisMarke && (
            <div className="messung" aria-hidden style={{ width: satz.breite, height: satz.hoehe }}>
              <Spalten knoten={knotenBisMarke} satz={satz} spalten={markenmessung} />
            </div>
          )}
          <div
            className="leiste"
            ref={leiste}
            inert={!bereit}
            style={{ left: masse.mitte.x, top: masse.mitte.y + masse.h / 2 + (einzeln || masse.flach ? 11 : 18) }}
          >
            {letzter > 0 && !schreibt && (
              <div className="blaetterer">
                <button
                  type="button"
                  className="rund"
                  aria-label="Zurückblättern"
                  aria-disabled={ansicht === 0}
                  onClick={() => blaettern.gehe(-1)}
                >
                  <Pfeil />
                </button>
                {einzeln && umbruch.kapitel.length > 1 ? (
                  <button
                    type="button"
                    className="pille"
                    aria-expanded={verzeichnis}
                    aria-label={`Kapitel zeigen, ${anzeige}`}
                    onClick={() => setVerzeichnis(!verzeichnis)}
                  >
                    {anzeige}
                    <i className="winkel" />
                  </button>
                ) : (
                  <span role="status">{anzeige}</span>
                )}
                <button
                  type="button"
                  className="rund"
                  aria-label="Weiterblättern"
                  aria-disabled={ansicht === letzter}
                  onClick={() => blaettern.gehe(1)}
                >
                  <Pfeil rechts />
                </button>
              </div>
            )}
            {darfSchreiben &&
              !schreibt &&
              notizen.stand !== "fehler" &&
              (einzeln ? (
                <button type="button" className="rund" aria-label="Notizen schreiben" onClick={() => beginne()}>
                  <Stift />
                </button>
              ) : (
                <button type="button" className="pille" onClick={() => beginne()}>
                  Schreiben
                </button>
              ))}
            {!schreibt && notizen.stand === "fehler" && (
              <button type="button" className="pille warnung" title={notizen.meldung} onClick={() => void notizen.sichern()}>
                {einzeln ? "Speichern" : "Erneut speichern"}
              </button>
            )}
            {!(einzeln && notizen.stand === "fehler") && (
              <button type="button" className="pille inNotion" aria-label="In Notion öffnen" onClick={() => props.inNotion(buch)}>
                {einzeln ? "Notion" : "In Notion öffnen"}
              </button>
            )}
            {einzeln ? (
              <button type="button" className="rund" aria-label="Zurück ins Regal" onClick={schliessen}>
                <Kreuz />
              </button>
            ) : (
              <button type="button" className="pille" onClick={schliessen}>
                Zurück ins Regal
              </button>
            )}
          </div>
          {verzeichnis && einzeln && (
            <Verzeichnis
              kapitel={umbruch.kapitel}
              unten={masse.mitte.y + masse.h / 2 + 4}
              hoehe={masse.h - 40}
              ansicht={ansicht}
              gehe={(seite) => {
                setVerzeichnis(false)
                blaettern.geheZu(standZuSeite(seite))
              }}
              schliessen={() => setVerzeichnis(false)}
            />
          )}
          {!einzeln && hatText && bereit && !schreibt && umbruch.kapitel.length > 1 && (
            <Register
              kapitel={umbruch.kapitel}
              masse={masse}
              ansicht={ansicht}
              standZuSeite={standZuSeite}
              gehe={blaettern.geheZu}
            />
          )}
        </>
      )}
    </div>
  )
}

type Satz = ReturnType<typeof satzspiegel>

/**
 * Der ganze Text läuft in Spalten, die genau eine Seite breit sind. Jede Buchseite zeigt
 * eine davon. So übernimmt der Browser den Seitenumbruch.
 */
function Spalten(props: {
  knoten: Knoten[]
  satz: Satz
  seite?: number
  spalten?: React.Ref<HTMLDivElement>
}) {
  const { satz, seite = 0 } = props
  return (
    <div
      className="spalten"
      ref={props.spalten}
      style={{
        width: satz.breite,
        height: satz.hoehe,
        columnWidth: satz.breite,
        columnGap: ABSTAND,
        fontSize: satz.schrift,
        lineHeight: `${satz.zeile}px`,
        transform: seite > 0 ? `translateX(${-seite * (satz.breite + ABSTAND)}px)` : undefined,
      }}
    >
      <Inhalt knoten={props.knoten} />
    </div>
  )
}

function Papier(props: {
  lage: "links" | "rechts"
  nummer?: number
  vorsatz?: boolean
  children?: ReactNode
}) {
  return (
    <div
      className={`papier papier-${props.lage} ${props.vorsatz ? "vorsatz" : ""}`}
      // Den Text liest der Screenreader aus der Messkopie.
      aria-hidden={props.nummer !== undefined || undefined}
    >
      {props.children}
      {props.nummer !== undefined && <span className="seitenzahl">{props.nummer}</span>}
    </div>
  )
}

/** Auf der ersten Seite, solange noch nichts darauf steht. */
function Hinweis(props: {
  verbunden: boolean
  gesperrt: boolean
  schreiben: () => void
  gliedern: (() => void) | null
  oeffnen: () => void
}) {
  if (!props.verbunden || props.gesperrt) {
    return (
      <div className="unbeschrieben">
        <h2>{props.verbunden ? "Versiegelt" : "Noch ohne Stift"}</h2>
        <p>
          {props.verbunden
            ? "Du darfst die Spalte mit den Notizen in dieser Datenbank nicht sehen."
            : "Ordne in den Block-Einstellungen unter „Data access“ den Notizen eine Textspalte zu, dann kannst du hier schreiben."}
        </p>
        <button type="button" className="papierknopf" onClick={props.oeffnen}>
          Seite in Notion öffnen
        </button>
      </div>
    )
  }
  return (
    <div className="unbeschrieben">
      <h2>Noch unbeschrieben</h2>
      <p>Halte fest, was du aus diesem Buch mitnimmst.</p>
      <button type="button" className="stempel" onClick={props.schreiben}>
        Losschreiben
      </button>
      {props.gliedern && (
        <button type="button" className="papierknopf" onClick={props.gliedern}>
          Mit Gliederung beginnen
        </button>
      )}
    </div>
  )
}

/** Ende der Zeile, in der `stelle` liegt. */
function zeilenendeNach(text: string, stelle: number) {
  const ende = text.indexOf("\n", stelle)
  return ende < 0 ? text.length : ende
}

const Stift = () => (
  <svg width="17" height="17" viewBox="0 0 16 16" aria-hidden>
    <path d="m2.5 13.5.7-3 7.6-7.6a1.2 1.2 0 0 1 1.7 0l.6.6a1.2 1.2 0 0 1 0 1.7l-7.6 7.6-3 .7Zm7-9.3 2.3 2.3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
)

export function Pfeil({ rechts = false }: { rechts?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden style={{ rotate: rechts ? "180deg" : undefined }}>
      <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const Kreuz = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
    <path d="m3.5 3.5 9 9m0-9-9 9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
)

/** Auf schmalen Bildschirmen ist neben dem Buch kein Platz für Fahnen. Dafür gibt es ein Verzeichnis. */
function Verzeichnis(props: {
  kapitel: Kapitel[]
  /** Unterkante und größte Höhe in Pixeln. */
  unten: number
  hoehe: number
  ansicht: number
  gehe: (seite: number) => void
  schliessen: () => void
}) {
  // Das erste Kapitel auf dieser Seite, sonst das, in dem man gerade liest.
  const hier = props.kapitel.findIndex((kapitel) => kapitel.seite + 1 === props.ansicht)
  const aktuell =
    hier >= 0 ? hier : props.kapitel.filter((kapitel) => kapitel.seite + 1 < props.ansicht).length - 1
  return (
    <>
      <div className="daneben" onClick={props.schliessen} />
      <div className="verzeichnisplatz" style={{ top: props.unten }}>
        <nav className="verzeichnis" aria-label="Kapitel" style={{ maxHeight: props.hoehe }}>
          {props.kapitel.map((kapitel, i) => (
            <button
              type="button"
              key={i}
              aria-current={i === aktuell || undefined}
              onClick={() => props.gehe(kapitel.seite)}
            >
              <span>{kapitel.titel}</span>
              <span>{kapitel.seite + 1}</span>
            </button>
          ))}
        </nav>
      </div>
    </>
  )
}

// --- Registerfahnen -----------------------------------------------------------

type Kapitel = { titel: string; seite: number }
const FAHNEN = ["#b4452f", "#c39a4b", "#5d7d6b", "#1d2f4f", "#7d2b3c", "#1f6b72", "#6b4027", "#4a2c4f"]
const EMOJI = /^\p{Extended_Pictographic}(\p{Emoji_Modifier}|\u200d\p{Extended_Pictographic}|\ufe0f)*/u

/** Papierfahnen am Rand springen zu den Überschriften und wandern beim Blättern mit. */
function Register(props: {
  kapitel: Kapitel[]
  masse: Buehnenmasse
  ansicht: number
  standZuSeite: (seite: number) => number
  gehe: (stand: number) => void
}) {
  const { masse } = props
  const fahnen = props.kapitel.slice(0, 9)
  const schritt = Math.min(46, (masse.h - 60) / fahnen.length)
  return (
    <nav aria-label="Kapitel">
      {fahnen.map((kapitel, i) => {
        const ziel = props.standZuSeite(kapitel.seite)
        const liegtLinks = ziel < props.ansicht || (ziel === props.ansicht && ziel > 0 && kapitel.seite % 2 === 1)
        const zeichen = kapitel.titel.match(EMOJI)?.[0]
        const name = zeichen ? kapitel.titel.slice(zeichen.length).trim() : kapitel.titel
        return (
          <button
            type="button"
            key={i}
            className={`fahne ${liegtLinks ? "fahne-links" : ""}`}
            title={name}
            aria-label={name}
            aria-current={ziel === props.ansicht || undefined}
            onClick={() => props.gehe(ziel)}
            style={{
              left: masse.mitte.x + (liegtLinks ? -masse.w - 23 : masse.w - 3),
              top: masse.mitte.y - masse.h / 2 + 30 + i * schritt,
              background: FAHNEN[i % FAHNEN.length],
              ["--abstand" as string]: `${schritt}px`,
            }}
          >
            {zeichen ?? alsText(name).slice(0, 1)}
          </button>
        )
      })}
    </nav>
  )
}

// --- Blättern -----------------------------------------------------------------

type Blatt = { von: number; nach: number }

/** Blättert ein Blatt um. Unterbrechbar: Gegenrichtung dreht um, weiteres Klicken beschleunigt. */
function useBlaettern(
  stand: number,
  setStand: (stand: number) => void,
  letzter: number,
  bereit: boolean,
  buehne: React.RefObject<HTMLElement | null>,
  satz: Satz | null,
) {
  const [blatt, setBlatt] = useState<Blatt | null>(null)
  const blattRef = useRef<HTMLDivElement>(null)
  const lauf = useRef<Animation[]>([])
  const wunsch = useRef<number | null>(null)
  const zug = useRef<{ x: number; y: number; w: number; zieht: boolean; anteil: number; zeit: number } | null>(null)

  // Neue Größe: Ein halb gewendetes Blatt zählt noch in alten Seiten, also weglassen.
  useLayoutEffect(() => {
    wunsch.current = null
    zug.current = null
    setBlatt(null)
  }, [satz])
  const tipp = useRef<{ x: number; y: number; zeit: number } | null>(null)

  const grenze = useRef(letzter)
  useEffect(() => {
    grenze.current = letzter
  }, [letzter])

  const geheZu = useCallback(
    (ziel: number) => {
      const nach = Math.max(0, Math.min(letzter, ziel))
      if (!bereit) return
      uebernimmEingabe(buehne)
      if (blatt) {
        const [haupt] = lauf.current
        if (!haupt) return
        const rueckwaerts = haupt.playbackRate < 0
        if (nach === (rueckwaerts ? blatt.nach : blatt.von)) {
          for (const a of lauf.current) a.updatePlaybackRate(rueckwaerts ? 1 : -1)
          wunsch.current = null
        } else {
          for (const a of lauf.current) a.updatePlaybackRate(rueckwaerts ? -3 : 3)
          wunsch.current = nach
        }
        return
      }
      if (nach === stand) return
      if (ruhig()) setStand(nach)
      else setBlatt({ von: stand, nach })
    },
    [bereit, blatt, letzter, stand, setStand, buehne],
  )
  const gehe = useCallback(
    (richtung: 1 | -1) => {
      // Läuft das Blatt gerade zurück, zählt die Seite, bei der es ankommt.
      const kommtAn = blatt && ((lauf.current[0]?.playbackRate ?? 1) < 0 ? blatt.von : blatt.nach)
      geheZu((wunsch.current ?? kommtAn ?? stand) + richtung)
    },
    [geheZu, blatt, stand],
  )

  useLayoutEffect(() => {
    const element = blattRef.current
    if (!blatt || !element) return
    const vor = blatt.nach > blatt.von
    const richtung: PlaybackDirection = vor ? "normal" : "reverse"
    const optionen: KeyframeAnimationOptions = {
      duration: BLAETTERN,
      easing: zug.current?.zieht ? "linear" : SANFT,
      direction: richtung,
      fill: "both",
    }
    const teile = [
      element.animate(
        [
          { transform: "translateZ(2px) rotateY(0deg) skewY(0deg)" },
          { transform: "translateZ(2px) rotateY(-90deg) skewY(-2.5deg)" },
          { transform: "translateZ(2px) rotateY(-180deg) skewY(0deg)" },
        ],
        optionen,
      ),
      ...[...element.querySelectorAll(".blattschatten")].map((schatten) =>
        schatten.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], optionen),
      ),
    ]
    lauf.current = teile
    if (zug.current?.zieht) for (const a of teile) a.pause()
    let gilt = true
    teile[0].finished.then(
      () => {
        if (!gilt) return
        // Der Text kann inzwischen kürzer sein.
        const hoechstens = (n: number) => Math.min(n, grenze.current)
        const angekommen = hoechstens(teile[0].playbackRate < 0 ? blatt.von : blatt.nach)
        const weiter = wunsch.current === null ? null : hoechstens(wunsch.current)
        wunsch.current = null
        setStand(angekommen)
        setBlatt(weiter !== null && weiter !== angekommen ? { von: angekommen, nach: weiter } : null)
      },
      () => {},
    )
    return () => {
      gilt = false
      for (const a of teile) a.cancel()
      lauf.current = []
    }
  }, [blatt, setStand])

  /** Tippen auf den Rand blättert: außen links zurück, sonst weiter. */
  function getippt(e: React.PointerEvent, w: number) {
    const start = tipp.current
    tipp.current = null
    if (!start || e.type !== "pointerup" || e.timeStamp - start.zeit > 350) return
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9 || !buehne.current) return
    const r = buehne.current.getBoundingClientRect()
    const x = start.x - (r.left + r.width / 2)
    const einzeln = r.width < 700
    gehe(x < (einzeln ? -w / 6 : 0) ? -1 : 1)
  }

  /** Auf dem Touchscreen folgt das Blatt dem Finger. */
  const wischen = (w: number) => ({
    onPointerDown(e: React.PointerEvent) {
      if (e.pointerType === "mouse" || !bereit || !e.isPrimary) return
      const ziel = e.target as HTMLElement
      if (ziel.closest("button, input, select, textarea")) return
      if (ziel.closest(".papier") && !ziel.closest(".karte, .unbeschrieben")) {
        tipp.current = { x: e.clientX, y: e.clientY, zeit: e.timeStamp }
      }
      if (blatt || ruhig()) return
      zug.current = { x: e.clientX, y: e.clientY, w, zieht: false, anteil: 0, zeit: e.timeStamp }
    },
    onPointerMove(e: React.PointerEvent) {
      const z = zug.current
      if (!z) return
      const dx = e.clientX - z.x
      if (!z.zieht) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - z.y)) return
        const nach = stand + (dx < 0 ? 1 : -1)
        if (nach < 0 || nach > letzter) {
          zug.current = null
          return
        }
        z.zieht = true
        uebernimmEingabe(buehne)
        e.currentTarget.setPointerCapture(e.pointerId)
        setBlatt({ von: stand, nach })
        return
      }
      if (!blatt) return
      const strecke = (blatt.nach > blatt.von ? -dx : dx) / (z.w * 1.3)
      z.anteil = Math.max(0.01, Math.min(0.99, strecke))
      for (const a of lauf.current) a.currentTime = z.anteil * BLAETTERN
    },
    onPointerUp: (e: React.PointerEvent) => loslassen(e, w),
    onPointerCancel: (e: React.PointerEvent) => loslassen(e, w),
  })

  function loslassen(e: React.PointerEvent, w: number) {
    const z = zug.current
    zug.current = null
    if (!z?.zieht) return getippt(e, w)
    tipp.current = null
    const schnell = e.type === "pointerup" && e.timeStamp - z.zeit < 260
    const weiter = schnell || z.anteil > 0.35
    for (const a of lauf.current) {
      if (z.anteil === 0) a.currentTime = weiter ? 1 : 0.01
      a.playbackRate = weiter ? 1.3 : -1.3
      a.play()
    }
  }

  return { blatt, blattRef, gehe, geheZu, wischen }
}
