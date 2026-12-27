import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { einstellen, erscheinen, findeBuch, poseImRegal, type Ablauf, type Buchteile, type Pose } from "./bewegung"
import { Buchkoerper, buchmasse, useBuehne, useDialog, useMindesthoehe, type Bereich } from "./Buehne"
import { istFertig, type Buch } from "./buecher"
import { heute, type Auswahl } from "./Karte"

export type NeuesBuch = Pick<Buch, "titel" | "autor" | "status" | "art" | "bewertung" | "beendet" | "seiten">
export type Gespeichert = { id: string } | { fehler: string }

const fingerBedienung = () => matchMedia("(pointer: coarse)").matches

const LEER: Buch = {
  id: "",
  titel: "",
  autor: "",
  status: "",
  beendet: "",
  art: "",
  bewertung: "",
  seiten: null,
  aktuelleSeite: null,
  bearbeitet: "",
  coverUrl: null,
  notizen: "",
}

/** Breite des kleinen Buchs auf schmalen Bildschirmen. Der Platz dafür steht bei .kopffelder in index.css. */
const VORSCHAU_B = 86

/** Schräg gehalten, damit man Cover und Rücken zugleich sieht. */
const SCHRAEG = 27

export function NeuesBuchBuehne(props: {
  bereich: Bereich
  auswahl: Auswahl
  hinzufuegen: (buch: NeuesBuch) => Promise<Gespeichert>
  /** Sorgt dafür, dass das neue Buch im Regal zu sehen ist, und meldet, ob es dort steht. */
  zeigeImRegal: (id: string) => Promise<boolean>
  fertig: () => void
}) {
  const { auswahl, bereich } = props
  const [buehne, masse] = useBuehne(bereich)
  const [buch, setBuch] = useState<Buch>(LEER)
  const [stufe, setStufe] = useState<"offen" | "speichert" | "fliegt">("offen")
  const [fehler, setFehler] = useState<string | null>(null)
  const teile = useRef<Buchteile>(null)
  const schleier = useRef<HTMLDivElement>(null)
  const formular = useRef<HTMLDivElement>(null)
  const ablauf = useRef<Ablauf | null>(null)

  const schmal = masse?.einzeln ?? false
  const flach = !schmal && (masse?.flach ?? false)
  // Schmal liegt das Buch klein auf der Karte neben Titel und Autor, damit alles auf einen Blick passt.
  const faktor = schmal ? VORSCHAU_B / (masse?.w ?? VORSCHAU_B) : flach ? 0.4 : 0.72
  const gross = useMemo(
    () => masse && { w: Math.round(masse.w * faktor), h: schmal ? Math.round(VORSCHAU_B * 1.5) : Math.round(masse.h * faktor) },
    [masse, faktor, schmal],
  )
  // Die Seitenzahl macht das Buch dicker, während man sie eintippt.
  const vorschau = { ...buch, titel: buch.titel.trim() || "Neues Buch" }
  const koerper = gross && buchmasse(vorschau, gross)
  const formularSchmal = masse ? Math.max(10, masse.mitte.y - masse.h / 2) : 0
  const mitte = masse && gross && {
    x: schmal ? 80 : masse.mitte.x - (flach ? 265 : gross.w * 0.72),
    y: schmal ? formularSchmal + 138 : masse.mitte.y,
  }
  // Das Formular wächst mit „Beendet am“ oder einer Fehlermeldung. Der Block wächst mit.
  const [formularH, setFormularH] = useState(0)
  const formularOben =
    masse && mitte && gross
      ? schmal
        ? formularSchmal
        : Math.max(flach ? 8 : 16, masse.mitte.y + (flach ? 24 : 0) - formularH / 2)
      : 0
  useMindesthoehe(
    buehne,
    masse ? Math.max(schmal ? 0 : masse.mindesthoehe, formularOben + formularH + (flach ? 8 : 24)) : undefined,
  )
  const bereit = masse !== null
  useLayoutEffect(() => {
    const element = formular.current
    if (!bereit || !element) return
    const beobachter = new ResizeObserver(() => setFormularH(element.offsetHeight))
    setFormularH(element.offsetHeight)
    beobachter.observe(element)
    return () => beobachter.disconnect()
  }, [bereit])
  const pose = useCallback(
    (): Pose => ({ x: -(gross?.w ?? 0) * 0.42, y: 0, rz: 0, sx: 1, sy: 1, ry: SCHRAEG }),
    [gross],
  )
  const drumherum = () => ({ schleier: schleier.current, leiste: formular.current })

  const schonDa = useRef(false)
  /** Während es fliegt, darf eine neue Blockbreite die Bewegung nicht abbrechen. */
  const fliegt = useRef(false)
  useLayoutEffect(() => {
    if (!teile.current || !gross || fliegt.current) return
    ablauf.current?.beende()
    ablauf.current = erscheinen(teile.current, pose(), drumherum())
    void ablauf.current.starte(schonDa.current ? 5000 : 0, 1)
    schonDa.current = true
  }, [gross, pose])
  useEffect(() => () => ablauf.current?.beende(), [])
  useEffect(() => {
    if (fingerBedienung()) buehne.current?.focus({ preventScroll: true })
  }, [buehne])

  const { fertig } = props
  const schliessen = useCallback(() => {
    if (stufe !== "offen" || !ablauf.current) return
    fliegt.current = true
    setStufe("fliegt")
    void ablauf.current.starte(Math.max(1, ablauf.current.stelle), -1.6).then(fertig)
  }, [stufe, fertig])
  useDialog(buehne, schliessen)

  const gesperrt = stufe !== "offen" || buch.titel.trim() === ""
  async function speichern() {
    if (gesperrt) return
    setStufe("speichert")
    setFehler(null)
    const antwort = await props.hinzufuegen({
      ...buch,
      titel: buch.titel.trim(),
      autor: buch.autor.trim(),
    })
    if ("fehler" in antwort) {
      setFehler(antwort.fehler)
      setStufe("offen")
      return
    }
    const steht = await props.zeigeImRegal(antwort.id)
    if (!teile.current || !koerper) return fertig()
    fliegt.current = true
    setStufe("fliegt")
    const element = steht ? findeBuch(antwort.id) : null
    const heim = element && poseImRegal(element, koerper, teile.current.raum.getBoundingClientRect())
    const flug = einstellen(teile.current, pose(), heim, drumherum())
    ablauf.current?.beende()
    ablauf.current = flug
    void flug.starte(0, 1).then(fertig)
  }

  const setze = (teil: Partial<Buch>) => setBuch((vorher) => ({ ...vorher, ...teil }))
  // Kein <form>: Notion blockiert das Absenden von Formularen in Custom Blocks.
  const beiEnter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) void speichern()
  }

  return (
    <div
      className={schmal ? "buehne einzeln neu" : "buehne neu"}
      ref={buehne}
      role="dialog"
      aria-modal="true"
      aria-label="Buch hinzufügen"
      tabIndex={-1}
    >
      <div className="schleier" ref={schleier} onClick={schliessen} />
      {masse && koerper && mitte && gross && (
        <>
          <Buchkoerper buch={vorschau} masse={koerper} mitte={mitte} teile={teile} />
          <div
            className={flach ? "katalogkarte flach" : "katalogkarte"}
            ref={formular}
            inert={stufe === "fliegt"}
            style={
              schmal
                ? { left: 8, right: 8, top: formularOben }
                : flach
                  ? { left: masse.mitte.x - 165, top: formularOben, width: 500 }
                  : { left: masse.mitte.x + 34, top: formularOben, width: Math.min(360, masse.w) }
            }
          >
            <h2>Neues Buch</h2>
            <div className="breit kopffelder">
              <label>
                <span>Titel</span>
                <input
                  // Auf dem Handy würde sofort die Tastatur aufspringen und die Karte verdecken.
                  autoFocus={!fingerBedienung()}
                  value={buch.titel}
                  onChange={(e) => setze({ titel: e.target.value })}
                  onKeyDown={beiEnter}
                />
              </label>
              {auswahl.mitAutor && (
                <label>
                  <span>Autor</span>
                  <input
                    value={buch.autor}
                    onChange={(e) => setze({ autor: e.target.value })}
                    onKeyDown={beiEnter}
                  />
                </label>
              )}
            </div>
            {auswahl.status.length > 0 && (
              <Wahl
                name="Status"
                wert={buch.status}
                optionen={auswahl.status}
                waehle={(status) =>
                  setze({
                    status,
                    beendet: auswahl.mitBeendet && istFertig(status) ? buch.beendet || heute() : "",
                  })
                }
              />
            )}
            {auswahl.mitSeiten && (
              <label>
                <span>Seiten</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={buch.seiten ?? ""}
                  onChange={(e) => {
                    const zahl = Math.round(Number(e.target.value))
                    setze({ seiten: zahl > 0 ? zahl : null })
                  }}
                  onKeyDown={beiEnter}
                />
              </label>
            )}
            {auswahl.art.length > 0 && (
              <Wahl name="Buchart" wert={buch.art} optionen={auswahl.art} waehle={(art) => setze({ art })} />
            )}
            {auswahl.bewertung.length > 0 && (
              <Wahl
                name="Bewertung"
                wert={buch.bewertung}
                optionen={auswahl.bewertung}
                waehle={(bewertung) => setze({ bewertung })}
              />
            )}
            {auswahl.mitBeendet && istFertig(buch.status) && (
              <label className="breit">
                <span>Beendet am</span>
                <input type="date" value={buch.beendet} onChange={(e) => setze({ beendet: e.target.value })} />
              </label>
            )}
            {fehler && (
              <p role="alert" className="breit kartenfehler">
                {fehler}
              </p>
            )}
            <div className="breit knoepfe">
              <button type="button" className="papierknopf" onClick={schliessen}>
                Abbrechen
              </button>
              <button type="button" className="stempel" disabled={gesperrt} onClick={() => void speichern()}>
                {stufe === "offen" ? "Ins Regal stellen" : "Wird eingestellt …"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function Wahl(props: { name: string; wert: string; optionen: string[]; waehle: (wert: string) => void }) {
  return (
    <label>
      <span>{props.name}</span>
      <select value={props.wert} onChange={(e) => props.waehle(e.target.value)}>
        <option value="">–</option>
        {props.optionen.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}
