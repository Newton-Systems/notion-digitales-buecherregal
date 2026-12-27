import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react"
import { rueckenMasse } from "./aufstellung"
import { Deckel, Liegend, Ruecken, buchfarben } from "./Buch"
import type { Buch } from "./buecher"
import { sichtbarerBereich, type Buchmasse, type Buchteile } from "./bewegung"

/** Der Ausschnitt des Blocks, der beim Öffnen zu sehen war. */
export type Bereich = { oben: number; hoehe: number }

export type Buehnenmasse = {
  w: number
  h: number
  /** Nur Platz für eine Seite, wie auf dem Handy. */
  einzeln: boolean
  /** Wenig Höhe, wie auf dem quer gehaltenen Handy. */
  flach: boolean
  mitte: { x: number; y: number }
  /** So hoch muss der Block mindestens sein, damit das Buch hineinpasst. */
  mindesthoehe: number
}

const LEISTE = 64

/** Ein quer gehaltenes Handy, nicht bloß ein halb aus dem Bild gescrollter Block. */
const handyQuer = (breite: number, hoehe: number) =>
  breite >= 500 &&
  hoehe < 460 &&
  Math.min(screen.width, screen.height) < 500 &&
  matchMedia("(pointer: coarse)").matches

export function buehnenmasse(breite: number, gesamthoehe: number, bereich: Bereich): Buehnenmasse {
  const einzeln = breite < 700
  const flach = handyQuer(breite, bereich.hoehe)
  const rand = flach ? 8 : 24
  const frei = bereich.hoehe - LEISTE - rand * 2
  const mindestens = flach ? 270 : einzeln ? 400 : 360
  const hoehe = Math.min(einzeln ? 660 : 640, Math.max(mindestens, frei))
  const w = Math.round(Math.min(flach ? (einzeln ? 440 : 340) : hoehe * 0.74, einzeln ? breite - 16 : (breite - 96) / 2))
  // Allein darf eine Seite schlanker sein, dann passt mehr Text darauf.
  const h = Math.round(Math.min(hoehe, w / (einzeln ? 0.57 : 0.66)))
  const mindesthoehe = h + LEISTE + rand * 2
  const platz = Math.max(gesamthoehe, mindesthoehe)
  const mitte = bereich.oben + bereich.hoehe / 2 - LEISTE / 2
  return {
    w,
    h,
    einzeln,
    flach,
    mitte: {
      x: Math.round(breite / 2),
      y: Math.round(Math.max(h / 2 + rand, Math.min(platz - h / 2 - LEISTE - rand, mitte))),
    },
    mindesthoehe,
  }
}

/** Misst die Bühne beim Öffnen und bei jeder Größenänderung neu. */
export function useBuehne(bereich: Bereich) {
  const ref = useRef<HTMLDivElement>(null)
  const [masse, setMasse] = useState<Buehnenmasse | null>(null)
  useLayoutEffect(() => {
    const buehne = ref.current
    if (!buehne) return
    let breite = buehne.clientWidth
    let offen = true
    let uhr: ReturnType<typeof setTimeout> | undefined
    const setze = ({ oben, hoehe }: Bereich) => {
      const lokal = { oben: oben - buehne.getBoundingClientRect().top, hoehe }
      setMasse(buehnenmasse(breite, buehne.clientHeight, lokal))
    }
    setze(bereich)
    const beobachter = new ResizeObserver(() => {
      if (buehne.clientWidth === breite) return
      breite = buehne.clientWidth
      // Beim Drehen des Handys ändert sich auch, wie viel zu sehen ist. Notion passt die Höhe des
      // Blocks erst kurz danach an, deshalb einen Moment warten.
      clearTimeout(uhr)
      uhr = setTimeout(() => void sichtbarerBereich().then((neu) => offen && setze(neu)), 180)
    })
    beobachter.observe(buehne)
    return () => {
      offen = false
      clearTimeout(uhr)
      beobachter.disconnect()
    }
  }, [bereich])
  return [ref, masse] as const
}

/**
 * Lässt den Block wachsen, solange etwas vor dem Regal liegt, das mehr Platz braucht. Im Vollbild
 * füllt er dann das ganze Fenster, sonst ist das Fenster ohnehin so hoch wie der Block.
 */
export function useMindesthoehe(ref: React.RefObject<HTMLElement | null>, hoehe: number | undefined) {
  useLayoutEffect(() => {
    const block = ref.current?.parentElement
    if (!block || !hoehe) return
    block.style.minHeight = `max(${hoehe}px, ${innerHeight - 24}px)`
    return () => {
      block.style.minHeight = ""
    }
  }, [ref, hoehe])
}

