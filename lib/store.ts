"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { BLOCK_SIZES, createBlock, createDefaultWorkspace, createEmptyFlow, createSampleFlowSection, DEFAULT_SETTINGS, WORKSPACE_VERSION } from "./defaults";
import { ICONS } from "./icons";
import type { Block, BlockType, FlowData, FlowEdge, FlowNode, Section, SectionKind, Settings, Workspace } from "./types";
import { cloneSection } from "./sections";
import { isTagColor, downloadFile, uid } from "./utils";

export const STORAGE_KEY = "lumenotes:workspace";

interface State extends Workspace {
  // Ajustes sin guardar mientras el modal de Configuración está abierto.
  preview: Settings | null;
  // Sube al importar o restablecer: las vistas con estado local (Flujos) se remontan con los datos nuevos.
  epoch: number;
  selectedId: string | null;
  lastAddedId: string | null;
  pendingTitleFocus: boolean;

  setActiveSection: (id: string) => void;
  addSection: (kind?: SectionKind) => string;
  updateFlow: (id: string, patch: Partial<FlowData>) => void;
  updateSection: (id: string, patch: Partial<Pick<Section, "name" | "icon" | "viewMode" | "locked">>) => void;
  duplicateSectionAsTemplate: (id: string) => void;
  shiftBlocksAfter: (anchorId: string, dy: number) => void;
  replaceSections: (sections: Section[]) => void;

  addBlock: (type: BlockType, x: number, y: number) => string;
  updateBlockData: (id: string, patch: Record<string, unknown>) => void;
  moveBlock: (id: string, x: number, y: number) => void;
  resizeBlock: (id: string, x: number, y: number, w: number, h: number) => void;
  commitDrop: (id: string) => void;
  removeBlock: (id: string) => void;
  duplicateBlock: (id: string) => void;
  bringToFront: (id: string) => void;
  select: (id: string | null) => void;

  setSettings: (patch: Partial<Settings>) => void;
  setPreview: (s: Settings | null) => void;
  importWorkspace: (ws: Workspace) => void;
  resetWorkspace: () => void;
  clearTitleFocus: () => void;
}

type Draft = Pick<State, "sections" | "activeSectionId">;

function withBlocks(s: Draft, fn: (blocks: Block[]) => Block[]): Pick<State, "sections"> {
  return { sections: s.sections.map((sec) => (sec.id === s.activeSectionId ? { ...sec, blocks: fn(sec.blocks) } : sec)) };
}

function activeBlocks(s: Draft): Block[] {
  return s.sections.find((x) => x.id === s.activeSectionId)?.blocks ?? [];
}

function maxZ(blocks: Block[]) {
  return blocks.reduce((m, b) => Math.max(m, b.z), 0);
}

// Validación compartida por la importación y la rehidratación: debe ir antes del store,
// porque persist llama a merge de forma síncrona al crearlo.
const BLOCK_TYPES = new Set(["heading", "note", "links", "todo", "group", "database", "flow"]);
export const FLOW_NODE_TYPES = new Set(["terminal", "action", "decision", "note"]);

type Obj = Record<string, unknown>;
export const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);

// Cada campo conserva el valor importado sólo si es del mismo tipo que el valor por defecto.
function sameShape<T extends object>(defaults: T, raw: unknown): T {
  const src = isObj(raw) ? raw : {};
  const out = { ...defaults } as Obj;
  for (const [k, d] of Object.entries(defaults)) {
    const v = src[k];
    if (v !== undefined && typeof v === typeof d && !Array.isArray(v) && (typeof v !== "number" || Number.isFinite(v))) out[k] = v;
  }
  return out as T;
}

const listOf = <T extends object>(raw: unknown, template: T): T[] =>
  Array.isArray(raw) ? raw.filter((x) => isObj(x) && typeof x.id === "string").map((x) => sameShape(template, x)) : [];

function parseBlockData(type: BlockType, raw: unknown): Block["data"] {
  const data = sameShape(createBlock(type, 0, 0).data, raw) as unknown as Obj;
  const src = isObj(raw) ? raw : {};
  if (type === "links") data.items = listOf(src.items, { id: "", url: "", title: "" });
  if (type === "todo") {
    data.items = listOf(src.items, { id: "", text: "", done: false, priority: "" }).map(({ priority, ...it }) =>
      priority === "high" || priority === "medium" ? { ...it, priority } : it,
    );
  }
  if (type === "database") {
    data.rows = listOf(src.rows, { id: "", title: "", status: "todo", tag: "", color: "blue", url: "", note: "" }).map((r) =>
      isTagColor(r.color) ? r : { ...r, color: "blue" },
    );
  }
  return data as unknown as Block["data"];
}

