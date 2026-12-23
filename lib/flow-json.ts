import { FLOW_NODE_TYPES, isObj, parseFlowNode } from "./store";
import type { FlowEdge, FlowNode, Section } from "./types";
import { downloadFile, slugOf, uid } from "./utils";

export const FLOW_FILE_VERSION = 1;
const MAX_BYTES = 5 * 1024 * 1024;

export interface FlowViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface FlowSnapshot {
  nodes: FlowNode[];
  edges: FlowEdge[];
  showTech: boolean;
  viewport: FlowViewport;
}

/** Lado por el que sale y entra cada conexión tal y como se dibuja en este momento. */
export type EdgeSides = Record<string, { sourceHandle: string; targetHandle: string }>;

// El editor abierto guarda en su propio estado los cambios más recientes, el zoom y el paneo:
// se registra aquí para que el menú de la barra superior pueda leerlos y reemplazarlos.
export interface FlowEditorApi {
  sectionId: string;
  snapshot: () => FlowSnapshot & { sides: EdgeSides };
  /** Reemplaza el diagrama y lo guarda al momento. Sin `viewport`, ajusta la vista al contenido. */
  replace: (next: Omit<FlowSnapshot, "viewport"> & { viewport?: FlowViewport }) => void;
}
export const flowEditor: { api: FlowEditorApi | null } = { api: null };

export function exportFlowJson(section: Section, api: FlowEditorApi) {
  const { nodes, edges, showTech, viewport, sides } = api.snapshot();
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  const file = {
    app: "lumenotes",
    kind: "flow",
    version: FLOW_FILE_VERSION,
    exportedAt: now.toISOString(),
    title: section.name,
    subtitle: section.flow?.description ?? "",
    showTech,
    nodes,
    // Mismo formato que React Flow. El trazo sale de `data.kind` (continuo o punteado) y de la etiqueta.
    edges: edges.map(({ id, source, target, label, kind }) => ({
      id, source, target, ...sides[id], label: label ?? "", type: "smart", data: { kind: kind ?? "flow" },
    })),
    viewport,
  };
  downloadFile(`${slugOf(section.name) || "flujo"}-${day}.json`, JSON.stringify(file, null, 2), "application/json");
}

/** Error con un mensaje pensado para mostrarse tal cual. */
export class FlowFileError extends Error {}
const fail = (msg: string): never => {
  throw new FlowFileError(msg);
};

const isId = (v: unknown): v is string => typeof v === "string" && v !== "";
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function parseViewport(v: unknown): FlowViewport | undefined {
  return isObj(v) && isNum(v.x) && isNum(v.y) && isNum(v.zoom) && v.zoom > 0 ? { x: v.x, y: v.y, zoom: v.zoom } : undefined;
}

/** Valida el archivo completo antes de tocar nada: o se importa entero o se rechaza con el motivo. */
export async function readFlowFile(file: File) {
  if (file.size > MAX_BYTES) fail("El archivo supera los 5 MB.");
  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    fail("El archivo no es un JSON válido o está dañado.");
  }
  if (!isObj(raw)) return fail("El archivo no contiene un diagrama de flujo.");
  if (Array.isArray(raw.sections)) fail("Es una copia de todo el espacio. Impórtala desde Configuración → Datos.");
  if (!Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) return fail("Faltan las listas «nodes» y «edges» del diagrama.");
  if (isNum(raw.version) && raw.version > FLOW_FILE_VERSION) fail("El archivo se creó con una versión más reciente de LumeNotes.");

  const types = new Map<string, FlowNode["type"]>();
  const nodes = raw.nodes.map((n: unknown, i): FlowNode => {
    const at = `El nodo ${i + 1}`;
    if (!isObj(n) || !isId(n.id)) return fail(`${at} no tiene un «id» válido.`);
    if (!FLOW_NODE_TYPES.has(n.type as string)) fail(`${at} tiene un tipo que LumeNotes no reconoce.`);
    if (!isObj(n.position) || !isNum(n.position.x) || !isNum(n.position.y)) fail(`${at} no tiene una posición (x, y) válida.`);
    if (types.has(n.id)) fail(`${at} repite el «id» de otro nodo.`);
    // Sólo los campos propios: atributos de React Flow como `parentId` o `style` podrían romper el lienzo.
    const { id, type, position, data } = parseFlowNode({ ...n, data: isObj(n.data) ? n.data : {} })!;
    types.set(id, type);
    return { id, type, position, data };
  });

  const seen = new Set<string>();
  const edges = raw.edges.map((e: unknown, i): FlowEdge => {
    const at = `La conexión ${i + 1}`;
    if (!isObj(e) || !isId(e.source) || !isId(e.target)) return fail(`${at} no indica su origen y destino.`);
    const from = types.get(e.source);
    const to = types.get(e.target);
    if (!from || !to) return fail(`${at} apunta a un nodo que no existe.`);
    const id = isId(e.id) && !seen.has(e.id) ? e.id : uid();
    seen.add(id);
    const kind = isObj(e.data) ? e.data.kind : e.kind;
    return {
      id,
      source: e.source,
      target: e.target,
      ...(typeof e.label === "string" && e.label ? { label: e.label } : {}),
      kind: kind === "note" || kind === "flow" ? kind : from === "note" || to === "note" ? "note" : "flow",
    };
  });

  return {
    nodes,
    edges,
    showTech: typeof raw.showTech === "boolean" ? raw.showTech : undefined,
    viewport: parseViewport(raw.viewport),
  };
}