export function buchmasse(buch: Buch, masse: Pick<Buehnenmasse, "w" | "h">): Buchmasse {
  const r = rueckenMasse(buch)
  return { w: masse.w, h: masse.h, d: (r.b / r.h) * masse.h }
}

/**
 * Das große Buch: Rücken, Buchblock und ein Deckel, der sich aufklappen lässt.
 * Ursprung ist der Falz auf halber Höhe.
 */
export function Buchkoerper(props: {
  buch: Buch
  masse: Buchmasse
  liegend?: boolean
  mitte: { x: number; y: number }
  teile: Ref<Buchteile>
  /** Innenseite des Deckels, also die linke Buchseite. */
  links?: ReactNode
  rechts?: ReactNode
  blatt?: ReactNode
}) {
  const { buch, masse, mitte } = props
  const { w, h, d } = masse
  const raum = useRef<HTMLDivElement>(null)
  const zug = useRef<HTMLDivElement>(null)
  const lage = useRef<HTMLDivElement>(null)
  const dreh = useRef<HTMLDivElement>(null)
  const deckel = useRef<HTMLDivElement>(null)
  const { teile } = props
  useLayoutEffect(() => {
    const alle: Buchteile = {
      raum: raum.current!,
      zug: zug.current!,
      lage: lage.current!,
      dreh: dreh.current!,
      deckel: deckel.current!,
    }
    if (typeof teile === "function") teile(alle)
    else if (teile) teile.current = alle
  }, [teile])

  // Rücken und Deckel sind dieselben Bilder wie im Regal, nur vergrößert.
  const kleineH = 146
  const kleineD = (d / h) * kleineH
  const deckelB = 104
  return (
    <div className="raum" ref={raum} style={{ left: mitte.x, top: mitte.y }}>
      <div className="zug" ref={zug}>
        <div className="lage" ref={lage}>
          <div className="dreh" ref={dreh} style={buchfarben(buch)}>
            <div className="rueckseite" style={{ width: w, height: h, top: -h / 2 }} />
            <div className="grosser-ruecken" style={{ width: d, height: h, left: -d, top: -h / 2 }}>
              <div style={{ scale: h / kleineH }}>
                {props.liegend ? (
                  <div style={{ rotate: "90deg", transformOrigin: "0 0", translate: `${kleineD}px 0` }}>
                    <Liegend buch={buch} b={kleineH} h={kleineD} versatz={0} />
                  </div>
                ) : (
                  <Ruecken art="ruecken" buch={buch} b={kleineD} h={kleineH} lehnt={false} />
                )}
              </div>
            </div>
            <div className="buchblock" style={{ width: w - 7, height: h - 14, top: -h / 2 + 7 }}>
              {props.rechts}
            </div>
            {props.blatt}
            <div className="vorderdeckel" ref={deckel} style={{ width: w, height: h, top: -h / 2 }}>
              <div className="deckel-aussen">
                <div
                  style={{ width: deckelB, height: (h / w) * deckelB, scale: w / deckelB } as CSSProperties}
                >
                  <Deckel buch={buch} b={deckelB} h={(h / w) * deckelB} />
                </div>
              </div>
              <div className="deckel-innen">{props.links}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Übernimmt, was gerade in ein Feld getippt wird. Gespeichert wird dort beim Verlassen. */
export function uebernimmEingabe(ref: React.RefObject<HTMLElement | null>) {
  const feld = document.activeElement
  if (feld instanceof HTMLInputElement && ref.current?.contains(feld)) feld.blur()
}

/**
 * Hält den Tastaturfokus im Dialog. Die Tasten gelten im ganzen Block, damit sie auch dann
 * wirken, wenn der angeklickte Knopf verschwunden ist und nichts mehr den Fokus hat.
 */
export function useDialog(
  ref: React.RefObject<HTMLElement | null>,
  schliessen: () => void,
  weitereTasten?: (e: KeyboardEvent) => void,
) {
  const aktuell = useRef({ schliessen, weitereTasten })
  useEffect(() => {
    aktuell.current = { schliessen, weitereTasten }
  })
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        aktuell.current.schliessen()
      }
      if (e.key !== "Tab") return aktuell.current.weitereTasten?.(e)
      const ziele = [
        ...dialog.querySelectorAll<HTMLElement>("button, input, select, textarea, [tabindex='0']"),
      ].filter((ziel) => !ziel.matches(":disabled") && !ziel.closest("[inert]"))
      if (ziele.length === 0) return
      const am = ziele.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey ? am <= 0 : am === ziele.length - 1) {
        e.preventDefault()
        ziele.at(e.shiftKey ? -1 : 0)?.focus({ preventScroll: true })
      }
    }
    document.addEventListener("keydown", taste)
    return () => document.removeEventListener("keydown", taste)
  }, [ref])
}