export function parseFlowNode(n: unknown): FlowNode | null {
  if (!isObj(n) || typeof n.id !== "string" || !FLOW_NODE_TYPES.has(n.type as string) || !isObj(n.position) || !isObj(n.data)) return null;
  const d = n.data;
  return {
    ...(n as unknown as FlowNode),
    position: { x: num(n.position.x, 0), y: num(n.position.y, 0) },
    data: {
      ...d,
      label: typeof d.label === "string" ? d.label : "",
      subtitle: typeof d.subtitle === "string" ? d.subtitle : undefined,
      icon: typeof d.icon === "string" ? d.icon : undefined,
      variant: d.variant === "start" || d.variant === "end" ? d.variant : undefined,
    },
  };
}

function parseFlowEdge(e: unknown): FlowEdge | null {
  if (!isObj(e) || typeof e.id !== "string" || typeof e.source !== "string" || typeof e.target !== "string") return null;
  return {
    ...(e as unknown as FlowEdge),
    label: typeof e.label === "string" ? e.label : undefined,
    kind: e.kind === "note" || e.kind === "dashed" || e.kind === "flow" ? e.kind : undefined,
  };
}

export function parseWorkspace(raw: unknown): Workspace | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.sections) || r.sections.length === 0) return null;
  const sections: Section[] = [];
  for (const s of r.sections as Record<string, unknown>[]) {
    if (!s || typeof s.id !== "string" || typeof s.name !== "string" || !Array.isArray(s.blocks)) return null;
    const blocks = (s.blocks as Record<string, unknown>[])
      .filter((b) => isObj(b) && typeof b.id === "string" && BLOCK_TYPES.has(b.type as string) && isObj(b.data))
      .map((b) => ({
        id: b.id,
        type: b.type,
        x: num(b.x, 0), y: num(b.y, 0), w: num(b.w, 200), h: num(b.h, 120), z: num(b.z, 1),
        parentId: typeof b.parentId === "string" ? b.parentId : null,
        data: parseBlockData(b.type as BlockType, b.data),
      })) as Block[];
    const f = s.flow as Partial<FlowData> | undefined;
    const isFlow = s.kind === "flow" && !!f && Array.isArray(f.nodes) && Array.isArray(f.edges);
    sections.push({
      id: s.id,
      name: s.name,
      icon: typeof s.icon === "string" && Object.hasOwn(ICONS, s.icon) ? s.icon : "FileText",
      kind: isFlow ? "flow" : "canvas",
      blocks,
      viewMode: s.viewMode === "page" ? "page" : "canvas",
      locked: s.locked === true,
      ...(isFlow
        ? {
            flow: {
              description: typeof f.description === "string" ? f.description : "",
              showTech: f.showTech !== false,
              nodes: f.nodes!.map(parseFlowNode).filter((n): n is FlowNode => n !== null),
              edges: f.edges!.map(parseFlowEdge).filter((e): e is FlowEdge => e !== null),
            },
          }
        : {}),
    });
  }
  const activeSectionId =
    typeof r.activeSectionId === "string" && sections.some((s) => s.id === r.activeSectionId) ? r.activeSectionId : sections[0].id;
  const settings = sameShape(DEFAULT_SETTINGS, r.settings);
  return { version: WORKSPACE_VERSION, sections, activeSectionId, settings };
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...createDefaultWorkspace(),
      preview: null,
      epoch: 0,
      selectedId: null,
      lastAddedId: null,
      pendingTitleFocus: false,

      setActiveSection: (id) => set({ activeSectionId: id, selectedId: null }),

      addSection: (kind = "canvas") => {
        const id = uid();
        const section: Section =
          kind === "flow"
            ? { id, name: "Nuevo flujo", icon: "Workflow", kind, blocks: [], flow: createEmptyFlow() }
            : { id, name: "Nueva sección", icon: "FileText", kind, blocks: [] };
        set((s) => ({
          sections: [...s.sections, section],
          activeSectionId: id,
          selectedId: null,
          pendingTitleFocus: true,
        }));
        return id;
      },

      updateSection: (id, patch) =>
        set((s) => ({ sections: s.sections.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),

      updateFlow: (id, patch) =>
        set((s) => ({
          sections: s.sections.map((x) => (x.id === id && x.flow ? { ...x, flow: { ...x.flow, ...patch } } : x)),
        })),

      duplicateSectionAsTemplate: (id) =>
        set((s) => {
          const i = s.sections.findIndex((x) => x.id === id);
          if (i < 0) return {};
          const copy = cloneSection(s.sections[i], { template: true });
          const sections = [...s.sections];
          sections.splice(i + 1, 0, copy);
          return { sections, activeSectionId: copy.id, selectedId: null, pendingTitleFocus: true };
        }),

      shiftBlocksAfter: (anchorId, dy) =>
        set((s) =>
          withBlocks(s, (blocks) => {
            const a = blocks.find((b) => b.id === anchorId);
            if (!a) return blocks;
            return blocks.map((b) =>
              b.id !== a.id && (b.y > a.y || (b.y === a.y && b.x > a.x)) ? { ...b, y: b.y + dy } : b,
            );
          }),
        ),

      replaceSections: (sections) =>
        set((s) => ({
          sections,
          activeSectionId: sections.some((x) => x.id === s.activeSectionId) ? s.activeSectionId : sections[0].id,
          selectedId: null,
        })),

      addBlock: (type, x, y) => {
        const s = get();
        const block = createBlock(type, Math.max(0, x), Math.max(0, y), maxZ(activeBlocks(s)) + 1);
        if (block.type === "flow") {
          const flow = s.sections.find((x) => x.kind === "flow");
          if (flow) block.data = { title: flow.name, sectionId: flow.id };
        }
        set({ ...withBlocks(s, (b) => [...b, block]), selectedId: block.id, lastAddedId: block.id });
        get().commitDrop(block.id);
        return block.id;
      },

      updateBlockData: (id, patch) =>
        set((s) =>
          withBlocks(s, (blocks) =>
            blocks.map((b) => (b.id === id ? ({ ...b, data: { ...b.data, ...patch } } as Block) : b)),
          ),
        ),

      moveBlock: (id, x, y) =>
        set((s) =>
          withBlocks(s, (blocks) => {
            const target = blocks.find((b) => b.id === id);
            if (!target) return blocks;
            const dx = x - target.x;
            const dy = y - target.y;
            if (!dx && !dy) return blocks;
            return blocks.map((b) => {
              if (b.id === id) return { ...b, x, y };
              // Mover un grupo arrastra a sus hijos.
              if (target.type === "group" && b.parentId === id) return { ...b, x: Math.max(0, b.x + dx), y: Math.max(0, b.y + dy) };
              return b;
            });
          }),
        ),

      resizeBlock: (id, x, y, w, h) =>
        set((s) => withBlocks(s, (blocks) => blocks.map((b) => (b.id === id ? { ...b, x, y, w, h } : b)))),

      // Al soltar un bloque, se asigna al grupo que contiene su centro (o se libera).
      commitDrop: (id) =>
        set((s) =>
          withBlocks(s, (blocks) => {
            const block = blocks.find((b) => b.id === id);
            if (!block || block.type === "group") return blocks;
            const cx = block.x + block.w / 2;
            const cy = block.y + block.h / 2;
            const container = blocks
              .filter((g) => g.type === "group" && cx >= g.x && cx <= g.x + g.w && cy >= g.y && cy <= g.y + g.h)
              .sort((a, b) => b.z - a.z)[0];
            const parentId = container?.id ?? null;
            if (parentId === block.parentId) return blocks;
            return blocks.map((b) => (b.id === id ? { ...b, parentId } : b));
          }),
        ),

      removeBlock: (id) =>
        set((s) => ({
          ...withBlocks(s, (blocks) =>
            blocks.filter((b) => b.id !== id).map((b) => (b.parentId === id ? { ...b, parentId: null } : b)),
          ),
          selectedId: s.selectedId === id ? null : s.selectedId,
        })),

      duplicateBlock: (id) => {
        const s = get();
        const blocks = activeBlocks(s);
        const src = blocks.find((b) => b.id === id);
        if (!src) return;
        const copy = structuredClone(src) as Block;
        copy.id = uid();
        copy.x += 24;
        copy.y += 24;
        copy.z = maxZ(blocks) + 1;
        if (copy.type === "links" || copy.type === "todo") {
          copy.data.items = copy.data.items.map((it: { id: string }) => ({ ...it, id: uid() })) as never;
        }
        set({ ...withBlocks(s, (b) => [...b, copy]), selectedId: copy.id });
      },

      bringToFront: (id) =>
        set((s) => {
          const blocks = activeBlocks(s);
          const top = maxZ(blocks);
          const b = blocks.find((x) => x.id === id);
          if (!b || (b.z === top && blocks.filter((x) => x.z === top).length === 1)) return {};
          return withBlocks(s, (bs) => bs.map((x) => (x.id === id ? { ...x, z: top + 1 } : x)));
        }),

      select: (id) => set({ selectedId: id }),

      setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      setPreview: (preview) => set({ preview }),

      importWorkspace: (ws) =>
        set((s) => ({ sections: ws.sections, activeSectionId: ws.activeSectionId, settings: ws.settings, selectedId: null, preview: null, epoch: s.epoch + 1 })),

      resetWorkspace: () => set((s) => ({ ...createDefaultWorkspace(), selectedId: null, preview: null, epoch: s.epoch + 1 })),

      clearTitleFocus: () => set({ pendingTitleFocus: false }),
    }),
    {
      name: STORAGE_KEY,
      version: WORKSPACE_VERSION,
      // Para migrar a una base de datos basta con cambiar este storage por uno asíncrono.
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ version: WORKSPACE_VERSION, sections: s.sections, activeSectionId: s.activeSectionId, settings: s.settings }),
      // v1 → v2: añade la sección de Flujos de ejemplo a espacios existentes.
      migrate: (persisted, version) => {
        const p = persisted as Partial<Workspace>;
        if (version < 2 && p?.sections && !p.sections.some((x) => x.kind === "flow")) {
          const i = Math.min(2, p.sections.length);
          p.sections = [...p.sections.slice(0, i), createSampleFlowSection(), ...p.sections.slice(i)];
        }
        return p as never;
      },
      // Lo guardado pasa por la misma validación que una importación; si no es válido se ignora.
      merge: (persisted, current) => {
        const ws = parseWorkspace(persisted);
        if (!ws) return current;
        return { ...current, sections: ws.sections, activeSectionId: ws.activeSectionId, settings: ws.settings };
      },
    },
  ),
);

