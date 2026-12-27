import type { Buch } from "./buecher"

/**
 * Jedes Buch bekommt aus seinem Titel ein festes Aussehen. Gleicher Titel, gleiches Buch:
 * So bleibt das Regal bei jedem Laden gleich, ohne dass etwas gespeichert wird.
 */

export type Farben = { stoff: string; tinte: string; akzent: string; aufAkzent: string }

const FARBEN: Farben[] = [
  { stoff: "#1f3a34", tinte: "#ead9ac", akzent: "#c39a4b", aufAkzent: "#1b2b27" },
  { stoff: "#7c1f28", tinte: "#f3dfb4", akzent: "#d2a552", aufAkzent: "#4a1016" },
  { stoff: "#ece3cf", tinte: "#2d2a26", akzent: "#b4452f", aufAkzent: "#fbf3e2" },
  { stoff: "#1d2f4f", tinte: "#eadfc4", akzent: "#c9a35a", aufAkzent: "#15223a" },
  { stoff: "#d9a32e", tinte: "#2b2114", akzent: "#7a2a1d", aufAkzent: "#fae9c0" },
  { stoff: "#26262a", tinte: "#ece6da", akzent: "#d5583a", aufAkzent: "#fff3e6" },
  { stoff: "#c9562f", tinte: "#fff0d9", akzent: "#2a3b45", aufAkzent: "#f7e6cc" },
  { stoff: "#5d7d6b", tinte: "#faf3e0", akzent: "#22352c", aufAkzent: "#efe6cb" },
  { stoff: "#d8a3a0", tinte: "#4a1c28", akzent: "#7d2b3c", aufAkzent: "#fbe6df" },
  { stoff: "#4a2c4f", tinte: "#f0dfe6", akzent: "#cf9d58", aufAkzent: "#341d38" },
  { stoff: "#8fb0b5", tinte: "#1c3038", akzent: "#f0e6d0", aufAkzent: "#1c3038" },
  { stoff: "#f4efe4", tinte: "#1f3557", akzent: "#d8a13a", aufAkzent: "#2b2114" },
  { stoff: "#6b4027", tinte: "#f2dfbd", akzent: "#d8b06a", aufAkzent: "#432513" },
  { stoff: "#1f6b72", tinte: "#f5ecd6", akzent: "#e3b04f", aufAkzent: "#123f44" },
  { stoff: "#a9b17c", tinte: "#2c321b", akzent: "#f3ecd4", aufAkzent: "#2c321b" },
  { stoff: "#3c4a57", tinte: "#f0eadc", akzent: "#b9c4c9", aufAkzent: "#27313a" },
]

export type Schrift = { familie: string; gewicht: number; versal?: boolean }

export const SCHMALE_SCHRIFT: Schrift = { familie: "Oswald", gewicht: 500 }

const SCHRIFTEN: Schrift[] = [
  { familie: "Playfair Display", gewicht: 700 },
  { familie: "EB Garamond", gewicht: 600 },
  { familie: "EB Garamond", gewicht: 600, versal: true },
  SCHMALE_SCHRIFT,
  { familie: "Oswald", gewicht: 500, versal: true },
  { familie: "Zilla Slab", gewicht: 600 },
  { familie: "Josefin Sans", gewicht: 600 },
]

export const RUECKEN = ["schlicht", "schild", "buende", "zweifarbig", "linien"] as const
export const MOTIVE = [
  "berge",
  "bauhaus",
  "strahlen",
  "punkte",
  "zweig",
  "rahmen",
  "etikett",
  "mond",
] as const

export type Gestaltung = {
  farben: Farben
  schrift: Schrift
  ruecken: (typeof RUECKEN)[number]
  motiv: (typeof MOTIVE)[number]
  /** Fünf feste Zufallswerte von 0 bis 1 für Maße und Details. */
  zufall: readonly number[]
}

