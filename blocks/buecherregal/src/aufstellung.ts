import { istLiebling, wirdGelesen, type Buch, type Gruppe } from "./buecher"
import { gestalte } from "./gestaltung"

/** Rechnet aus, welches Buch wo und wie im Regal steht. Alle Maße in Pixeln. */

export type Stueck =
  | { art: "ruecken"; buch: Buch; b: number; h: number; lehnt: boolean }
  | { art: "stapel"; buecher: { buch: Buch; b: number; h: number; versatz: number }[]; b: number }
  | { art: "cover"; buch: Buch; b: number; h: number }

export type Abteil = { name: string; anzahl: number; fortsetzung: boolean; stuecke: Stueck[]; b: number }
export type Boden = { abteile: Abteil[]; frei: number }

export const ABSTAND = 14
const NEIGUNG = (7 * Math.PI) / 180
export const NEIGUNG_GRAD = 7
const SCHILD_BREITE = 104

export const lehnBreite = (b: number, h: number) =>
  Math.ceil(h * Math.sin(NEIGUNG) + b * Math.cos(NEIGUNG))

export function rueckenMasse(buch: Buch, s = 1): { b: number; h: number } {
  const { zufall } = gestalte(buch)
  const dicke =
    buch.seiten && buch.seiten > 0 ? Math.min(1, buch.seiten / 800) : 0.15 + zufall[0] * 0.55
  return { b: Math.round((21 + dicke * 17) * s), h: Math.round((120 + zufall[1] * 32) * s) }
}

const ruecken = (buch: Buch, s: number, lehnt = false): Stueck => ({
  art: "ruecken",
  buch,
  ...rueckenMasse(buch, s),
  lehnt,
})

function cover(buch: Buch, s: number): Stueck {
  const { zufall } = gestalte(buch)
  return {
    art: "cover",
    buch,
    b: Math.round((92 + zufall[2] * 10) * s),
    h: Math.round((132 + zufall[1] * 18) * s),
  }
}

function stapel(buecher: Buch[], s: number): Stueck {
  const lagen = buecher.map((buch) => {
    const { zufall } = gestalte(buch)
    return {
      buch,
      b: Math.round((122 + zufall[1] * 16) * s),
      h: Math.round((21 + zufall[0] * 6) * s),
      versatz: Math.round(zufall[3] * 8 * s),
    }
  })
  return { art: "stapel", buecher: lagen, b: Math.max(...lagen.map((l) => l.b + l.versatz)) }
}

const stueckBreite = (stueck: Stueck) =>
  stueck.art === "ruecken" && stueck.lehnt ? lehnBreite(stueck.b, stueck.h) : stueck.b

/** Breite eines Abteils: Rücken stehen dicht, vor Stapel und Cover ist Luft. */
function abteilBreite(stuecke: Stueck[]): number {
  return stuecke.reduce(
    (summe, stueck, i) =>
      summe +
      stueckBreite(stueck) +
      (i > 0 && (stueck.art !== "ruecken" || stuecke[i - 1].art !== "ruecken") ? ABSTAND : 0),
    0,
  )
}

const vorrang = (buch: Buch) =>
  (buch.coverUrl ? 4 : 0) + (istLiebling(buch) ? 3 : 0) + (wirdGelesen(buch) ? 2 : 0) +
  gestalte(buch).zufall[4]

function stelleAuf(buecher: Buch[], cover_n: number, stapel_n: number, s: number): Stueck[] {
  const vorn = new Set(
    [...buecher].sort((a, b) => vorrang(b) - vorrang(a)).slice(0, cover_n),
  )
  const uebrig = buecher.filter((buch) => !vorn.has(buch))
  const stehend = uebrig.slice(0, uebrig.length - stapel_n)
  const liegend = uebrig.slice(uebrig.length - stapel_n)
  return [
    ...stehend.map((buch, i) => ruecken(buch, s, stehend.length > 3 && i === stehend.length - 1)),
    ...(liegend.length ? [stapel(liegend, s)] : []),
    ...buecher.filter((buch) => vorn.has(buch)).map((buch) => cover(buch, s)),
  ]
}

