import { useEffect, useState, useSyncExternalStore } from "react"
import type { Buch } from "./buecher"

/** Nach so langer Pause beim Tippen wird gespeichert. */
const PAUSE = 1200
/** So lange darf Notion brauchen, bis es Gespeichertes zurückliefert. */
const RUECKLAUF = 4000

/** Notion kann Leerraum ändern. Das zählt nicht als fremde Änderung. */
const kern = (text: string) => text.replace(/\s+/g, "")

export type Notizstand = "ruht" | "speichert" | "gespeichert" | "fehler"
type Speichere = (text: string) => Promise<string | null>

const hefte = new Map<string, Heft>()
const zuhoerer = new Set<() => void>()
const abonniere = (rufe: () => void) => {
  zuhoerer.add(rufe)
  return () => void zuhoerer.delete(rufe)
}

/**
 * Der Text eines Buchs, solange es offen ist oder noch etwas zu speichern bleibt. Ein Heft überlebt das
 * Zuklappen, damit nichts verloren geht, wenn das Speichern scheitert oder man gleich wieder aufschlägt.
 */
class Heft {
  text: string
  stand: Notizstand = "ruht"
  meldung = ""
  /** Was jemand anders in Notion geschrieben hat, während hier etwas ungespeichert war. */
  fremd: string | null = null
  schreibt = false
  offen = false
  fassung = 0
  speichere: Speichere = async () => null

  /** Zuletzt gespeicherter Text. `null`: Notion weicht ab, also auf jeden Fall speichern. */
  private gesendet: string | null
  private notion: string
  /** Alle Fassungen, die von hier stammen. */
  private eigene: Set<string>
  private laeuft = false
  /** Gespeichert, aber Notion hat es noch nicht zurückgeliefert. */
  private wartet = false
  private pause: ReturnType<typeof setTimeout> | undefined
  private ruecklauf: ReturnType<typeof setTimeout> | undefined

  constructor(
    readonly id: string,
    readonly titel: string,
    notion: string,
  ) {
    this.text = this.gesendet = this.notion = notion
    this.eigene = new Set([kern(notion)])
  }

  get ungespeichert() {
    return this.text !== this.gesendet
  }

  private neu() {
    this.fassung++
    if (!this.offen && this.fremd === null && !this.ungespeichert && !this.laeuft && !this.wartet) hefte.delete(this.id)
    for (const rufe of zuhoerer) rufe()
  }

  private uebernimm(notion: string) {
    this.wartet = false
    // Beim Schreiben keinen Zeilenumbruch wegnehmen, nur weil Notion ihn nicht mitliefert.
    if (this.schreibt && kern(notion) === kern(this.text)) return
    this.text = this.gesendet = notion
    this.eigene = new Set([kern(notion)])
  }

  vonNotion(notion: string) {
    if (notion === this.notion) return
    this.notion = notion
    const eigene = this.eigene.has(kern(notion))
    if (this.ungespeichert || this.laeuft) {
      if (eigene) return
      this.fremd = notion
      clearTimeout(this.pause)
    } else if (!this.wartet || !eigene || notion === this.text.trim()) this.uebernimm(notion)
    this.neu()
  }

  tippe(text: string) {
    this.text = text
    clearTimeout(this.pause)
    this.pause = setTimeout(() => void this.sichern(), PAUSE)
    this.neu()
  }

  /** Speichert nacheinander, bis der neueste Text angekommen ist. */
  async sichern() {
    clearTimeout(this.pause)
    if (this.laeuft || this.fremd !== null || !this.ungespeichert) return
    this.laeuft = true
    let fehler: string | null = null
    while (!fehler && this.fremd === null && this.ungespeichert) {
      const { text } = this
      this.eigene.add(kern(text))
      this.stand = "speichert"
      this.neu()
      fehler = await this.speichere(text).catch((e: unknown) => String(e))
      if (!fehler) this.gesendet = text
    }
    this.laeuft = false
    this.stand = fehler ? "fehler" : "gespeichert"
    this.meldung = fehler ?? ""
    if (!fehler && this.fremd === null && this.notion !== this.text.trim()) {
      this.wartet = true
      clearTimeout(this.ruecklauf)
      this.ruecklauf = setTimeout(() => {
        if (!this.wartet || this.laeuft || this.ungespeichert) return
        // Notion liefert dauerhaft etwas anderes, dann gilt das.
        this.uebernimm(this.notion)
        this.neu()
      }, RUECKLAUF)
    }
    this.neu()
  }

  /** Löst den Zwiespalt auf: die eigene oder die fremde Fassung behalten. */
  entscheide(eigene: boolean) {
    if (this.fremd === null) return
    if (!eigene) this.text = this.fremd
    this.eigene.add(kern(this.fremd))
    this.fremd = null
    this.stand = "ruht"
    // Lief gerade noch ein Speichern, kann in Notion schon wieder die andere Fassung stehen.
    this.gesendet = !this.laeuft && this.notion === this.text ? this.text : null
    void this.sichern()
    this.neu()
  }

  schreiben(an: boolean) {
    this.schreibt = an
    if (!an) void this.sichern()
    this.neu()
  }

  oeffne() {
    this.offen = true
    // Was noch nicht gespeichert ist, gleich wieder zum Schreiben hinlegen.
    this.schreibt = this.ungespeichert && !this.laeuft
    hefte.set(this.id, this)
    this.neu()
  }

  schliesse() {
    this.offen = this.schreibt = false
    void this.sichern()
    this.neu()
  }
}

/** Der Text eines Buchs: lesen, schreiben und nebenbei speichern. */
export function useNotizen(buch: Buch, speichere: Speichere): Heft {
  const [heft] = useState(() => hefte.get(buch.id) ?? new Heft(buch.id, buch.titel, buch.notizen ?? ""))
  useSyncExternalStore(abonniere, () => heft.fassung)
  useEffect(() => {
    heft.speichere = speichere
  })
  useEffect(() => {
    heft.oeffne()
    // Beim Zuklappen oder Verlassen der Seite sofort speichern, nicht erst nach der Pause.
    const weg = () => document.visibilityState === "hidden" && void heft.sichern()
    document.addEventListener("visibilitychange", weg)
    return () => {
      document.removeEventListener("visibilitychange", weg)
      heft.schliesse()
    }
  }, [heft])
  return heft
}

/** Hält alle Hefte auf dem Stand von Notion, auch die von schon zugeklappten Büchern. */
export function useAbgleich(buecher: Buch[]) {
  useEffect(() => {
    for (const { id, notizen } of buecher) hefte.get(id)?.vonNotion(notizen ?? "")
  }, [buecher])
}

/** Titel der zugeklappten Bücher, deren Notizen sich nicht speichern ließen, eine Zeile je Buch. */
export const useLiegengebliebene = () =>
  useSyncExternalStore(abonniere, () =>
    [...hefte.values()]
      .filter((heft) => !heft.offen && (heft.fremd !== null || heft.stand === "fehler"))
      .map((heft) => heft.titel)
      .join("\n"),
  )
