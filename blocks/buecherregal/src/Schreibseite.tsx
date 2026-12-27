import { useEffect, type RefObject } from "react"
import type { Notizstand } from "./notizen"

/** Fügt Text so ein, dass Rückgängig weiter funktioniert. */
function ersetze(feld: HTMLTextAreaElement, von: number, bis: number, neu: string) {
  feld.focus({ preventScroll: true })
  feld.setSelectionRange(von, bis)
  const geht = neu ? document.execCommand("insertText", false, neu) : von === bis || document.execCommand("delete")
  if (geht) return
  feld.setRangeText(neu, von, bis, "end")
  feld.dispatchEvent(new Event("input", { bubbles: true }))
}

const zeilenanfang = (text: string, stelle: number) => text.lastIndexOf("\n", stelle - 1) + 1
const zeilenende = (text: string, stelle: number) => {
  const ende = text.indexOf("\n", stelle)
  return ende < 0 ? text.length : ende
}

/** Was am Anfang einer Zeile ihre Art bestimmt: Überschrift, Aufgabe, Punkt, Nummer oder Zitat. */
const VORSATZ = /^([\t ]*)(#{1,6} |- \[[ xX]\] |[-*] |\d+\. |> )/

/** Setzt ein Zeichen vor jede markierte Zeile oder nimmt es wieder weg. */
function zeilenart(feld: HTMLTextAreaElement, zeichen: string) {
  const { value: text, selectionStart, selectionEnd } = feld
  const von = zeilenanfang(text, selectionStart)
  const bis = zeilenende(text, selectionEnd)
  const zeilen = text.slice(von, bis).split("\n")
  const hatSchon = zeilen.every((zeile) => zeile.match(VORSATZ)?.[2] === zeichen)
  const neu = zeilen.map((zeile) => {
    const einzug = zeile.match(/^[\t ]*/)![0]
    const rest = zeile.replace(VORSATZ, "$1").slice(einzug.length)
    return einzug + (hatSchon ? "" : zeichen) + rest
  })
  const text2 = neu.join("\n")
  ersetze(feld, von, bis, text2)
  if (selectionStart !== selectionEnd) feld.setSelectionRange(von, von + text2.length)
  else {
    const stelle = Math.max(von, selectionStart + text2.length - (bis - von))
    feld.setSelectionRange(stelle, stelle)
  }
}

/** Umschließt die Auswahl, etwa mit `**` für fett, oder nimmt die Zeichen wieder weg. */
function umschliesse(feld: HTMLTextAreaElement, zeichen: string) {
  const { value: text, selectionStart: von, selectionEnd: bis } = feld
  const n = zeichen.length
  if (text.slice(von - n, von) === zeichen && text.slice(bis, bis + n) === zeichen) {
    ersetze(feld, von - n, bis + n, text.slice(von, bis))
    feld.setSelectionRange(von - n, bis - n)
    return
  }
  ersetze(feld, von, bis, zeichen + text.slice(von, bis) + zeichen)
  feld.setSelectionRange(von + n, bis + n)
}

/** Führt eine Liste in der nächsten Zeile fort. Ein leerer Punkt beendet sie. */
function neueZeile(feld: HTMLTextAreaElement): boolean {
  const { value: text, selectionStart: stelle, selectionEnd } = feld
  if (stelle !== selectionEnd) return false
  const von = zeilenanfang(text, stelle)
  const zeile = text.slice(von, zeilenende(text, stelle))
  const treffer = zeile.match(VORSATZ)
  if (!treffer || treffer[2].startsWith("#") || stelle < von + treffer[0].length) return false
  if (zeile.trim() === treffer[0].trim()) {
    ersetze(feld, von, von + zeile.length, "")
    return true
  }
  const [, einzug, zeichen] = treffer
  const weiter = /^\d/.test(zeichen)
    ? `${parseInt(zeichen) + 1}. `
    : zeichen.startsWith("- [")
      ? "- [ ] "
      : zeichen
  ersetze(feld, stelle, stelle, `\n${einzug}${weiter}`)
  return true
}

const WERKZEUGE = [
  { name: "Überschrift", bild: "H", tun: (feld: HTMLTextAreaElement) => zeilenart(feld, "# ") },
  { name: "Fett", bild: "F", tun: (feld: HTMLTextAreaElement) => umschliesse(feld, "**") },
  { name: "Liste", bild: "•", tun: (feld: HTMLTextAreaElement) => zeilenart(feld, "- ") },
  { name: "Zitat", bild: "“", tun: (feld: HTMLTextAreaElement) => zeilenart(feld, "> ") },
  { name: "Aufgabe", bild: "☑", tun: (feld: HTMLTextAreaElement) => zeilenart(feld, "- [ ] ") },
]

const STAND: Record<Notizstand, string> = {
  ruht: "",
  speichert: "Speichert …",
  gespeichert: "Gespeichert",
  fehler: "Nicht gespeichert",
}

/** Eine Buchseite zum Schreiben. Gespeichert wird nebenbei. */
export function Schreibseite(props: {
  feld: RefObject<HTMLTextAreaElement | null>
  text: string
  /** Hier steht die Schreibmarke am Anfang. */
  start: number
  schrift: number
  zeile: number
  stand: Notizstand
  meldung: string
  fremd: boolean
  tippe: (text: string) => void
  marke: (stelle: number) => void
  entscheide: (eigene: boolean) => void
  fertig: () => void
}) {
  const { feld, start } = props
  useEffect(() => {
    const element = feld.current
    if (!element) return
    element.focus({ preventScroll: true })
    element.setSelectionRange(start, start)
    const anteil = element.value.length ? start / element.value.length : 0
    const oben = anteil * element.scrollHeight - element.clientHeight / 2
    element.scrollTop = Math.round(oben / props.zeile) * props.zeile
    // Nur beim Aufschlagen, danach bestimmt die Person, wo sie schreibt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="schreibseite">
      <div className="schreibzeug" role="toolbar" aria-label="Text gestalten">
        {WERKZEUGE.map((werkzeug) => (
          <button
            type="button"
            key={werkzeug.name}
            className={`werkzeug werkzeug-${werkzeug.name.toLowerCase()}`}
            title={werkzeug.name}
            aria-label={werkzeug.name}
            // Der Text behält den Fokus, sonst klappt auf dem Handy die Tastatur zu.
            onPointerDown={(e) => e.preventDefault()}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => feld.current && werkzeug.tun(feld.current)}
          >
            {werkzeug.bild}
          </button>
        ))}
        <button type="button" className="stempel" onClick={props.fertig}>
          Fertig
        </button>
      </div>
      {props.fremd && (
        <div className="zwiespalt" role="alert">
          <p>In Notion wurde dieser Text gerade geändert.</p>
          <button type="button" className="papierknopf" onClick={() => props.entscheide(true)}>
            Meinen behalten
          </button>
          <button type="button" className="papierknopf" onClick={() => props.entscheide(false)}>
            Anderen nehmen
          </button>
        </div>
      )}
      <textarea
        ref={feld}
        aria-label="Notizen"
        placeholder="Was nimmst du aus diesem Buch mit?"
        value={props.text}
        style={{ fontSize: Math.max(16, props.schrift), lineHeight: `${props.zeile}px`, backgroundSize: `100% ${props.zeile}px` }}
        onChange={(e) => {
          props.tippe(e.target.value)
          props.marke(e.target.selectionStart)
        }}
        onSelect={(e) => props.marke(e.currentTarget.selectionStart)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          const taste = e.key.toLowerCase()
          if (e.key === "Enter" && !e.shiftKey && neueZeile(e.currentTarget)) e.preventDefault()
          else if ((e.metaKey || e.ctrlKey) && (taste === "b" || taste === "i")) {
            e.preventDefault()
            umschliesse(e.currentTarget, taste === "b" ? "**" : "*")
          }
        }}
      />
      <p className={props.stand === "fehler" ? "schreibstand kartenfehler" : "schreibstand"} role="status">
        {STAND[props.stand]}
        {props.stand === "fehler" && props.meldung && `: ${props.meldung}`}
      </p>
    </div>
  )
}
