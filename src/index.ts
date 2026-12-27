import { Worker } from "@notionhq/workers"
import * as Builder from "@notionhq/workers/builder"
import * as Schema from "@notionhq/workers/schema"
import { gleicheAb, type Zustand } from "./seiteninhalte.js"

const worker = new Worker()
export default worker

worker.customBlock("buecherregal", {
  name: "Bücherregal",
  description:
    "Deine Bücher als Holzregal: aufschlagen, darin blättern, Lesestand pflegen, neue einstellen.",
  icon: { type: "emoji", emoji: "📚" },
  slashCommand: "buecherregal",
  version: 1,
  path: "./blocks/buecherregal",
  command: "npx vite build",
  output: "dist",
  // Die Schlüssel (books, title, …) nutzt der Code. Welche Datenbank und welche
  // Spalten dahinterstehen, wählt man später in den Block-Einstellungen.
  // Pflicht ist nur der Titel. Alles andere darf ohne Zuordnung bleiben.
  dataSources: {
    books: {
      name: "Bücher",
      description: "Datenbank mit einer Zeile je Buch",
      properties: {
        title: { name: "Titel", type: "title" },
        author: { name: "Autor", type: "rich_text" },
        status: { name: "Status", type: "select" },
        finished: { name: "Beendet am", type: "date" },
        genre: { name: "Buchart", type: "select" },
        rating: { name: "Bewertung", type: "select" },
        pages: { name: "Seitenzahl", type: "number" },
        currentPage: { name: "Aktuelle Seite", type: "number" },
        cover: { name: "Cover", type: "files" },
      },
    },
    contents: {
      name: "Seiteninhalte",
      description: "Von diesem Worker gepflegte Datenbank mit dem Text jeder Buchseite",
      properties: {
        book: { name: "Buch", type: "title" },
        pageId: { name: "Seiten-ID", type: "rich_text" },
        text: { name: "Inhalt", type: "rich_text" },
      },
    },
  },
  pages: {},
  // Nur anfordern, was der Block wirklich tut.
  grants: [
    { action: "page.read", resource: "data_source:books" },
    { action: "page.insert", resource: "data_source:books" },
    { action: "page.update", resource: "data_source:books" },
    { action: "page.read", resource: "data_source:contents" },
    // Nur für den Link auf dem Zettel im Regal (ZETTEL in config.ts).
    { action: "network.fetch", resource: "https://newtonsystems.de" },
  ],
})

const inhalte = worker.database("seiteninhalte", {
  type: "managed",
  initialTitle: "Bücherregal: Seiteninhalte",
  primaryKeyProperty: "Seiten-ID",
  schema: {
    databaseIcon: Builder.emojiIcon("📖"),
    properties: {
      Buch: Schema.title(),
      "Seiten-ID": Schema.richText(),
      Inhalt: Schema.richText(),
      "Übertragen am": Schema.date(),
    },
  },
})

worker.sync("seiteninhalteAbgleichen", {
  database: inhalte,
  mode: "incremental",
  schedule: "5m",
  execute: async (zustand: Zustand | undefined, { notion }) => {
    const stand = zustand?.stand ?? {}
    const datenbank = process.env.BUECHER_DATENBANK
    if (!process.env.NOTION_API_TOKEN || !datenbank) {
      console.log("Übersprungen: NOTION_API_TOKEN oder BUECHER_DATENBANK fehlt. Siehe README.")
      return { changes: [], hasMore: false, nextState: { stand } }
    }
    const jetzt = new Date()
    const ergebnis = await gleicheAb(notion, datenbank, stand, jetzt.getTime())
    return {
      changes: ergebnis.aenderungen.map((aenderung) =>
        aenderung.art === "entfernen"
          ? { type: "delete" as const, key: aenderung.id }
          : {
              type: "upsert" as const,
              key: aenderung.seite.id,
              properties: {
                Buch: Builder.title(aenderung.seite.titel || "Ohne Titel"),
                "Seiten-ID": Builder.richText(aenderung.seite.id),
                Inhalt: Builder.richText(aenderung.inhalt),
                "Übertragen am": Builder.dateTime(jetzt.toISOString()),
              },
            },
      ),
      hasMore: ergebnis.mehr,
      nextState: { stand: ergebnis.stand },
    }
  },
})
