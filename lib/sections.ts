import type { Block, Section } from "./types";
import { uid } from "./utils";

// Con `template` se conserva la estructura pero no el contenido: tareas sin marcar y tablas vacías.
export function cloneSection(sec: Section, opts: { template?: boolean } = {}): Section {
  const idMap = new Map<string, string>();
  sec.blocks.forEach((b) => idMap.set(b.id, uid()));
  const blocks = sec.blocks.map((b) => {
    const copy = structuredClone(b) as Block;
    copy.id = idMap.get(b.id)!;
    copy.parentId = b.parentId ? idMap.get(b.parentId) ?? null : null;
    if (copy.type === "links") copy.data.items = copy.data.items.map((it) => ({ ...it, id: uid() }));
    if (copy.type === "todo") {
      copy.data.items = copy.data.items.map((it) => ({ ...it, id: uid(), done: opts.template ? false : it.done }));
    }
    if (copy.type === "database") {
      copy.data.rows = opts.template ? [] : copy.data.rows.map((r) => ({ ...r, id: uid() }));
    }
    return copy;
  });
  return {
    ...sec,
    id: uid(),
    name: opts.template ? `${sec.name} · nueva` : `${sec.name} (copia)`,
    blocks,
    locked: false,
    ...(sec.flow ? { flow: structuredClone(sec.flow) } : {}),
  };
}

// Orden de lectura (y, luego x); los hijos de cada grupo van dentro de él.
export function pageOrder(blocks: Block[]): { block: Block; children: Block[] }[] {
  const byPos = (a: Block, b: Block) => a.y - b.y || a.x - b.x;
  const ids = new Set(blocks.map((b) => b.id));
  const top = blocks.filter((b) => !b.parentId || !ids.has(b.parentId)).sort(byPos);
  return top.map((block) => ({
    block,
    children: block.type === "group" ? blocks.filter((c) => c.parentId === block.id).sort(byPos) : [],
  }));
}