export const useSettings = () => useStore((s) => s.preview ?? s.settings);

export const useActiveSection = () =>
  useStore((s) => s.sections.find((x) => x.id === s.activeSectionId) ?? s.sections[0]);

// Lo registra el Canvas para poder insertar bloques en el centro visible.
export const canvasViewport: { el: HTMLDivElement | null } = { el: null };

// Zoom del lienzo: sólo de la sesión, fuera del estado persistido.
export const useCanvasZoom = create<{ zoom: number }>()(() => ({ zoom: 1 }));

export function addBlockAtViewportCenter(type: BlockType) {
  const st = useStore.getState();
  const section = st.sections.find((x) => x.id === st.activeSectionId);
  if (section?.viewMode === "page") return insertBlockInPage(type);
  const el = canvasViewport.el;
  const { zoom } = useCanvasZoom.getState();
  const x = el ? (el.scrollLeft + el.clientWidth / 2) / zoom - 150 : 200;
  const y = el ? (el.scrollTop + el.clientHeight / 2) / zoom - 100 : 200;
  const g = st.settings.snapToGrid ? st.settings.gridSize : 1;
  return st.addBlock(type, Math.round(x / g) * g, Math.round(y / g) * g);
}

export function insertBlockInPage(type: BlockType) {
  const st = useStore.getState();
  const section = st.sections.find((x) => x.id === st.activeSectionId);
  const blocks = section?.blocks ?? [];
  const anchor = blocks.find((b) => b.id === st.selectedId && b.type !== "group");
  const h = BLOCK_SIZES[type].h;
  if (anchor) {
    st.shiftBlocksAfter(anchor.id, h + 40);
    return st.addBlock(type, anchor.x, anchor.y + anchor.h + 20);
  }
  const bottom = Math.max(140, ...blocks.map((b) => b.y + b.h));
  return st.addBlock(type, 140, bottom + 40);
}

export function exportWorkspace() {
  const { sections, activeSectionId, settings } = useStore.getState();
  const data: Workspace & { app: string; exportedAt: string } = {
    app: "lumenotes",
    exportedAt: new Date().toISOString(),
    version: WORKSPACE_VERSION,
    sections,
    activeSectionId,
    settings,
  };
  downloadFile(`lumenotes-backup-${data.exportedAt.slice(0, 10)}.json`, JSON.stringify(data, null, 2), "application/json");
}
