import type { AccentColor, Block, BlockType, FlowData, FlowEdge, FlowNode, Section, Settings, TodoPriority, Workspace } from "./types";
import { uid } from "./utils";

export const WORKSPACE_VERSION = 2;

export const ACCENTS: Record<AccentColor, string> = {
  blue: "#3b82f6",
  green: "#2e9e6b",
  purple: "#a374ea",
  orange: "#f4784a",
  yellow: "#e9a923",
  indigo: "#6b6fc9",
};

export const DEFAULT_SETTINGS: Settings = {
  theme: "light",
  accent: "green",
  canvasBg: "lines",
  pillStyle: "glass",
  pillPosition: "top",
  pillMode: "expanded",
  pillAutoHide: false,
  pillExpandOnHover: false,
  snapToGrid: true,
  gridSize: 20,
  fontScale: "md",
  glassOpacity: 55,
  glassBlur: 24,
};

export const BLOCK_SIZES: Record<BlockType, { w: number; h: number }> = {
  heading: { w: 420, h: 60 },
  note: { w: 280, h: 220 },
  links: { w: 340, h: 300 },
  todo: { w: 360, h: 260 },
  group: { w: 560, h: 340 },
  database: { w: 680, h: 300 },
  flow: { w: 440, h: 440 },
};

export const MIN_SIZES: Record<BlockType, { w: number; h: number }> = {
  heading: { w: 120, h: 40 },
  note: { w: 160, h: 100 },
  links: { w: 220, h: 120 },
  todo: { w: 200, h: 120 },
  group: { w: 200, h: 140 },
  database: { w: 360, h: 180 },
  flow: { w: 240, h: 200 },
};

export function createBlock(type: BlockType, x: number, y: number, z = 1): Block {
  const { w, h } = BLOCK_SIZES[type];
  const base = { id: uid(), x, y, w, h, z, parentId: null };
  switch (type) {
    case "heading":
      return { ...base, type, data: { text: "", level: 1 } };
    case "note":
      return { ...base, type, data: { title: "Nota", html: "", color: "yellow", variant: "postit" } };
    case "links":
      return { ...base, type, data: { title: "Enlaces rápidos", items: [] } };
    case "todo":
      return { ...base, type, data: { title: "Tareas", items: [] } };
    case "group":
      return { ...base, type, data: { title: "Grupo", color: "blue" } };
    case "flow":
      return { ...base, type, data: { title: "Flujo", sectionId: "" } };
    case "database":
      return {
        ...base,
        type,
        data: {
          title: "Registros",
          view: "table",
          rows: [{ id: uid(), title: "", status: "todo", tag: "", color: "blue", url: "", note: "" }],
        },
      };
  }
}

const link = (title: string, url: string) => ({ id: uid(), title, url });
const task = (text: string, done = false, priority?: TodoPriority) => ({ id: uid(), text, done, ...(priority ? { priority } : {}) });

