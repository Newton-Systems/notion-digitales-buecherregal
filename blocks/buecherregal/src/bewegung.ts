/** Alles, was fliegt, klappt und blättert. Animiert werden nur transform und opacity. */

export const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches

export const SANFT = "cubic-bezier(.4, 0, .15, 1)"
const GLEITEN = "cubic-bezier(.3, .05, .1, 1)"

/** Lage des Buchs im Raum. x und y sind der Falz (linke Kante des Covers), auf halber Höhe. */
export type Pose = { x: number; y: number; rz: number; sx: number; sy: number; ry: number }
export type Buchmasse = { w: number; h: number; d: number }

/** Ist das Fenster so hoch wie sein Inhalt, wächst es mit. Im Vollbild oder bei fester Höhe nicht. */
function waechstMit(): boolean {
  const inhalt = document.getElementById("root")?.offsetHeight ?? 0
  return Math.abs(document.documentElement.scrollHeight - innerHeight) <= 2 && inhalt >= innerHeight - 2
}

/**
 * Der Teil des Blocks, der gerade auf dem Bildschirm ist. Auf einer Seite ist der Block meist höher als
 * das Fenster von Notion. Ist sein unteres Ende zu sehen und wächst er mit, zählt der Platz darunter
 * dazu, damit auch vor einem niedrigen Regal ein Buch aufgehen kann.
 */
export function sichtbarerBereich(): Promise<{ oben: number; hoehe: number }> {
  return new Promise((fertig) => {
    // Eine unsichtbare Folie über dem ganzen Block. Der Browser meldet, was davon zu sehen ist.
    const folie = document.createElement("div")
    folie.style.cssText = "position:fixed;inset:0;visibility:hidden;pointer-events:none"
    document.body.append(folie)
    const beobachter = new IntersectionObserver(([eintrag]) => {
      beobachter.disconnect()
      folie.remove()
      const { top, bottom, height } = eintrag.intersectionRect
      const hoehe = height || innerHeight
      const endetHier = bottom >= innerHeight - 1 && waechstMit()
      fertig({ oben: top, hoehe: endetHier ? Math.max(hoehe, 620) : hoehe })
    })
    beobachter.observe(folie)
  })
}

export const findeBuch = (id: string) =>
  document.querySelector<HTMLElement>(`[data-buch="${CSS.escape(id)}"]`)

/** Wischt den Boden so weit, dass das Buch ganz zu sehen ist. */
export function rolleInsBild(element: HTMLElement) {
  const bahn = element.closest<HTMLElement>(".bahn")
  if (!bahn) return
  const r = element.getBoundingClientRect()
  const b = bahn.getBoundingClientRect()
  if (r.left >= b.left && r.right <= b.right) return
  bahn.scrollLeft += r.left + r.width / 2 - (b.left + b.width / 2)
}

/** Größe des Rückens in Bildschirmpunkten, egal ob das Buch steht, liegt oder sein Cover zeigt. */
export function dickeAusRegal(element: HTMLElement, h: number): number | null {
  if (element.dataset.art === "ruecken") return (element.offsetWidth / element.offsetHeight) * h
  if (element.dataset.art === "stapel") return (element.offsetHeight / element.offsetWidth) * h
  return null
}

/** Muss zu `perspective` von .raum in index.css passen. */
const PERSPEKTIVE = 2400

/**
 * Bücher am Rand sieht man leicht von der Seite. Ein wenig weiter gedreht, zeigt das Buch
 * im Regal nur seinen Rücken und das Cover taucht erst beim Drehen auf.
 */
function nurRuecken(pose: Pose): Pose {
  const bogen = (pose.rz * Math.PI) / 180
  const seitlich = -(pose.x * Math.cos(bogen) + pose.y * Math.sin(bogen))
  return { ...pose, ry: 90 + (Math.atan(seitlich / PERSPEKTIVE) * 180) / Math.PI }
}

/** Die Pose, in der das große Buch genau auf seinem Platz im Regal liegt. */
export function poseImRegal(element: HTMLElement, masse: Buchmasse, raum: DOMRect): Pose {
  // Wandert das Buch gerade noch, zählt sein endgültiger Platz.
  for (const lauf of element.getAnimations()) lauf.finish()
  const r = element.getBoundingClientRect()
  const b = element.offsetWidth
  const h = element.offsetHeight
  const x = r.left + r.width / 2 - raum.left
  const y = r.top + r.height / 2 - raum.top
  switch (element.dataset.art) {
    case "cover":
      return { x: x - b / 2, y, rz: 0, sx: (b - 4) / masse.w, sy: h / masse.h, ry: 0 }
    case "stapel":
      return nurRuecken({ x, y: y - h / 2, rz: -90, sx: h / masse.d, sy: b / masse.h, ry: 90 })
    default: {
      const grad = Number.parseFloat(element.style.rotate) || 0
      const bogen = (grad * Math.PI) / 180
      return nurRuecken({
        x: x + (Math.cos(bogen) * b) / 2,
        y: y + (Math.sin(bogen) * b) / 2,
        rz: grad,
        sx: b / masse.d,
        sy: h / masse.h,
        ry: 90,
      })
    }
  }
}

const lage = (p: Pose) =>
  `translate3d(${p.x}px, ${p.y}px, 0) rotateZ(${p.rz}deg) scale3d(${p.sx}, ${p.sy}, ${p.sy})`
const dreh = (p: Pose) => `rotateY(${p.ry}deg)`

export type Buchteile = {
  raum: HTMLElement
  zug: HTMLElement
  lage: HTMLElement
  dreh: HTMLElement
  deckel: HTMLElement
}

/** Mehrere Bewegungen mit gemeinsamer Uhr. Lässt sich jederzeit an derselben Stelle umkehren. */
export class Ablauf {
  private teile: Animation[] = []

