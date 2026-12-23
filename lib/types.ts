// Modelo de datos del espacio de trabajo.
// Todo es JSON plano y serializable: el mismo shape sirve para localStorage,
// export/import y una futura base de datos (sections -> tabla, blocks -> tabla con sectionId).

export type BlockType = "heading" | "note" | "links" | "todo" | "group" | "database" | "flow";
export type PaperColor = "yellow" | "pink" | "blue" | "green" | "purple" | "gray";
/** Color de etiqueta: uno con nombre o cualquier tono `#rrggbb`. */
export type TagColor = PaperColor | `#${string}`;

export interface LinkItem {
  id: string;
  url: string;
  title: string;
}

export type TodoPriority = "high" | "medium";

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  /** Ausente = sin prioridad (compatible con los datos guardados antes de existir). */
  priority?: TodoPriority;
}

export interface HeadingData {
  text: string;
  level: 1 | 2 | 3;
}

export interface NoteData {
  title: string;
  html: string;
  color: PaperColor;
  variant: "postit" | "card";
}

export interface LinksData {
  title: string;
  items: LinkItem[];
}

export interface TodoData {
  title: string;
  items: TodoItem[];
}

export type DbStatus = "todo" | "doing" | "done";

export interface DbRow {
  id: string;
  title: string;
  status: DbStatus;
  tag: string;
  color: TagColor;
  url: string;
  note: string;
}

export interface DatabaseData {
  title: string;
  view: "table" | "kanban";
  rows: DbRow[];
}

export interface GroupData {
  title: string;
  color: PaperColor;
}

/** Miniatura de una sección de flujo; el diagrama vive en esa sección. */
export interface FlowPreviewData {
  title: string;
  sectionId: string;
}

interface BlockBase {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  /** Id del grupo contenedor (si el bloque está dentro de uno). */
  parentId: string | null;
}

export type Block =
  | (BlockBase & { type: "heading"; data: HeadingData })
  | (BlockBase & { type: "note"; data: NoteData })
  | (BlockBase & { type: "links"; data: LinksData })
  | (BlockBase & { type: "todo"; data: TodoData })
  | (BlockBase & { type: "group"; data: GroupData })
  | (BlockBase & { type: "database"; data: DatabaseData })
  | (BlockBase & { type: "flow"; data: FlowPreviewData });

export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>;

export type SectionKind = "canvas" | "flow";

// ---------- Diagramas de flujo ----------
export type FlowNodeType = "terminal" | "action" | "decision" | "note";

export interface FlowNodeData {
  [key: string]: unknown;
  /** Título en lenguaje claro (lo que lee un PM). */
  label: string;
  /** Detalle técnico opcional: endpoint, evento, servicio… (vista técnica). */
  subtitle?: string;
  /** Icono Lucide (por nombre) para acciones. */
  icon?: string;
  /** Sólo para terminales. */
  variant?: "start" | "end";
}

export interface FlowNode {
  id: string;
  type: FlowNodeType;
  position: { x: number; y: number };
  data: FlowNodeData;
}

export type FlowEdgeKind = "flow" | "dashed" | "note";

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  /** "flow" = continua; "dashed" = discontinua; "note" = punteada hacia una nota técnica. */
  kind?: FlowEdgeKind;
}

export interface FlowData {
  description: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  /** Vista técnica: muestra subtítulos y notas. */
  showTech: boolean;
}

export interface Section {
  id: string;
  name: string;
  icon: string;
  /** Tipo de sección; ausente = "canvas" (compatibilidad con v1). */
  kind?: SectionKind;
  blocks: Block[];
  flow?: FlowData;
  /** Secciones de lienzo: "canvas" (libre) o "page" (documento vertical). Ausente = canvas. */
  viewMode?: "canvas" | "page";
  /** Candado de diseño: bloquea mover/redimensionar en modo lienzo. */
  locked?: boolean;
}

export type ThemeMode = "light" | "dark" | "system";
export type AccentColor = "blue" | "green" | "purple" | "orange" | "yellow" | "indigo";
export type CanvasBg = "plain" | "dots" | "lines";
export type PillStyle = "glass" | "solid" | "minimal";
export type PillPosition = "left" | "right" | "bottom" | "top";
export type PillMode = "icons" | "expanded";
export type FontScale = "sm" | "md" | "lg";

export interface Settings {
  theme: ThemeMode;
  accent: AccentColor;
  canvasBg: CanvasBg;
  pillStyle: PillStyle;
  pillPosition: PillPosition;
  pillMode: PillMode;
  pillAutoHide: boolean;
  pillExpandOnHover: boolean;
  snapToGrid: boolean;
  gridSize: number;
  fontScale: FontScale;
  /** Opacidad (0–100) y desenfoque (px) de la píldora en estilo Glass. */
  glassOpacity: number;
  glassBlur: number;
}

export interface Workspace {
  version: number;
  sections: Section[];
  activeSectionId: string;
  settings: Settings;
}
