import { useLayoutEffect, useRef, type RefObject } from "react"
import { SANFT, ruhig } from "./bewegung"

/**
 * Ändert sich die Aufstellung, wandern die Bücher an ihren neuen Platz, statt zu springen.
 * Neue Bücher gleiten nacheinander hinein.
 */
export function useUmstellen(ref: RefObject<HTMLElement | null>, aufstellung: unknown, breite: number) {
  const vorher = useRef<{ plaetze: Map<string, { x: number; y: number }>; breite: number } | null>(null)
  useLayoutEffect(() => {
    const regal = ref.current
    if (!regal || breite === 0) return
    const buecher = [...regal.querySelectorAll<HTMLElement>("[data-buch]")]
    // Laufende Bewegungen beenden, damit die echten Plätze gemessen werden.
    for (const buch of buecher) for (const lauf of buch.getAnimations()) lauf.finish()
    const start = regal.getBoundingClientRect()
    const plaetze = new Map(
      buecher.map((buch) => {
        const r = buch.getBoundingClientRect()
        // Auf einem Boden zum Wischen zählt der Platz auf dem Boden, nicht, wie weit gewischt ist.
        const gewischt = buch.closest(".bahn")?.scrollLeft ?? 0
        return [buch.dataset.buch!, { x: r.left + r.width / 2 - start.left + gewischt, y: r.bottom - start.top }]
      }),
    )
    const alt = vorher.current
    vorher.current = { plaetze, breite }
    // Beim Ändern der Fenstergröße soll das Regal einfach mitgehen.
    if (ruhig() || (alt && alt.breite !== breite)) return

    let neue = 0
    for (const buch of buecher) {
      const jetzt = plaetze.get(buch.dataset.buch!)!
      const frueher = alt?.plaetze.get(buch.dataset.buch!)
      // Ein Boden zum Wischen schneidet ab, was darüber oder darunter liegt.
      const andererBoden = frueher && Math.abs(frueher.y - jetzt.y) > 1 && buch.closest(".bahn-wischt")
      if (frueher && !andererBoden) {
        const dx = frueher.x - jetzt.x
        const dy = frueher.y - jetzt.y
        if (Math.abs(dx) + Math.abs(dy) < 1) continue
        buch.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 520, easing: SANFT })
      } else {
        buch.animate(
          [
            { translate: "0 -22px", opacity: 0 },
            { translate: "0 0", opacity: 1 },
          ],
          {
            duration: 420,
            delay: Math.min(neue++ * 14, 520),
            easing: "cubic-bezier(.2, .9, .3, 1)",
            fill: "backwards",
          },
        )
      }
    }
  }, [ref, aufstellung, breite])
}
