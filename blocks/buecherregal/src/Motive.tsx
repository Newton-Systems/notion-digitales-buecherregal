import type { Farben, Gestaltung } from "./gestaltung"

/** Selbst gezeichnete Motive für gestaltete Cover. Zeichenfläche: 100 × 80. */
export function Motiv({ gestaltung, hoehe }: { gestaltung: Gestaltung; hoehe: number }) {
  const { farben, motiv, zufall } = gestaltung
  const zeichne = ZEICHNUNGEN[motiv]
  if (!zeichne) return null
  return (
    <svg
      className="motiv"
      style={{ height: `${hoehe}%` }}
      viewBox="0 0 100 80"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
    >
      {zeichne(farben, zufall)}
    </svg>
  )
}

type Zeichnung = (f: Farben, z: readonly number[]) => React.ReactNode

const ZEICHNUNGEN: Partial<Record<Gestaltung["motiv"], Zeichnung>> = {
  berge: (f, z) => (
    <>
      <circle cx={28 + z[0] * 44} cy={33} r={10} fill={f.akzent} />
      <path d="M0 52 L20 32 L34 44 L56 22 L78 46 L100 30 V80 H0Z" fill={f.tinte} opacity=".35" />
      <path d="M0 62 L26 44 L46 58 L70 38 L100 60 V80 H0Z" fill={f.tinte} opacity=".6" />
      <path d="M0 74 Q30 58 54 68 T100 66 V80 H0Z" fill={f.tinte} />
    </>
  ),
  bauhaus: (f, z) => (
    <g>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const x = (i % 4) * 25
        const y = 30 + Math.floor(i / 4) * 25
        const farbe = [f.akzent, f.tinte][(i + Math.floor(z[1] * 4)) % 2]
        const art = Math.floor(z[i % 5] * 7 + i) % 4
        return (
          <g key={i} transform={`translate(${x} ${y})`} fill={farbe}>
            {art === 0 && <path d="M0 0 H25 A25 25 0 0 1 0 25Z" />}
            {art === 1 && <circle cx="12.5" cy="12.5" r="10" />}
            {art === 2 && <path d="M0 25 L25 0 V25Z" />}
            {art === 3 && <path d="M0 25 A12.5 12.5 0 0 1 25 25Z M0 12 A12.5 12.5 0 0 1 25 12Z" />}
          </g>
        )
      })}
    </g>
  ),
  strahlen: (f) => (
    <>
      <g stroke={f.akzent} strokeWidth="2.6">
        {Array.from({ length: 17 }, (_, i) => {
          const w = (Math.PI * i) / 16
          return (
            <line
              key={i}
              x1={50 - Math.cos(w) * 24}
              y1={80 - Math.sin(w) * 24}
              x2={50 - Math.cos(w) * (i % 2 ? 44 : 56)}
              y2={80 - Math.sin(w) * (i % 2 ? 44 : 56)}
            />
          )
        })}
      </g>
      <circle cx="50" cy="80" r="18" fill={f.tinte} />
    </>
  ),
  punkte: (f, z) => (
    <g fill={f.akzent}>
      {Array.from({ length: 48 }, (_, i) => {
        const spalte = i % 8
        const reihe = Math.floor(i / 8)
        const welle = Math.sin((spalte / 8) * Math.PI * 2 + z[2] * 6)
        return (
          <circle
            key={i}
            cx={8 + spalte * 12}
            cy={20 + reihe * 11}
            r={Math.max(0.8, reihe * 0.75 + 0.8 + welle)}
            fill={(spalte + reihe) % 5 === 0 ? f.tinte : undefined}
          />
        )
      })}
    </g>
  ),
  zweig: (f, z) => (
    <g transform={z[3] > 0.5 ? "translate(100 0) scale(-1 1)" : undefined}>
      <path d="M22 84 C38 62 54 46 74 14" fill="none" stroke={f.tinte} strokeWidth="1.6" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 30 + i * 8
        const y = 72 - i * 10.4
        return (
          <g key={i} fill={i % 2 ? f.akzent : f.tinte}>
            <path d="M0 0 C-4 -9 -13 -12 -20 -9 C-15 -2 -7 2 0 0Z" transform={`translate(${x} ${y})`} />
            <path
              d="M0 0 C9 -4 18 -1 22 6 C14 8 5 7 0 0Z"
              transform={`translate(${x + 2} ${y - 3})`}
              opacity=".85"
            />
          </g>
        )
      })}
    </g>
  ),
  mond: (f, z) => (
    <>
      <circle cx="50" cy="48" r="25" fill={f.akzent} />
      <circle cx={42 + z[0] * 4} cy="43" r="22" fill={f.stoff} />
      {[
        [66, 30],
        [18, 30],
        [82, 54],
        [24, 60],
        [58, 46],
      ].map(([x, y], i) => (
        <path
          key={i}
          d="M0 -3.4 L.8 -.8 L3.4 0 L.8 .8 L0 3.4 L-.8 .8 L-3.4 0 L-.8 -.8Z"
          transform={`translate(${x} ${y + 6}) scale(${0.7 + z[i % 5] * 0.7})`}
          fill={f.tinte}
        />
      ))}
    </>
  ),
}

/** Kleines Zeichen für Rücken und Rahmen, statt eines Verlagslogos. */
export function Signet({ art, groesse }: { art: number; groesse: number }) {
  const formen = [
    <path key="a" d="M6 0 L12 6 L6 12 L0 6Z M6 3.4 L3.4 6 L6 8.6 L8.6 6Z" fillRule="evenodd" />,
    <path key="b" d="M6 0 A6 6 0 0 1 6 12Z M5 1 A5 5 0 0 0 5 11Z" />,
    <path key="c" d="M0 11 L6 1 L12 11Z M4 9 H8 L6 5.4Z" fillRule="evenodd" />,
    <path key="d" d="M5 0 H7 V5 H12 V7 H7 V12 H5 V7 H0 V5 H5Z" transform="rotate(45 6 6)" />,
    <path key="e" d="M0 2 H12 V4 H0Z M0 5.5 H12 V7.5 H0Z M3 9 H9 V11 H3Z" />,
  ]
  return (
    <svg className="signet" width={groesse} height={groesse} viewBox="0 0 12 12" fill="currentColor" aria-hidden>
      {formen[Math.floor(art * formen.length)]}
    </svg>
  )
}