/** Stellt so viele Bücher wie möglich auf einen Boden, mit möglichst vielen sichtbaren Covern. */
function fuelleBoden(buecher: Buch[], platz: number, s: number, nr: number) {
  const maxCover = platz < 420 ? 1 : platz < 700 ? 2 : 4
  const versuche = (anzahl: number, minCover: number): Stueck[] | null => {
    const teil = buecher.slice(0, anzahl)
    for (let c = Math.min(maxCover, anzahl); c >= minCover; c--) {
      // Nicht jeder Boden bekommt einen Stapel, sonst sehen alle gleich aus.
      const stapelGroessen = nr % 3 === 1 ? [0, 4, 3] : [4, 3, 0]
      for (const l of stapelGroessen) {
        if (l > 0 && (platz < 420 || anzahl - c - l < 2)) continue
        const stuecke = stelleAuf(teil, c, l, s)
        if (abteilBreite(stuecke) <= platz) return stuecke
      }
    }
    return null
  }

  const alle = versuche(buecher.length, 0)
  if (alle) return { stuecke: alle, rest: [] }
  const minCover = Math.min(maxCover, platz < 420 ? 1 : 2)
  for (let anzahl = Math.min(buecher.length - 1, Math.floor(platz / 16)); anzahl > 1; anzahl--) {
    const stuecke = versuche(anzahl, minCover)
    if (stuecke) return { stuecke, rest: buecher.slice(anzahl) }
  }
  return { stuecke: [cover(buecher[0], s)], rest: buecher.slice(1) }
}

/** So viele Bücher bilden auf einem langen Boden zum Wischen einen Abschnitt. */
const ABSCHNITT = 8

/** Stellt eine ganze Gruppe auf einen Boden zum Wischen. Vorn stehen zwei Cover, dann wechselt es ab. */
function fuelleBahn(buecher: Buch[], s: number): Stueck[] {
  const stuecke: Stueck[] = []
  for (let i = 0; i * ABSCHNITT < buecher.length; i++) {
    const teil = buecher.slice(i * ABSCHNITT, (i + 1) * ABSCHNITT)
    const reihe = stelleAuf(teil, i === 0 ? 2 : 1, i % 2 === 1 && teil.length >= 7 ? 3 : 0, s)
    if (i === 0) reihe.sort((a, b) => Number(b.art === "cover") - Number(a.art === "cover"))
    stuecke.push(...reihe)
  }
  return stuecke
}

/**
 * Verteilt Gruppen auf Böden. Große Gruppen laufen über mehrere Böden, kleine
 * Nachbarn teilen sich einen. `platz` ist die Innenbreite des Regals. Mit `wischbar` bleibt
 * jede Gruppe auf einem Boden, auch wenn er breiter wird als das Regal (`frei` ist dann negativ).
 */
export function baueRegal(gruppen: Gruppe[], platz: number, s: number, wischbar = false): Boden[] {
  const boeden: Boden[] = []
  let teilbar = false
  let nr = 0
  for (const gruppe of gruppen) {
    let offen = gruppe.buecher
    let fortsetzung = false
    while (offen.length) {
      const { stuecke, rest } = wischbar
        ? { stuecke: fuelleBahn(offen, s), rest: [] }
        : fuelleBoden(offen, platz, s, nr++)
      const b = Math.max(abteilBreite(stuecke), SCHILD_BREITE)
      const abteil = { name: gruppe.name, anzahl: gruppe.buecher.length, fortsetzung, stuecke, b }
      const klein = !fortsetzung && rest.length === 0
      const letzter = boeden.at(-1)
      const mitLuft = b + ABSTAND * 3
      if (klein && teilbar && letzter && letzter.frei >= mitLuft) {
        letzter.abteile.push(abteil)
        letzter.frei -= mitLuft
      } else {
        boeden.push({ abteile: [abteil], frei: platz - b })
        teilbar = klein
      }
      offen = rest
      fortsetzung = true
    }
  }
  return boeden
}

export const buecherAuf = (boden: Boden) =>
  boden.abteile.reduce(
    (summe, abteil) =>
      summe + abteil.stuecke.reduce((n, st) => n + (st.art === "stapel" ? st.buecher.length : 1), 0),
    0,
  )
