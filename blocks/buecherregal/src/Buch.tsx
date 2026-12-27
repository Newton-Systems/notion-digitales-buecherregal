import { useState, type CSSProperties, type ReactNode } from "react"
import { NEIGUNG_GRAD, lehnBreite, type Stueck } from "./aufstellung"
import { wirdGelesen, type Buch } from "./buecher"
import {
  SCHMALE_SCHRIFT,
  einpassen,
  gestalte,
  kurztitel,
  nachname,
  trenneLangeWoerter,
  type Satz,
  type Schrift,
} from "./gestaltung"
import { Motiv, Signet } from "./Motive"

export type BuchAktionen = {
  oeffnen: (buch: Buch) => void
  zeigeInfo: (buch: Buch, element: HTMLElement) => void
  versteckeInfo: () => void
}

export function buchfarben(buch: Buch): CSSProperties {
  const { farben } = gestalte(buch)
  return {
    "--stoff": farben.stoff,
    "--tinte": farben.tinte,
    "--akzent": farben.akzent,
    "--auf-akzent": farben.aufAkzent,
  } as CSSProperties
}

const schriftStil = (schrift: Schrift, groesse?: number): CSSProperties => ({
  fontFamily: `"${schrift.familie}", serif`,
  fontWeight: schrift.gewicht,
  textTransform: schrift.versal ? "uppercase" : undefined,
  fontSize: groesse,
})

/** Gekürzte Namen sehen unfertig aus, dann lieber keinen zeigen. */
const ganz = (name: string, satz: Satz): Satz | null =>
  name !== "" && satz.zeilen[0] === name ? satz : null

function Text({ satz, schrift }: { satz: Satz; schrift: Schrift }) {
  return (
    <span className="satz" style={schriftStil(schrift, satz.groesse)}>
      {satz.zeilen.map((zeile, i) => (
        <span key={i}>{zeile}</span>
      ))}
    </span>
  )
}

/** Ohne Aktionen entsteht dasselbe Bild, aber nicht anklickbar: für das Buch in der Hand. */
function Knopf(props: {
  buch: Buch
  art: Stueck["art"]
  aktionen?: BuchAktionen
  className: string
  style: CSSProperties
  children: ReactNode
}) {
  const { buch, aktionen } = props
  const className = `buch ${props.className}`
  const style = { ...buchfarben(buch), ...props.style }
  if (!aktionen) {
    return (
      <span className={className} style={style}>
        {props.children}
      </span>
    )
  }
  return (
    <button
      type="button"
      className={className}
      data-buch={buch.id}
      data-art={props.art}
      aria-label={buch.autor ? `${buch.titel}, ${buch.autor}` : buch.titel}
      aria-haspopup="dialog"
      style={style}
      onClick={() => aktionen.oeffnen(buch)}
      onPointerEnter={(e) => e.pointerType !== "touch" && aktionen.zeigeInfo(buch, e.currentTarget)}
      onPointerLeave={aktionen.versteckeInfo}
      onFocus={(e) =>
        e.currentTarget.matches(":focus-visible") && aktionen.zeigeInfo(buch, e.currentTarget)
      }
      onBlur={aktionen.versteckeInfo}
    >
      {props.children}
    </button>
  )
}

export function Ruecken(props: Extract<Stueck, { art: "ruecken" }> & { aktionen?: BuchAktionen }) {
  const { buch, b, h, lehnt, aktionen } = props
  const { schrift, ruecken, zufall } = gestalte(buch)
  const name = nachname(buch.autor)

  // Der Rücken ist von oben nach unten gesetzt: „breite“ ist hier die Höhe des Buchs.
  const kopf = ruecken === "zweifarbig" ? Math.round(h * 0.27) : Math.round(h * 0.1)
  const fuss = Math.round(h * 0.13)
  const laenge = h - kopf - fuss - 8
  const namensSatz = (platz: number, max: number) => {
    const feld = { breite: platz, hoehe: b - 8, zeilen: 1, min: 6.5, max }
    return ganz(name, einpassen(name, { ...schrift, versal: false }, feld))
  }
  const nameLaenge = Math.round(laenge * 0.3)
  const nameUnten =
    ruecken !== "zweifarbig" && ruecken !== "schild" && b >= 25 ? namensSatz(nameLaenge - 4, 9) : null
  const nameOben = ruecken === "zweifarbig" ? namensSatz(kopf - 8, 10) : null
  const titel = einpassen(kurztitel(buch.titel), schrift, {
    breite: laenge - (nameUnten ? nameLaenge : 0) - (ruecken === "schild" ? 8 : 2),
    hoehe: b - (ruecken === "schild" ? 9 : 6),
    zeilen: b >= 27 ? 2 : 1,
    min: 8,
    max: 17,
  })

  return (
    <Knopf
      buch={buch}
      aktionen={aktionen}
      art="ruecken"
      className={`ruecken ruecken-${ruecken}`}
      style={{
        width: b,
        height: h,
        ...(lehnt && {
          marginLeft: lehnBreite(b, h) - b,
          rotate: `-${NEIGUNG_GRAD}deg`,
          transformOrigin: "bottom left",
        }),
      }}
    >
      <span className="kopf" style={{ height: kopf }}>
        {nameOben && <Text satz={nameOben} schrift={{ ...schrift, versal: false }} />}
      </span>
      <span className="titelfeld" style={{ height: laenge }}>
        <Text satz={titel} schrift={schrift} />
        {nameUnten && (
          <span className="name">
            <Text satz={nameUnten} schrift={{ ...schrift, versal: false }} />
          </span>
        )}
      </span>
      <span className="fuss" style={{ height: fuss }}>
        <Signet art={zufall[3]} groesse={Math.min(11, b * 0.4, fuss - 7)} />
      </span>
    </Knopf>
  )
}