  constructor(private dauer: number) {}

  bewege(
    element: Element | null | undefined,
    bilder: Keyframe[],
    { von = 0, bis = this.dauer, easing = SANFT }: { von?: number; bis?: number; easing?: string } = {},
  ) {
    if (!element) return this
    this.teile.push(
      element.animate(bilder, {
        delay: von,
        duration: bis - von,
        // Gleiche Gesamtdauer für alle, damit der Rückweg genau gespiegelt läuft.
        endDelay: this.dauer - bis,
        easing,
        fill: "both",
      }),
    )
    return this
  }

  get stelle(): number {
    return Number(this.teile[0]?.currentTime ?? 0)
  }

  starte(stelle: number, tempo: number): Promise<void> {
    for (const teil of this.teile) {
      teil.playbackRate = tempo
      if (stelle >= this.dauer && tempo > 0) teil.finish()
      else {
        teil.currentTime = Math.min(stelle, this.dauer)
        teil.play()
      }
    }
    return Promise.all(this.teile.map((teil) => teil.finished)).then(
      () => undefined,
      // Abgebrochen: Ein neuer Ablauf hat übernommen.
      () => new Promise<void>(() => {}),
    )
  }

  beende() {
    for (const teil of this.teile) teil.cancel()
  }
}

const AUFSCHLAGEN = 1080
const EINSTELLEN = 820

/** Buch aus dem Regal ziehen, drehen und aufschlagen. Rückwärts: zuklappen und zurückstellen. */
export function aufschlagen(teile: Buchteile, heim: Pose | null, ziel: Pose, drumherum: Drumherum): Ablauf {
  if (ruhig() || !heim) {
    return ueberblenden(teile, ziel, drumherum, -180)
  }
  return new Ablauf(AUFSCHLAGEN)
    .bewege(teile.zug, [{ translate: "0 0" }, { translate: "0 -26px" }, { translate: "0 0" }], {
      bis: 620,
      easing: "ease-in-out",
    })
    .bewege(teile.lage, [{ transform: lage(heim) }, { transform: lage(ziel) }], {
      von: 60,
      bis: 800,
      easing: GLEITEN,
    })
    .bewege(teile.dreh, [{ transform: dreh(heim) }, { transform: dreh(ziel) }], { von: 130, bis: 720 })
    .bewege(teile.deckel, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }], {
      von: 430,
      bis: 1060,
    })
    .bewege(drumherum.schleier, [{ opacity: 0 }, { opacity: 1 }], { bis: 460, easing: "ease-out" })
    .bewege(
      drumherum.leiste,
      [
        { opacity: 0, translate: "0 10px" },
        { opacity: 1, translate: "0 0" },
      ],
      { von: 780, easing: "ease-out" },
    )
}

/** Das neue Buch schließt sich nicht erst: Es fliegt aus der Vorschau an seinen Platz. */
export function einstellen(teile: Buchteile, von: Pose, heim: Pose | null, drumherum: Drumherum): Ablauf {
  const ablauf = new Ablauf(ruhig() || !heim ? 220 : EINSTELLEN)
    .bewege(drumherum.leiste, [{ opacity: 1 }, { opacity: 0 }], { bis: 180, easing: "ease-out" })
    .bewege(drumherum.schleier, [{ opacity: 1 }, { opacity: 0 }], { easing: "ease-in" })
  if (ruhig() || !heim) return ablauf.bewege(teile.raum, [{ opacity: 1 }, { opacity: 0 }])
  return ablauf
    .bewege(teile.zug, [{ translate: "0 0" }, { translate: "0 -30px" }, { translate: "0 0" }], {
      easing: "ease-in-out",
    })
    .bewege(teile.lage, [{ transform: lage(von) }, { transform: lage(heim) }], { von: 60 })
    .bewege(teile.dreh, [{ transform: dreh(von) }, { transform: dreh(heim) }], { von: 60, bis: 640 })
}

export function erscheinen(teile: Buchteile, ziel: Pose, drumherum: Drumherum): Ablauf {
  if (ruhig()) return ueberblenden(teile, ziel, drumherum, 0)
  return new Ablauf(520)
    .bewege(teile.lage, [
      { transform: lage({ ...ziel, y: ziel.y + 60, sx: 0.86, sy: 0.86 }) },
      { transform: lage(ziel) },
    ])
    .bewege(teile.dreh, [{ transform: dreh({ ...ziel, ry: 78 }) }, { transform: dreh(ziel) }])
    .bewege(teile.raum, [{ opacity: 0 }, { opacity: 1 }], { bis: 200, easing: "ease-out" })
    .bewege(drumherum.schleier, [{ opacity: 0 }, { opacity: 1 }], { bis: 300, easing: "ease-out" })
    .bewege(
      drumherum.leiste,
      [
        { opacity: 0, translate: "0 14px" },
        { opacity: 1, translate: "0 0" },
      ],
      { von: 120, easing: "ease-out" },
    )
}

export type Drumherum = { schleier: HTMLElement | null; leiste: HTMLElement | null }

function ueberblenden(teile: Buchteile, ziel: Pose, drumherum: Drumherum, deckel: number): Ablauf {
  const fest = (transform: string): Keyframe[] => [{ transform }, { transform }]
  const ablauf = new Ablauf(220)
    .bewege(teile.lage, fest(lage(ziel)))
    .bewege(teile.dreh, fest(dreh(ziel)))
    .bewege(teile.deckel, fest(`rotateY(${deckel}deg)`))
  for (const element of [teile.raum, drumherum.schleier, drumherum.leiste]) {
    ablauf.bewege(element, [{ opacity: 0 }, { opacity: 1 }], { easing: "ease-out" })
  }
  return ablauf
}
