/** Selbst gezeichnete Deko für freie Stellen im Regal. Rein schmückend. */
export function Deko({ nr, s }: { nr: number; s: number }) {
  const { b, h, bild } = STUECKE[nr % STUECKE.length]
  return (
    <svg className="deko" width={b * s} height={h * s} viewBox={`0 0 ${b} ${h}`} aria-hidden>
      {bild}
    </svg>
  )
}

const STUECKE = [
  {
    // Vase mit Eukalyptus
    b: 74,
    h: 140,
    bild: (
      <>
        <defs>
          <linearGradient id="vase" x1="0" x2="1">
            <stop offset="0" stopColor="#8d5a3c" />
            <stop offset=".3" stopColor="#d79a72" />
            <stop offset=".6" stopColor="#b97650" />
            <stop offset="1" stopColor="#5e3622" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="#55624a" strokeWidth="1.5">
          <path d="M37 84 C36 60 28 34 18 12" />
          <path d="M38 84 C40 58 48 36 58 20" />
          <path d="M37 84 C38 62 37 40 40 4" />
        </g>
        {[
          [18, 12, -30], [22, 24, 150], [25, 34, -20], [29, 48, 160], [32, 60, -25],
          [58, 20, 20], [54, 28, 200], [50, 38, 15], [46, 50, 195], [42, 62, 20],
          [40, 4, -80], [38, 16, 170], [40, 26, 10], [37, 38, 175], [39, 48, 5],
        ].map(([x, y, w], i) => (
          <ellipse
            key={i}
            cx="6"
            rx="6.5"
            ry="4.2"
            transform={`translate(${x} ${y}) rotate(${w})`}
            fill={["#7f9276", "#94a68a", "#6b7f66"][i % 3]}
          />
        ))}
        <path
          d="M30 80 H45 C44 90 61 96 61 114 C61 130 52 140 37.500 140 C23 140 14 130 14 114 C14 96 31 90 30 80Z"
          fill="url(#vase)"
        />
        <ellipse cx="37.500" cy="80" rx="7.500" ry="2" fill="#3f2416" />
        <path d="M15 108 C30 113 46 113 60 108" stroke="#f0cfae" strokeWidth="1" fill="none" opacity=".5" />
      </>
    ),
  },
  {
    // Globus
    b: 78,
    h: 104,
    bild: (
      <>
        <defs>
          <radialGradient id="globus" cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#a9c3bd" />
            <stop offset=".5" stopColor="#50797a" />
            <stop offset="1" stopColor="#1b3234" />
          </radialGradient>
          <linearGradient id="messing" x1="0" x2="1">
            <stop offset="0" stopColor="#6d4f22" />
            <stop offset=".4" stopColor="#e4c27a" />
            <stop offset="1" stopColor="#6d4f22" />
          </linearGradient>
          <clipPath id="kugel">
            <circle cx="39" cy="42" r="30" />
          </clipPath>
        </defs>
        <path d="M19 9 A38 38 0 1 0 66 69" fill="none" stroke="url(#messing)" strokeWidth="3" />
        <circle cx="39" cy="42" r="30" fill="url(#globus)" />
        <g clipPath="url(#kugel)" fill="#d8c08c" opacity=".85">
          <path d="M14 24 C22 14 34 16 36 24 C32 30 28 28 27 36 C22 40 16 34 12 36Z" />
          <path d="M28 44 C36 42 42 50 38 58 C36 66 32 72 29 66 C27 58 24 50 28 44Z" />
          <path d="M46 20 C56 14 70 22 72 34 C66 38 62 34 58 40 C52 38 46 30 46 20Z" />
          <path d="M50 44 C58 42 62 50 58 58 C54 64 50 56 50 44Z" />
        </g>
        <path d="M36 80 H42 L44 92 H34Z" fill="url(#messing)" />
        <path d="M20 104 C20 96 28 92 39 92 C50 92 58 96 58 104Z" fill="#3a2114" />
        <path d="M20 104 C20 96 28 92 39 92 C50 92 58 96 58 104Z" fill="url(#messing)" opacity=".25" />
      </>
    ),
  },
  {
    // Hängepflanze im Topf
    b: 84,
    h: 92,
    bild: (
      <>
        <defs>
          <linearGradient id="topf" x1="0" x2="1">
            <stop offset="0" stopColor="#a9a294" />
            <stop offset=".35" stopColor="#f1ece0" />
            <stop offset="1" stopColor="#857e70" />
          </linearGradient>
        </defs>
        {[-72, -54, -36, -20, -6, 8, 22, 38, 55, 73].map((w, i) => (
          <path
            key={w}
            d={`M42 56 q${i % 2 ? 7 : -7} -26 0 -${46 - Math.abs(w) / 6} q${i % 2 ? -9 : 9} 20 0 ${46 - Math.abs(w) / 6}`}
            transform={`rotate(${w} 42 56)`}
            fill={["#3f5e3e", "#567a4f", "#6d9160"][i % 3]}
          />
        ))}
        <path d="M22 54 H62 L57 88 Q56 92 52 92 H32 Q28 92 27 88Z" fill="url(#topf)" />
        <path d="M20 52 H64 V59 H20Z" fill="url(#topf)" />
        <path d="M22 59 H62" stroke="#000" opacity=".25" />
      </>
    ),
  },
  {
    // Kerze im Glas
    b: 46,
    h: 62,
    bild: (
      <>
        <defs>
          <linearGradient id="glas" x1="0" x2="1">
            <stop offset="0" stopColor="#5a3416" />
            <stop offset=".25" stopColor="#d78f3f" />
            <stop offset=".7" stopColor="#a45f22" />
            <stop offset="1" stopColor="#3b200c" />
          </linearGradient>
          <radialGradient id="schein">
            <stop offset="0" stopColor="#ffdf9a" stopOpacity=".7" />
            <stop offset="1" stopColor="#ffb84d" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="6" y="18" width="34" height="44" rx="4" fill="url(#glas)" />
        <rect x="12" y="32" width="22" height="19" rx="1" fill="#f0e6d0" />
        <path d="M17 39 H29 M19 43 H27" stroke="#5a4632" strokeWidth="1.4" />
        <ellipse cx="23" cy="18.500" rx="17" ry="2.600" fill="#f6d79b" />
        <circle cx="23" cy="12" r="22" fill="url(#schein)" />
        <path d="M23 4 C27 9 27 14 23 16 C19 14 19 9 23 4Z" fill="#fff1c4" />
      </>
    ),
  },
]