export function Liegend(props: { buch: Buch; b: number; h: number; versatz: number; aktionen?: BuchAktionen }) {
  const { buch, b, h, versatz, aktionen } = props
  const { schrift, ruecken, zufall } = gestalte(buch)
  const name = nachname(buch.autor)
  const nameBreite = Math.round(b * 0.27)
  const nameRechts = ganz(
    name,
    einpassen(name, { ...schrift, versal: false }, {
      breite: nameBreite - 8,
      hoehe: h - 6,
      zeilen: 1,
      min: 6.5,
      max: 9,
    }),
  )
  const titel = einpassen(kurztitel(buch.titel), schrift, {
    breite: b - (nameRechts ? nameBreite : 12) - 20,
    hoehe: h - 4,
    zeilen: 1,
    min: 8,
    max: 14,
  })
  return (
    <Knopf
      buch={buch}
      aktionen={aktionen}
      art="stapel"
      className={`liegend liegend-${ruecken}`}
      style={{ width: b, height: h, marginLeft: versatz }}
    >
      <span className="titelfeld">
        <Text satz={titel} schrift={schrift} />
      </span>
      {nameRechts ? (
        <span className="name" style={{ width: nameBreite }}>
          <Text satz={nameRechts} schrift={{ ...schrift, versal: false }} />
        </span>
      ) : (
        <Signet art={zufall[3]} groesse={9} />
      )}
    </Knopf>
  )
}

function Cover(props: Extract<Stueck, { art: "cover" }> & { aktionen: BuchAktionen }) {
  const { buch, b, h, aktionen } = props
  return (
    <Knopf buch={buch} aktionen={aktionen} art="cover" className="cover" style={{ width: b, height: h }}>
      <span className="schnitt" />
      <Deckel buch={buch} b={b} h={h} />
      {wirdGelesen(buch) && <span className="lesezeichen" />}
    </Knopf>
  )
}

/** Die Vorderseite: echtes Coverbild oder das gestaltete Cover. */
export function Deckel({ buch, b, h }: { buch: Buch; b: number; h: number }) {
  const gestaltung = gestalte(buch)
  const { motiv, zufall } = gestaltung
  // Merkt sich die Adresse, nicht nur „kaputt“: Notion vergibt später eine neue.
  const [defekt, setDefekt] = useState<string | null>(null)
  const bild = buch.coverUrl && buch.coverUrl !== defekt ? buch.coverUrl : null

  const mittig = motiv === "rahmen" || motiv === "etikett"
  const titelfeld = {
    breite: b - (motiv === "rahmen" ? 42 : mittig ? 34 : 22),
    hoehe: h * (motiv === "rahmen" ? 0.5 : motiv === "etikett" ? 0.32 : 0.36),
    zeilen: 5,
    min: 6.5,
    max: 19,
  }
  const titeltext = trenneLangeWoerter(kurztitel(buch.titel))
  let schrift = gestaltung.schrift
  let titel = einpassen(titeltext, schrift, titelfeld)
  if (titel.groesse < 9) {
    // Lange Wörter: Die schmale Schrift bleibt länger lesbar.
    schrift = SCHMALE_SCHRIFT
    titel = einpassen(titeltext, schrift, titelfeld)
  }
  const autor = buch.autor
    ? einpassen(buch.autor, { familie: "Josefin Sans", gewicht: 600, versal: true }, {
        breite: b - 26,
        hoehe: 18,
        zeilen: titel.zeilen.length > 2 ? 1 : 2,
        min: 5.5,
        max: 7,
      })
    : null

  return (
    <span
      className={`deckel ${wirdGelesen(buch) ? "deckel-lesezeichen" : ""} ${bild ? "deckel-bild" : `deckel-${motiv}`}`}
    >
      {bild ? (
        <img src={bild} alt="" draggable={false} onError={() => setDefekt(bild)} />
      ) : (
        <>
          {!mittig && <Motiv gestaltung={gestaltung} hoehe={titel.zeilen.length > 2 ? 40 : 50} />}
          <span className="coverfeld">
            <Text satz={titel} schrift={schrift} />
            {motiv === "rahmen" && <Signet art={zufall[3]} groesse={13} />}
            {autor && (
              <Text satz={autor} schrift={{ familie: "Josefin Sans", gewicht: 600, versal: true }} />
            )}
          </span>
          {motiv === "etikett" && <Signet art={zufall[3]} groesse={20} />}
        </>
      )}
    </span>
  )
}

export function StueckAnsicht({ stueck, aktionen }: { stueck: Stueck; aktionen: BuchAktionen }) {
  if (stueck.art === "ruecken") return <Ruecken {...stueck} aktionen={aktionen} />
  if (stueck.art === "cover") return <Cover {...stueck} aktionen={aktionen} />
  return (
    <span className="stapel" style={{ width: stueck.b }}>
      {stueck.buecher.map((lage) => (
        <Liegend key={lage.buch.id} {...lage} aktionen={aktionen} />
      ))}
    </span>
  )
}
