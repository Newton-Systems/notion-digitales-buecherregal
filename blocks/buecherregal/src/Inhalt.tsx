import { Fragment, memo, type ReactNode } from "react"
import { liesZeile, sprache, type Knoten, type Stueck } from "./markdown"

const TAGS = { fett: "strong", kursiv: "em", durch: "s", code: "code", verweis: "cite" } as const

function Stuecke({ stuecke }: { stuecke: Stueck[] }): ReactNode {
  return stuecke.map((stueck, i) => {
    const inhalt = stueck.teile ? <Stuecke stuecke={stueck.teile} /> : stueck.text
    if (!stueck.stil) return <Fragment key={i}>{inhalt}</Fragment>
    const Tag = TAGS[stueck.stil]
    return <Tag key={i}>{inhalt}</Tag>
  })
}

const Zeile = ({ text }: { text: string }) => <Stuecke stuecke={liesZeile(text)} />

const LISTEN = { punkt: "ul", nummer: "ol", aufgabe: "ul" } as const
type Listenart = keyof typeof LISTEN
const istListe = (knoten: Knoten): knoten is Extract<Knoten, { art: Listenart }> => knoten.art in LISTEN

/** Der Text einer Notion-Seite im Satz eines Buchs. */
export const Inhalt = memo(function Inhalt({ knoten }: { knoten: Knoten[] }): ReactNode {
  const ausgabe: ReactNode[] = []
  for (let i = 0; i < knoten.length; i++) {
    const k = knoten[i]
    if (istListe(k)) {
      // Aufeinanderfolgende Punkte derselben Art bilden eine Liste.
      const punkte = [k]
      while (i + 1 < knoten.length && knoten[i + 1].art === k.art) punkte.push(knoten[++i] as typeof k)
      const Liste = LISTEN[k.art]
      ausgabe.push(
        <Liste
          key={i}
          className={k.art === "aufgabe" ? "aufgaben" : undefined}
          {...(k.art === "nummer" && k.nr !== 1 && { start: k.nr })}
        >
          {punkte.map((punkt, n) => (
            <li key={n} lang={sprache(punkt.text)} className={punkt.art === "aufgabe" && punkt.erledigt ? "erledigt" : undefined}>
              <Zeile text={punkt.text} />
              <Inhalt knoten={punkt.kinder} />
            </li>
          ))}
        </Liste>,
      )
      continue
    }
    ausgabe.push(<Einzeln key={i} knoten={k} />)
  }
  return ausgabe
})

function Einzeln({ knoten: k }: { knoten: Exclude<Knoten, { art: Listenart }> }): ReactNode {
  switch (k.art) {
    case "ueberschrift": {
      const Tag = `h${k.ebene + 1}` as "h2" | "h3" | "h4"
      return (
        <>
          <Tag>
            <Zeile text={k.text} />
          </Tag>
          <Inhalt knoten={k.kinder} />
        </>
      )
    }
    case "absatz":
      return (
        <>
          <p lang={sprache(k.text)}>
            <Zeile text={k.text} />
          </p>
          {k.kinder.length > 0 && (
            <div className="eingerueckt">
              <Inhalt knoten={k.kinder} />
            </div>
          )}
        </>
      )
    case "zitat":
      return (
        <blockquote lang={sprache(k.text)}>
          <Zeile text={k.text} />
          <Inhalt knoten={k.kinder} />
        </blockquote>
      )
    case "kasten":
      return (
        <aside>
          {k.zeichen && <span aria-hidden>{k.zeichen}</span>}
          <div>
            <Inhalt knoten={k.kinder} />
          </div>
        </aside>
      )
    case "gruppe":
      return <Inhalt knoten={k.kinder} />
    case "code":
      return <pre>{k.text}</pre>
    case "formel":
      return <p className="formel">{k.text}</p>
    case "tabelle":
      return (
        <table>
          <tbody>
            {k.zeilen.map((zeile, i) => (
              <tr key={i}>
                {zeile.map((zelle, n) => (
                  <td key={n}>
                    <Zeile text={zelle} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )
    case "verweis":
      return <p className="tafel">{k.text} · in Notion ansehen</p>
    case "linie":
      return <hr />
  }
}