function zufallsfolge(text: string): () => number {
  let zustand = 2166136261
  for (let i = 0; i < text.length; i++) {
    zustand = Math.imul(zustand ^ text.charCodeAt(i), 16777619)
  }
  return () => {
    zustand = (zustand + 0x6d2b79f5) | 0
    let t = Math.imul(zustand ^ (zustand >>> 15), 1 | zustand)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const gestaltungen = new Map<string, Gestaltung>()

export function gestalte(buch: Pick<Buch, "titel" | "autor">): Gestaltung {
  const schluessel = `${buch.titel}|${buch.autor}`
  const vorhanden = gestaltungen.get(schluessel)
  if (vorhanden) return vorhanden
  const wuerfel = zufallsfolge(schluessel)
  const waehle = <T>(liste: readonly T[]) => liste[Math.floor(wuerfel() * liste.length)]
  const neu: Gestaltung = {
    farben: waehle(FARBEN),
    schrift: waehle(SCHRIFTEN),
    ruecken: waehle(RUECKEN),
    motiv: waehle(MOTIVE),
    zufall: [wuerfel(), wuerfel(), wuerfel(), wuerfel(), wuerfel()],
  }
  gestaltungen.set(schluessel, neu)
  return neu
}

/** Kurzfassung für Rücken und Stapel: ohne Untertitel. */
export function kurztitel(titel: string): string {
  const kurz = titel.split(/:\s|\s[–—|]\s|\s\(/)[0].trim()
  return kurz.length >= 3 ? kurz : titel
}

/** Teilt sehr lange Wörter für das Cover, am liebsten hinter einem Fugen-s. */
export function trenneLangeWoerter(titel: string): string {
  return titel.replace(/\p{L}{16,}/gu, (wort) => {
    const mitte = wort.length / 2
    let beste = 0
    let abstand = Infinity
    for (let i = 5; i <= wort.length - 5; i++) {
      const fuge = /s[bdfghjklmnpqrtvwz]/i.test(wort.slice(i - 1, i + 1))
      const silbe = /[aeiouyäöü][bcdfghjklmnpqrstvwz][aeiouyäöü]/i.test(wort.slice(i - 1, i + 2))
      if (!fuge && !silbe) continue
      const weg = Math.abs(i - mitte) + (fuge ? 0 : 3)
      if (weg < abstand) {
        abstand = weg
        beste = i
      }
    }
    return beste ? `${wort.slice(0, beste)}- ${wort.slice(beste)}` : wort
  })
}

export function nachname(autor: string): string {
  const erster = autor.split(/,|&|;|\sund\s/)[0].trim()
  return erster.split(/\s+/).at(-1) ?? ""
}

// --- Schrift einpassen -------------------------------------------------------

/** Wartet auf die mitgelieferten Schriften, damit die Textbreiten stimmen. */
export async function ladeSchriften(): Promise<void> {
  const alle = new Set([
    ...SCHRIFTEN.map((s) => `${s.gewicht} 16px "${s.familie}"`),
    // Satz der Buchseiten: Erst mit der richtigen Schrift stimmt die Seitenzahl.
    '400 16px "EB Garamond"',
    'italic 400 16px "EB Garamond"',
  ])
  // Lädt eine Schrift nicht, geht es mit der Ersatzschrift weiter.
  await Promise.allSettled([...alle].map((schrift) => document.fonts.load(schrift, "Aäß")))
}

let leinwand: CanvasRenderingContext2D | null = null

/** Textbreite bei Schriftgröße 1. */
function breite(text: string, schrift: Schrift): number {
  leinwand ??= document.createElement("canvas").getContext("2d")
  if (!leinwand) return text.length * 0.55
  leinwand.font = `${schrift.gewicht} 100px "${schrift.familie}", serif`
  return leinwand.measureText(schrift.versal ? text.toLocaleUpperCase("de") : text).width / 100
}

/** Teilt Wörter so auf höchstens `zeilen` Zeilen auf, dass die längste Zeile möglichst kurz ist. */
function umbrechen(woerter: string[], zeilen: number, messen: (t: string) => number): string[] {
  if (zeilen <= 1 || woerter.length <= 1) return [woerter.join(" ")]
  let beste = [woerter.join(" ")]
  let besteBreite = messen(beste[0])
  for (let i = 1; i < woerter.length; i++) {
    const kopf = woerter.slice(0, i).join(" ")
    const kopfBreite = messen(kopf)
    if (kopfBreite >= besteBreite) break
    const rest = umbrechen(woerter.slice(i), zeilen - 1, messen)
    const gesamt = Math.max(kopfBreite, ...rest.map(messen))
    if (gesamt < besteBreite) {
      beste = [kopf, ...rest]
      besteBreite = gesamt
    }
  }
  return beste
}

export type Satz = { zeilen: string[]; groesse: number }

/** Findet die größte Schrift, mit der der Text in das Feld passt. Kürzt erst, wenn es sein muss. */
export function einpassen(
  text: string,
  schrift: Schrift,
  feld: { breite: number; hoehe: number; zeilen: number; min: number; max: number },
): Satz {
  const messen = (t: string) => breite(t, schrift)
  const woerter = text.split(/\s+/).filter(Boolean).slice(0, 14)
  const ZEILE = 1.12
  let beste: Satz = { zeilen: [text], groesse: 0 }
  for (let n = 1; n <= Math.min(feld.zeilen, woerter.length); n++) {
    const zeilen = umbrechen(woerter, n, messen)
    const groesse = Math.min(
      feld.max,
      feld.breite / Math.max(...zeilen.map(messen)),
      feld.hoehe / (zeilen.length * ZEILE),
    )
    // Mehr Zeilen nur, wenn die Schrift dadurch spürbar größer wird.
    if (groesse > beste.groesse * 1.08) beste = { zeilen, groesse }
  }
  if (beste.groesse >= feld.min) return beste

  const platz = Math.max(1, Math.min(feld.zeilen, Math.floor(feld.hoehe / (feld.min * ZEILE))))
  const kuerzen = (zeile: string, immer: boolean) => {
    if (!immer && messen(zeile) * feld.min <= feld.breite) return zeile
    let kurz = zeile
    while (kurz.length > 1 && messen(`${kurz}…`) * feld.min > feld.breite) kurz = kurz.slice(0, -1)
    return `${kurz.trimEnd()}…`
  }
  // Zeilen der Reihe nach füllen, die letzte bekommt den Rest und wird gekürzt.
  const zeilen: string[] = []
  let offen = [...woerter]
  while (offen.length && zeilen.length < platz) {
    let anzahl = 1
    if (zeilen.length === platz - 1) anzahl = offen.length
    else
      while (
        anzahl < offen.length &&
        messen(offen.slice(0, anzahl + 1).join(" ")) * feld.min <= feld.breite
      )
        anzahl++
    zeilen.push(kuerzen(offen.slice(0, anzahl).join(" "), false))
    offen = offen.slice(anzahl)
  }
  return { zeilen, groesse: feld.min }
}