export function createDefaultWorkspace(): Workspace {
  const clientsGroup = uid();
  const clientsId = uid();
  const flows = createSampleFlowSection();
  const sectionLink = (id: string, name: string) => `<a data-section="${id}" contenteditable="false">${name}</a>`;
  const sections: Section[] = [
    {
      id: uid(),
      name: "Home",
      icon: "House",
      blocks: [
        {
          id: uid(), type: "links", x: 140, y: 180, w: 340, h: 320, z: 1, parentId: null,
          data: {
            title: "Enlaces rápidos",
            items: [
              link("Design System", "https://www.figma.com"),
              link("Portal de clientes", "https://www.notion.so"),
              link("Marketing Drive", "https://drive.google.com"),
              link("Repositorio GitHub", "https://github.com"),
              link("Roadmap de producto", "https://linear.app"),
            ],
          },
        },
        {
          id: uid(), type: "note", x: 920, y: 180, w: 320, h: 260, z: 2, parentId: null,
          data: {
            title: "Notas",
            color: "yellow",
            variant: "postit",
            html:
              `Revisar ${sectionLink(clientsId, "Clientes")} y validar ${sectionLink(flows.id, "Flujos")} con el equipo.<br><b>Prioridades Q4</b><ul><li>Finalizar el onboarding de clientes</li><li>Sincronizar con el equipo dev</li><li>Revisar design tokens v2.0</li></ul>`,
          },
        },
        {
          id: uid(), type: "todo", x: 520, y: 180, w: 360, h: 260, z: 3, parentId: null,
          data: {
            title: "Tareas",
            items: [
              task("Revisar feedback de clientes", true),
              task("Desplegar v1.2 modular", true),
              task("Agendar kickoff con diseño", false, "high"),
              task("Actualizar cronograma", false, "medium"),
            ],
          },
        },
        {
          id: uid(), type: "flow", x: 520, y: 480, w: 440, h: 440, z: 4, parentId: null,
          data: { title: "Flujo de registro", sectionId: flows.id },
        },
      ],
    },
    {
      id: clientsId,
      name: "Clientes",
      icon: "Users",
      blocks: [
        { id: clientsGroup, type: "group", x: 140, y: 180, w: 640, h: 320, z: 1, parentId: null, data: { title: "Clientes activos", color: "blue" } },
        {
          id: uid(), type: "note", x: 160, y: 240, w: 280, h: 220, z: 2, parentId: clientsGroup,
          data: { title: "Acme Corp", color: "gray", variant: "card", html: "Contacto: Laura M.<br>Renovación en <b>marzo</b>.<ul><li>Enviar propuesta</li><li>Demo del módulo nuevo</li></ul>" },
        },
        {
          id: uid(), type: "note", x: 480, y: 240, w: 280, h: 220, z: 3, parentId: clientsGroup,
          data: { title: "Globex", color: "green", variant: "postit", html: "Llamada semanal los <b>jueves</b>.<br>Pendiente: facturación Q4." },
        },
        {
          id: uid(), type: "links", x: 840, y: 180, w: 300, h: 200, z: 4, parentId: null,
          data: { title: "Portales", items: [link("CRM", "https://www.hubspot.com"), link("Facturación", "https://stripe.com")] },
        },
      ],
    },
    flows,
    {
      id: uid(),
      name: "Proyectos",
      icon: "Briefcase",
      blocks: [
        { id: uid(), type: "heading", x: 140, y: 170, w: 460, h: 60, z: 1, parentId: null, data: { text: "Roadmap 2027", level: 2 } },
        {
          id: uid(), type: "todo", x: 140, y: 250, w: 340, h: 240, z: 2, parentId: null,
          data: { title: "Sprint actual", items: [task("Diseñar lienzo libre", true), task("Píldora flotante"), task("Exportar a JSON")] },
        },
        {
          id: uid(), type: "note", x: 540, y: 260, w: 280, h: 200, z: 3, parentId: null,
          data: { title: "Idea", color: "pink", variant: "postit", html: "Plantillas de lienzo reutilizables para cada nuevo cliente." },
        },
        {
          id: uid(), type: "database", x: 140, y: 540, w: 700, h: 280, z: 4, parentId: null,
          data: {
            title: "Proyectos activos",
            view: "table",
            rows: [
              { id: uid(), title: "Rediseño web Acme", status: "doing", tag: "Diseño", color: "purple", url: "https://www.figma.com", note: "Entrega v2 el viernes" },
              { id: uid(), title: "App móvil Globex", status: "todo", tag: "Dev", color: "blue", url: "https://github.com", note: "Esperando API" },
              { id: uid(), title: "Auditoría SEO", status: "done", tag: "Marketing", color: "green", url: "", note: "Informe enviado" },
            ],
          },
        },
      ],
    },
  ];
  return { version: WORKSPACE_VERSION, sections, activeSectionId: sections[0].id, settings: { ...DEFAULT_SETTINGS } };
}

export function createEmptyFlow(): FlowData {
  return {
    description: "Describe el proceso que representa este diagrama",
    showTech: true,
    nodes: [
      { id: uid(), type: "terminal", position: { x: 0, y: 0 }, data: { label: "Inicio", variant: "start" } },
    ],
    edges: [],
  };
}

function createSampleFlow(): FlowData {
  const n = (type: FlowNode["type"], x: number, y: number, data: FlowNode["data"]): FlowNode => ({ id: uid(), type, position: { x, y }, data });
  const start = n("terminal", 300, 0, { label: "Inicio: Usuario entra", variant: "start" });
  const auth = n("action", 270, 100, { label: "Validar sesión (Auth)", subtitle: "Verificar token JWT / Cookie", icon: "FileText" });
  const active = n("decision", 290, 215, { label: "¿Cuenta activa?" });
  const dash = n("action", 680, 235, { label: "Mostrar Dashboard", subtitle: "Redirigir a vista principal", icon: "LayoutGrid" });
  const signup = n("action", 270, 390, { label: "Crear cuenta", subtitle: "Formulario de registro y onboarding", icon: "Users" });
  const pay = n("action", 450, 520, { label: "Confirmar pago (API)", subtitle: "Pasarela Stripe / Webhook de suscripción", icon: "CreditCard" });
  const end = n("terminal", 485, 650, { label: "Fin: Acceso listo", subtitle: "Dashboard habilitado", variant: "end" });
  const note = n("note", 820, 600, { label: "Si falla el pago, reintentar 3 veces o redirigir a fallback" });
  const e = (a: FlowNode, b: FlowNode, label?: string, kind: FlowEdge["kind"] = "flow"): FlowEdge => ({ id: uid(), source: a.id, target: b.id, label, kind });
  return {
    description: "Diagrama del proceso de onboarding y checkout",
    showTech: true,
    nodes: [start, auth, active, dash, signup, pay, end, note],
    edges: [
      e(start, auth),
      e(auth, active),
      e(active, dash, "Sí"),
      e(active, signup, "No"),
      e(signup, pay),
      e(dash, pay),
      e(pay, end),
      e(pay, note, undefined, "note"),
    ],
  };
}

export function createSampleFlowSection(): Section {
  return { id: uid(), name: "Flujos", icon: "Workflow", kind: "flow", blocks: [], flow: createSampleFlow() };
}
