import { Worker } from "@notionhq/workers"

const worker = new Worker()
export default worker

worker.customBlock("buecherregal", {
  name: "Bücherregal",
  description:
    "Deine Bücher als Holzregal: aufschlagen, darin blättern und schreiben, Lesestand pflegen.",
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
        notes: { name: "Notizen", type: "rich_text" },
      },
    },
  },
  pages: {},
  // Nur anfordern, was der Block wirklich tut.
  grants: [
    { action: "page.read", resource: "data_source:books" },
    { action: "page.insert", resource: "data_source:books" },
    { action: "page.update", resource: "data_source:books" },
    // Nur für den Link auf dem Zettel im Regal (ZETTEL in config.ts).
    { action: "network.fetch", resource: "https://newtonsystems.de" },
  ],
})
