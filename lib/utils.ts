import type { PaperColor, TagColor } from "./types";

const PAPER_COLORS = new Set<unknown>(["yellow", "pink", "blue", "green", "purple", "gray"]);
export const isPaperColor = (v: unknown): v is PaperColor => PAPER_COLORS.has(v);
/** El valor acaba en un estilo CSS: sólo se admite un nombre conocido o `#rrggbb`. */
export const isTagColor = (v: unknown): v is TagColor => isPaperColor(v) || (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v));

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function resolveDark(theme: "light" | "dark" | "system"): boolean {
  if (theme === "dark") return true;
  return theme === "system" && typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Nombre de archivo limpio; vacío si el texto no tiene letras ni números. */
export function slugOf(s: string): string {
  return stripAccents(s).replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
}

export function downloadFile(filename: string, content: string, mime: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function blockCount(n: number): string {
  return `${n} ${n === 1 ? "bloque" : "bloques"}`;
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function normalizeUrl(raw: string): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value) return null;
  const withProto = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withProto);
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Sólo http(s); cualquier otra cosa (javascript:, data:...) se neutraliza. */
export function safeHref(url: string): string {
  return /^https?:\/\//i.test(url) ? url : "#";
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function faviconOf(url: string): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostOf(url))}&sz=64`;
}

/** Título automático a partir de la URL: último segmento de ruta o nombre del dominio. */
export function titleFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    const segs = u.pathname.split("/").filter(Boolean);
    const pretty = (s: string) =>
      decodeURIComponent(s).replace(/[-_]+/g, " ").replace(/\.\w+$/, "").replace(/^\w/, (c) => c.toUpperCase());
    const base = host.split(".").slice(-2, -1)[0] ?? host;
    if (segs.length) return `${pretty(segs[segs.length - 1])} · ${pretty(base)}`;
    return pretty(base);
  } catch {
    return url;
  }
}

const ALLOWED_TAGS = new Set([
  "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "UL", "OL", "LI", "BR", "DIV", "P", "SPAN", "A",
  "H1", "H2", "H3", "BLOCKQUOTE", "CODE",
]);
const DROP_TAGS = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "TEMPLATE", "SVG", "MATH", "LINK", "META"]);

/** Sanitizador mínimo para el HTML de las notas (importante al importar JSON de terceros). */
export function sanitizeHtml(html: string): string {
  if (typeof window === "undefined" || !html) return "";
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const root = doc.body.firstElementChild;
  if (!root) return "";
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      const tag = child.tagName.toUpperCase();
      if (DROP_TAGS.has(tag)) {
        child.remove();
        continue;
      }
      walk(child);
      if (!ALLOWED_TAGS.has(tag)) {
        child.replaceWith(...Array.from(child.childNodes));
        continue;
      }
      for (const attr of Array.from(child.attributes)) {
        const keep =
          tag === "A" &&
          ((attr.name === "href" && /^https?:/i.test(attr.value)) ||
            // Vínculo interno [[Sección]]
            (attr.name === "data-section" && /^[\w-]{1,64}$/.test(attr.value)) ||
            (attr.name === "contenteditable" && attr.value === "false"));
        if (!keep) child.removeAttribute(attr.name);
      }
      if (tag === "A" && !child.hasAttribute("data-section")) {
        child.setAttribute("target", "_blank");
        child.setAttribute("rel", "noopener noreferrer");
      }
    }
  };
  walk(root);
  return root.innerHTML;
}
