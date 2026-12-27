import { useCallback, useLayoutEffect, useRef, useState } from "react"
import { SANFT, ruhig } from "./bewegung"
import { useDialog, useMindesthoehe, type Bereich } from "./Buehne"
import { ZETTEL } from "./config"

/** Der auffaltbare Gruß. Er wächst aus dem kleinen Zettel am Regal heraus. */
export function Zettel(props: {
  bereich: Bereich
  herkunft: HTMLElement
  /** Öffnet den Link. Liefert eine Fehlermeldung oder `null`. */
  oeffnen: (url: string) => Promise<string | null>
  fertig: () => void
}) {
  const { herkunft, bereich } = props
  const buehne = useRef<HTMLDivElement>(null)
  const schleier = useRef<HTMLDivElement>(null)
  const blatt = useRef<HTMLDivElement>(null)
  const klappe = useRef<HTMLDivElement>(null)
  const laeuft = useRef<Animation[]>([])
  const [fehler, setFehler] = useState<string | null>(null)
  const [oben, setOben] = useState(0)

  useMindesthoehe(buehne, 440)
  useLayoutEffect(() => {
    const ganz = buehne.current!.getBoundingClientRect()
    const mitte = bereich.oben + bereich.hoehe / 2 - ganz.top
    setOben(Math.max(210, Math.min(ganz.height - 210, mitte)))
  }, [bereich])

  useLayoutEffect(() => {
    if (!oben || !blatt.current) return
    const von = herkunft.getBoundingClientRect()
    const r = blatt.current.getBoundingClientRect()
    const dauer = ruhig() ? 200 : 760
    const optionen: KeyframeAnimationOptions = { duration: dauer, easing: SANFT, fill: "both" }
    const x = von.left + von.width / 2 - (r.left + r.width / 2)
    const y = von.top + von.height / 2 - (r.top + r.height / 2)
    laeuft.current = [
      schleier.current!.animate([{ opacity: 0 }, { opacity: 1 }], optionen),
      blatt.current.animate(
        ruhig()
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [
              { transform: `translate(${x}px, ${y}px) rotate(-5deg) scale(${von.width / r.width})`, opacity: 0, offset: 0 },
              { opacity: 1, offset: 0.12 },
              { transform: "translate(0, 0) rotate(-1.6deg) scale(1)", opacity: 1, offset: 1 },
            ],
        optionen,
      ),
      klappe.current!.animate(
        [{ transform: ruhig() ? "rotateX(0deg)" : "rotateX(-178deg)" }, { transform: "rotateX(0deg)" }],
        { ...optionen, duration: dauer * 0.62, delay: dauer * 0.38 },
      ),
    ]
  }, [oben, herkunft])

  const { fertig } = props
  const schliessen = useCallback(() => {
    const [erste] = laeuft.current
    if (!erste || erste.playbackRate < 0) return
    for (const a of laeuft.current) a.reverse()
    void Promise.all(laeuft.current.map((a) => a.finished)).then(fertig)
  }, [fertig])
  useDialog(buehne, schliessen)
  if (!ZETTEL) return null
  const { link } = ZETTEL

  return (
    <div className="buehne" ref={buehne} role="dialog" aria-modal="true" aria-label="Ein Zettel" tabIndex={-1}>
      <div className="schleier" ref={schleier} onClick={schliessen} />
      <div className="brief" ref={blatt} style={{ top: oben }}>
        <div className="brief-oben">
          <p className="gruss">{ZETTEL.gruss}</p>
          <p>{ZETTEL.text}</p>
        </div>
        <div className="brief-unten" ref={klappe}>
          <p className="unterschrift">{ZETTEL.name}</p>
          {link && (
            <button
              type="button"
              autoFocus
              className="brieflink"
              onClick={() => void props.oeffnen(link.url).then(setFehler)}
            >
              {link.text}
            </button>
          )}
          <button type="button" className="briefzu" onClick={schliessen}>
            Wieder zusammenfalten
          </button>
          {fehler && (
            <p role="alert" className="kartenfehler">
              {fehler}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
