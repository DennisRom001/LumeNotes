import { pageOrder } from "./sections";
import type { Block, Section } from "./types";
import { downloadFile, safeHref, sanitizeHtml, stripAccents } from "./utils";

const STATUS_LABEL: Record<string, string> = { todo: "Pendiente", doing: "En curso", done: "Listo" };

// El texto del usuario se exporta como texto: sin HTML activo ni sintaxis de enlace o código.
const esc = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/([[\]`])/g, "\\$1");

// Sólo http(s), igual que en la app; cualquier otro esquema se exporta como texto plano.
function mdLink(text: string, url: string): string {
  const href = safeHref(url);
  return href === "#" ? text : `[${text}](${href.replace(/[()\s]/g, encodeURIComponent)})`;
}

function htmlToMarkdown(html: string, sections: Section[]): string {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const walk = (node: Node, listDepth = 0): string => {
    if (node.nodeType === Node.TEXT_NODE) return esc((node.textContent ?? "").replace(/\u00a0/g, " "));
    if (!(node instanceof Element)) return "";
    const inner = () => Array.from(node.childNodes).map((c) => walk(c, listDepth)).join("");
    switch (node.tagName) {
      case "B":
      case "STRONG":
        return `**${inner()}**`;
      case "I":
      case "EM":
        return `*${inner()}*`;
      case "S":
      case "STRIKE":
        return `~~${inner()}~~`;
      case "BR":
        return "\n";
      case "A": {
        const sid = node.getAttribute("data-section");
        if (sid) return `[[${esc(sections.find((s) => s.id === sid)?.name ?? node.textContent ?? "")}]]`;
        const href = node.getAttribute("href");
        return href ? mdLink(inner(), href) : inner();
      }
      case "UL":
      case "OL": {
        const ordered = node.tagName === "OL";
        const items = Array.from(node.children).filter((c) => c.tagName === "LI");
        return (
          "\n" +
          items
            .map((li, i) => `${"  ".repeat(listDepth)}${ordered ? `${i + 1}.` : "-"} ${Array.from(li.childNodes).map((c) => walk(c, listDepth + 1)).join("").trim()}`)
            .join("\n") +
          "\n"
        );
      }
      case "H1":
      case "H2":
      case "H3":
        return `\n${"#".repeat(Number(node.tagName[1]) + 2)} ${inner()}\n`;
      case "DIV":
      case "P":
        return `\n${inner()}\n`;
      default:
        return inner();
    }
  };
  return walk(doc.body.firstChild!).replace(/\n{3,}/g, "\n\n").trim();
}

const cell = (s: string) => esc(s).replace(/\|/g, "\\|").replace(/\n/g, " ") || " ";

function blockToMarkdown(b: Block, sections: Section[]): string {
  switch (b.type) {
    case "heading":
      return `${"#".repeat(b.data.level + 1)} ${esc(b.data.text) || "Sin título"}`;
    case "note":
      return [`### ${esc(b.data.title) || "Nota"}`, htmlToMarkdown(sanitizeHtml(b.data.html), sections)].filter(Boolean).join("\n\n");
    case "links":
      return [`### ${esc(b.data.title)}`, b.data.items.map((l) => `- ${mdLink(esc(l.title || l.url), l.url)}`).join("\n")].join("\n\n");
    case "todo":
      return [`### ${esc(b.data.title)}`, b.data.items.map((t) => `- [${t.done ? "x" : " "}] ${esc(t.text)}`).join("\n")].join("\n\n");
    case "database": {
      const head = "| Nombre | Estado | Etiqueta | Enlace | Nota |\n|---|---|---|---|---|";
      const rows = b.data.rows.map((r) => `| ${cell(r.title)} | ${STATUS_LABEL[r.status] ?? ""} | ${cell(r.tag)} | ${cell(r.url)} | ${cell(r.note)} |`);
      return [`### ${esc(b.data.title)}`, [head, ...rows].join("\n")].join("\n\n");
    }
    case "flow": {
      const flow = sections.find((s) => s.id === b.data.sectionId && s.flow);
      return [`### ${esc(b.data.title) || "Flujo"}`, flow ? flowToMarkdown(flow) : ""].filter(Boolean).join("\n\n");
    }
    case "group":
      return `## ${esc(b.data.title)}`;
  }
}

// Mermaid se renderiza directamente en GitHub, Notion y Obsidian.
function flowToMarkdown(sec: Section): string {
  const flow = sec.flow!;
  const ids = new Map(flow.nodes.map((n, i) => [n.id, `n${i + 1}`]));
  // Sin comillas, etiquetas ni saltos de línea del usuario: no pueden romper la etiqueta ni el bloque.
  const m = (s: string) => s.replace(/"/g, "#quot;").replace(/</g, "#lt;").replace(/>/g, "#gt;").replace(/[\r\n]+/g, " ");
  const q = (s: string) => `"${s}"`;
  const lines = ["```mermaid", "flowchart TD"];
  for (const n of flow.nodes) {
    const id = ids.get(n.id)!;
    const text = n.data.subtitle ? `${m(n.data.label)}<br/><small>${m(n.data.subtitle)}</small>` : m(n.data.label);
    if (n.type === "terminal") lines.push(`  ${id}([${q(text)}])`);
    else if (n.type === "decision") lines.push(`  ${id}{${q(text)}}`);
    else if (n.type === "note") lines.push(`  ${id}[${q(`Nota: ${text}`)}]:::note`);
    else lines.push(`  ${id}[${q(text)}]`);
  }
  for (const e of flow.edges) {
    const a = ids.get(e.source);
    const b = ids.get(e.target);
    if (!a || !b) continue;
    if (e.kind === "note") lines.push(`  ${a} -.- ${b}`);
    else lines.push(`  ${a} -->${e.label ? `|${q(m(e.label))}|` : ""} ${b}`);
  }
  lines.push("  classDef note fill:#f4f4f5,stroke:#a1a1aa,stroke-dasharray:3 3", "```");
  return [esc(flow.description), lines.join("\n")].filter(Boolean).join("\n\n");
}

function sectionToMarkdown(sec: Section, sections: Section[]): string {
  const parts = [`# ${esc(sec.name)}`];
  if (sec.kind === "flow" && sec.flow) parts.push(flowToMarkdown(sec));
  else {
    for (const { block, children } of pageOrder(sec.blocks)) {
      parts.push(blockToMarkdown(block, sections));
      for (const c of children) parts.push(blockToMarkdown(c, sections));
    }
  }
  return parts.join("\n\n") + "\n";
}

export function exportSectionMarkdown(sec: Section, sections: Section[]) {
  const slug = stripAccents(sec.name).replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "seccion";
  downloadFile(`${slug}.md`, sectionToMarkdown(sec, sections), "text/markdown");
}
