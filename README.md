**English** · [Español](README.es.md)

<p align="center">
  <img src="public/icon-192.png" alt="LumeNotes logo" width="128" height="128">
</p>

<h1 align="center">LumeNotes</h1>

<p align="center">
  A hybrid, local-first workspace: free canvas, document pages and flow diagrams in one place, with a <em>Tactile Workspace</em> look.
</p>

<p align="center">
  <a href="https://lumenotes-nine.vercel.app/"><strong>🚀 Live Demo: lumenotes-nine.vercel.app</strong></a><br>
  Deployed on Vercel. No account needed: your notes stay in your browser.
</p>

## Demo

[![LumeNotes demo](docs/demo.gif)](docs/demo.mp4)

▶ [Watch the full-quality video (MP4, 43 s)](docs/demo.mp4)

> The interface is currently in Spanish. This document gives the on-screen label in parentheses where it helps.

## Features

### Sections and navigation

- **As many sections as you need**, each one a canvas or a flow diagram, with its own name and icon.
- **Floating dock** that snaps to any of the four edges (top, bottom, left, right) and adapts its orientation.
- **Compact or expanded** dock, with optional auto-hide, expand on hover, and glass, solid or minimal styles.
- **Command palette** (`Ctrl/Cmd + K`) to jump between sections and run actions.
- **Duplicate as template**: copies a section's structure with tasks unchecked and tables emptied.

### Canvas and Page modes

- **Canvas** (*Lienzo*): drag and resize blocks freely, with snap to grid, 50–150 % zoom and a layout lock.
- **Page** (*Página*): the same blocks as a vertical document, ordered by their position on the canvas.

### Blocks

| Block | What it does |
|---|---|
| **Quick Links** (*Enlaces*) | Links with favicon, name and domain |
| **Tasks** (*Tareas*) | Checklist with progress and High / Medium priority badges |
| **Notes** (*Nota*) | Rich text, six colours, and internal links: type `[[` to link another section |
| **Table / Kanban** (*Tabla / Kanban*) | Lightweight database with status, coloured tag, link and note; drag cards between columns |
| **Flow** (*Flujo*) | Live thumbnail of a flow diagram; double-click to open it |
| **Heading** and **Group** (*Título*, *Grupo*) | Titles, and containers that move their blocks with them |

### Flow diagrams

- Start/end, action, decision and note nodes, built on `@xyflow/react`.
- Orthogonal connectors that re-route themselves as you move nodes. Decision exits are labelled *Sí* / *No* automatically.
- **Simple / Dev** toggle: hide or show technical subtitles and notes.

### Data and appearance

- **Local-first**: everything is stored in the browser's `localStorage`. No account and no backend.
- **JSON** export and import of the whole workspace.
- **Markdown** export per section. Flow diagrams are exported as Mermaid.
- **Light, dark and system** themes, with six accent colours.

### Safety

- Links only open `http` and `https` addresses; schemes such as `javascript:` are neutralised.
- Imported JSON and saved data are validated field by field before use.
- Note HTML is sanitised, and user text is escaped in Markdown exports.
- If a favicon cannot be loaded, a local icon is shown instead.

## Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + K` | Command palette |
| `Ctrl/Cmd + ,` | Settings |
| `/` or double-click on the canvas | Insert a block |
| `Ctrl/Cmd + D` | Duplicate the selected block |
| `Delete` | Delete the selected block |
| `Esc` | Clear the selection |

## Tech stack

| Area | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router) and React 19 |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 |
| State | Zustand 5 with `persist` on `localStorage` |
| Diagrams | `@xyflow/react` 13 |
| Drag and resize | `react-rnd` (canvas), `@dnd-kit` (section order) |
| Icons | `lucide-react` |

## Project structure

```
app/                 Layout, page and global styles
components/
  blocks/            One component per block type
  flow/              Diagram editor, nodes and connectors
  settings/          Settings dialog
  Canvas.tsx         Free canvas
  PageView.tsx       Page mode
  Pill.tsx           Navigation dock
  Topbar.tsx         Workspace bar
  CommandPalette.tsx Ctrl/Cmd + K palette
lib/
  types.ts           Data model (plain JSON)
  store.ts           State, persistence, validation, JSON export/import
  defaults.ts        Default settings and sample workspace
  markdown.ts        Markdown and Mermaid export
public/              Logo, favicons and web manifest
docs/                Demo video and GIF
```

## Getting started

Requires Node.js 20.9 or later.

```bash
git clone https://github.com/DennisRom001/LumeNotes.git
cd LumeNotes
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To build and run the production version:

```bash
npm run build
npm start
```

## Deployment

### Vercel

The app is deployed on Vercel at [lumenotes-nine.vercel.app](https://lumenotes-nine.vercel.app/). To deploy your own copy:

1. Push the repository to GitHub.
2. In [Vercel](https://vercel.com/new), import the repository.
3. Press **Deploy**. Next.js is detected automatically and no environment variables are needed.

### GitHub Pages

The app can be exported as a static site. In `next.config.ts`, add your repository name:

```ts
const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "export",
  basePath: "/LumeNotes",
};
```

Then build and publish the `out/` folder:

```bash
npm run build
touch out/.nojekyll
npx gh-pages -d out --dotfiles
```

Finally, select the `gh-pages` branch in **Settings → Pages**. With `output: "export"`, `npm start` no longer applies: serve `out/` with any static server.

## Privacy and local storage

- Your content is stored **only in the browser you use**, under the key `lumenotes:workspace`. It is not synced between devices or browsers.
- **Clearing the site's data deletes your workspace.** Export a backup regularly.
- Browsers limit `localStorage`, usually to about 5 MB per site.
- Data is not encrypted: do not store passwords or other secrets.
- To show favicons, the browser asks Google's favicon service for them, which reveals **the domains of your links** to Google. As with any web request, Google also sees your IP address. Your notes and the full links are not sent.

**Moving to another device or address:**

1. Open Settings (*Configuración*) → **Datos** → **Exportar JSON**.
2. On the other device, go to the same tab and choose **Importar JSON**.

Importing **replaces** the current workspace; it does not merge the two.

## Credits / Open Source

LumeNotes is built on these open-source projects, each under its own licence:

- [React](https://react.dev) and [Next.js](https://nextjs.org): interface and framework
- [React Flow](https://reactflow.dev) (`@xyflow/react`): flow diagrams
- [react-rnd](https://github.com/bokuweb/react-rnd) and [dnd kit](https://dndkit.com): moving, resizing and reordering
- [Zustand](https://zustand.docs.pmnd.rs): state and local persistence
- [Tailwind CSS](https://tailwindcss.com): styling
- [Lucide](https://lucide.dev): icons

## License

LumeNotes is released under the [MIT License](LICENSE).
