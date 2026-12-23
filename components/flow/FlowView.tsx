"use client";

import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Background, BackgroundVariant, ConnectionMode, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState,
  useReactFlow, useViewport, type Connection, type ReactFlowInstance,
} from "@xyflow/react";
import { Cable, Code2, Eye, Maximize, Minus, Plus, X } from "lucide-react";
import { flowEditor, type EdgeSides, type FlowEditorApi, type FlowViewport } from "@/lib/flow-json";
import { getIcon } from "@/lib/icons";
import { useActiveSection, useSettings, useStore } from "@/lib/store";
import type { FlowEdge, FlowNode, FlowNodeData, FlowNodeType, Section } from "@/lib/types";
import { cx, resolveDark, uid } from "@/lib/utils";
import { Toggle } from "../settings/ui";
import { FlowUIContext } from "./context";
import { nodeTypes, type RFNode } from "./nodes";
import { ArrowMarkers, edgeTypes, routeEdge, type RFEdge } from "./SmartEdge";

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2;

const toRFEdge = (e: FlowEdge): RFEdge => ({
  id: e.id,
  source: e.source,
  target: e.target,
  type: "smart",
  label: e.label,
  data: { kind: e.kind ?? "flow" },
});

const fromRFNode = (n: RFNode): FlowNode => ({ id: n.id, type: n.type as FlowNodeType, position: n.position, data: n.data });

const fromRFEdge = (e: RFEdge): FlowEdge => ({
  id: e.id,
  source: e.source,
  target: e.target,
  ...(typeof e.label === "string" && e.label ? { label: e.label } : {}),
  kind: e.data?.kind ?? "flow",
});

export default function FlowView() {
  const section = useActiveSection();
  const epoch = useStore((s) => s.epoch);
  if (!section.flow) return null;
  return (
    <ReactFlowProvider key={`${epoch}:${section.id}`}>
      <FlowEditor section={section as Section & { flow: NonNullable<Section["flow"]> }} />
    </ReactFlowProvider>
  );
}

function FlowEditor({ section }: { section: Section & { flow: NonNullable<Section["flow"]> } }) {
  const settings = useSettings();
  const updateFlow = useStore((s) => s.updateFlow);
  const [nodes, setNodes, onNodesChange] = useNodesState<RFNode>(section.flow.nodes as RFNode[]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<RFEdge>(section.flow.edges.map(toRFEdge));
  const [showTech, setShowTech] = useState(section.flow.showTech);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [connect, setConnect] = useState<{ source: string | null } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rf = useReactFlow<RFNode, RFEdge>();

  // Debounce para no escribir en localStorage en cada frame de arrastre.
  const pendingSave = useRef<(() => void) | null>(null);
  useEffect(() => {
    const save = () => {
      pendingSave.current = null;
      updateFlow(section.id, {
        showTech,
        nodes: nodes.map(fromRFNode),
        edges: edges.map(fromRFEdge),
      });
    };
    pendingSave.current = save;
    const t = window.setTimeout(save, 250);
    return () => window.clearTimeout(t);
  }, [nodes, edges, showTech, section.id, updateFlow]);

  // Al salir de la sección se guarda lo pendiente, salvo que el espacio se haya
  // reemplazado (importar/restablecer): ahí pisaría los datos nuevos.
  useEffect(() => {
    const mountEpoch = useStore.getState().epoch;
    return () => {
      if (useStore.getState().epoch === mountEpoch) pendingSave.current?.();
    };
  }, []);

  // Exportar e importar JSON desde el menú "…". Se registra en cada render para ver el estado actual.
  const pendingView = useRef<{ viewport?: FlowViewport } | null>(null);
  useEffect(() => {
    const api: FlowEditorApi = {
      sectionId: section.id,
      snapshot: () => {
        const sides: EdgeSides = {};
        for (const e of edges) {
          const s = rf.getInternalNode(e.source);
          const t = rf.getInternalNode(e.target);
          if (!s || !t) continue;
          const { sp, tp } = routeEdge(s, t, e.data?.kind === "note");
          sides[e.id] = { sourceHandle: sp, targetHandle: tp };
        }
        return { nodes: nodes.map(fromRFNode), edges: edges.map(fromRFEdge), showTech, viewport: rf.getViewport(), sides };
      },
      replace: ({ viewport, ...next }) => {
        // Primero se guarda: si el almacenamiento falla, el diagrama en pantalla no cambia.
        updateFlow(section.id, next);
        setEditingId(null);
        setConnect(null);
        setNodes(next.nodes as RFNode[]);
        setEdges(next.edges.map(toRFEdge));
        setShowTech(next.showTech);
        pendingView.current = { viewport };
      },
    };
    flowEditor.api = api;
    return () => {
      if (flowEditor.api === api) flowEditor.api = null;
    };
  });

  // La vista se restaura cuando React Flow ya tiene los nodos nuevos.
  useEffect(() => {
    const view = pendingView.current;
    if (!view) return;
    pendingView.current = null;
    if (view.viewport) rf.setViewport({ ...view.viewport, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.viewport.zoom)) });
    else rf.fitView({ padding: "40px", maxZoom: 1 });
  }, [nodes, rf]);

  // Vista para PMs: oculta las notas y sus conectores.
  const shownNodes = useMemo(() => nodes.map((n) => (n.type === "note" ? { ...n, hidden: !showTech } : n)), [nodes, showTech]);
  // También las que llegan a una nota con otro trazo (posible en archivos importados): apuntarían a la nada.
  const shownEdges = useMemo(() => {
    const notes = new Set(nodes.filter((n) => n.type === "note").map((n) => n.id));
    return edges.map((e) => (e.data?.kind === "note" || notes.has(e.source) || notes.has(e.target) ? { ...e, hidden: !showTech } : e));
  }, [nodes, edges, showTech]);

  const makeEdge = useCallback(
    (source: string, target: string, current: RFEdge[], targetType?: string): RFEdge | null => {
      if (source === target) return null;
      if (current.some((e) => e.source === source && e.target === target)) return null;
      const src = rf.getNode(source);
      const tgtType = targetType ?? rf.getNode(target)?.type;
      const kind = src?.type === "note" || tgtType === "note" ? "note" : "flow";
      let label: string | undefined;
      // Las decisiones etiquetan automáticamente sus salidas: Sí, No…
      if (src?.type === "decision" && kind === "flow") {
        const outs = current.filter((e) => e.source === source && e.data?.kind !== "note").length;
        label = ["Sí", "No"][outs];
      }
      return toRFEdge({ id: uid(), source, target, label, kind });
    },
    [rf],
  );

  const onConnect = useCallback(
    (c: Connection) =>
      setEdges((es) => {
        const e = makeEdge(c.source, c.target, es);
        return e ? [...es, e] : es;
      }),
    [makeEdge, setEdges],
  );

  const addNode = (type: FlowNodeType, data: FlowNodeData) => {
    const id = uid();
    const selected = nodes.filter((n) => n.selected && n.type !== "note");
    let position: { x: number; y: number };
    const anchorNode = selected.length === 1 ? rf.getInternalNode(selected[0].id) : undefined;
    if (anchorNode) {
      // Con un nodo seleccionado, el nuevo se coloca a continuación y queda conectado.
      const { x, y } = anchorNode.internals.positionAbsolute;
      const w = anchorNode.measured.width ?? 240;
      const h = anchorNode.measured.height ?? 60;
      position = type === "note" ? { x: x + w + 80, y } : { x: x + w / 2 - (type === "decision" ? 115 : 120), y: y + h + 70 };
    } else {
      const r = wrapRef.current!.getBoundingClientRect();
      const c = rf.screenToFlowPosition({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      const jitter = (nodes.length % 5) * 24;
      position = { x: c.x - 120 + jitter, y: c.y - 30 + jitter };
    }
    position = findFreeSpot(position, type);
    setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), { id, type, position, data, selected: true }]);
    if (anchorNode) {
      setEdges((es) => {
        const e = makeEdge(anchorNode.id, id, es, type);
        return e ? [...es, e] : es;
      });
    }
    if (type === "note") setShowTech(true);
    setEditingId(id);
    // Si el nodo cae fuera de la vista, se desplaza el lienzo hasta él.
    const r = wrapRef.current!.getBoundingClientRect();
    const sp = rf.flowToScreenPosition(position);
    if (sp.x < r.left || sp.x + 200 > r.right || sp.y < r.top || sp.y + 60 > r.bottom) {
      rf.setCenter(position.x + 120, position.y + 30, { zoom: rf.getZoom(), duration: 350 });
    }
  };

  function findFreeSpot(p: { x: number; y: number }, type: FlowNodeType) {
    const size = type === "decision" ? { w: 230, h: 110 } : { w: 260, h: 64 };
    const rects = nodes.map((n) => {
      const i = rf.getInternalNode(n.id);
      return { x: n.position.x, y: n.position.y, w: i?.measured.width ?? 240, h: i?.measured.height ?? 60 };
    });
    const hits = (q: { x: number; y: number }) =>
      rects.some((r) => q.x < r.x + r.w + 16 && q.x + size.w + 16 > r.x && q.y < r.y + r.h + 16 && q.y + size.h + 16 > r.y);
    const q = { ...p };
    for (let i = 0; i < 40 && hits(q); i++) q.y += 24;
    return q;
  }

  const addTerminal = () => {
    const hasStart = nodes.some((n) => n.type === "terminal" && n.data.variant === "start");
    addNode("terminal", hasStart ? { label: "Fin", variant: "end" } : { label: "Inicio", variant: "start" });
  };

  useEffect(() => {
    if (!connect) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setConnect(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [connect]);

  const ui = useMemo(
    () => ({ showTech, editingId, setEditingId, connectSource: connect?.source ?? null }),
    [showTech, editingId, connect],
  );
  const grid = settings.gridSize;

  return (
    <FlowUIContext.Provider value={ui}>
      <div className="flex min-h-0 flex-1 flex-col">
        <FlowHeader
          section={section}
          left={settings.pillPosition === "left" ? 140 : 24}
          toolbar={
            <Toolbar
              connectActive={!!connect}
              showTech={showTech}
              onAction={() => addNode("action", { label: "", icon: "Zap" })}
              onDecision={() => addNode("decision", { label: "" })}
              onNote={() => addNode("note", { label: "" })}
              onTerminal={addTerminal}
              onConnect={() => setConnect((c) => (c ? null : { source: null }))}
              onToggleTech={setShowTech}
            />
          }
        />

        <div ref={wrapRef} className={cx("relative min-h-0 flex-1", connect && "flow-connecting")}>
          <ArrowMarkers />
          <ReactFlow<RFNode, RFEdge>
            className="lume-flow"
            nodes={shownNodes}
            edges={shownEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            connectionMode={ConnectionMode.Loose}
            connectionLineStyle={{ stroke: "var(--accent)", strokeWidth: 1.6, strokeDasharray: "4 3" }}
            forceColorMode={resolveDark(settings.theme) ? "dark" : "light"}
            snapToGrid={settings.snapToGrid}
            snapGrid={[grid / 2, grid / 2]}
            deleteKeyCode={["Backspace", "Delete"]}
            zoomOnDoubleClick={false}
            minZoom={MIN_ZOOM}
            maxZoom={MAX_ZOOM}
            fitView
            fitViewOptions={{ padding: "40px", maxZoom: 1 }}
            onInit={(inst: ReactFlowInstance<RFNode, RFEdge>) => inst.fitView({ padding: "40px", maxZoom: 1 })}
            onEdgeDoubleClick={(_e, edge) => setEditingId(edge.id)}
            onNodeClick={(_e, node) => {
              if (!connect) return;
              if (!connect.source) setConnect({ source: node.id });
              else {
                onConnect({ source: connect.source, target: node.id, sourceHandle: null, targetHandle: null });
                setConnect(null);
              }
            }}
            onPaneClick={() => connect && setConnect(null)}
          >
            {settings.canvasBg !== "plain" && (
              <Background
                variant={settings.canvasBg === "lines" ? BackgroundVariant.Cross : BackgroundVariant.Dots}
                gap={settings.canvasBg === "lines" ? grid * 4 : grid}
                size={settings.canvasBg === "lines" ? 12 : 1.3}
              />
            )}
          </ReactFlow>

          {connect && (
            <div className="anim-pop absolute left-1/2 top-4 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-accent/40 bg-surface px-4 py-2 text-[13px] shadow-[var(--shadow)]">
              <Cable size={14} className="text-accent" />
              {connect.source ? "Ahora haz clic en el nodo de destino" : "Haz clic en el nodo de origen"}
              <button type="button" onClick={() => setConnect(null)} className="ml-1 text-muted hover:text-fg" aria-label="Cancelar">
                <X size={14} />
              </button>
            </div>
          )}

          {nodes.length <= 1 && (
            <p className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 text-[12.5px] text-muted">
              Arrastra desde los puntos de un nodo para conectarlo · Doble clic para editar textos · Supr elimina
            </p>
          )}
        </div>
      </div>
    </FlowUIContext.Provider>
  );
}

function FlowHeader({ section, left, toolbar }: { section: Section & { flow: NonNullable<Section["flow"]> }; left: number; toolbar: React.ReactNode }) {
  const updateSection = useStore((s) => s.updateSection);
  const updateFlow = useStore((s) => s.updateFlow);
  const pendingTitleFocus = useStore((s) => s.pendingTitleFocus);
  const titleRef = useRef<HTMLInputElement>(null);
  const Icon = getIcon(section.icon);

  useEffect(() => {
    if (pendingTitleFocus && titleRef.current) {
      titleRef.current.focus();
      titleRef.current.select();
      useStore.getState().clearTitleFocus();
    }
  }, [pendingTitleFocus]);

  return (
    <div className="anim-fade-up flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-line pb-4 pt-1 pr-6" style={{ paddingLeft: left }}>
      <div className="flex min-w-0 items-center gap-4">
        <span className="block-head head-flow grid size-12 shrink-0 place-items-center rounded-xl">
          <Icon size={22} strokeWidth={1.7} />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-3">
          <input
            ref={titleRef}
            value={section.name}
            onChange={(e) => updateSection(section.id, { name: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            placeholder="Sin título"
            className="min-w-0 bg-transparent text-[1.7rem] font-bold leading-tight tracking-tight outline-none [field-sizing:content]"
          />
          <span className="shrink-0 rounded-lg bg-fg/[0.08] px-2.5 py-1 text-[12.5px] font-medium text-muted">Mi Espacio</span>
          </div>
          <input
            value={section.flow.description}
            onChange={(e) => updateFlow(section.id, { description: e.target.value })}
            placeholder="Añade una descripción"
            className="w-[min(46vw,340px)] text-ellipsis bg-transparent text-[13.5px] text-muted outline-none"
          />
        </div>
      </div>
      {toolbar}
    </div>
  );
}

function Toolbar(props: {
  connectActive: boolean;
  showTech: boolean;
  onAction: () => void;
  onDecision: () => void;
  onNote: () => void;
  onTerminal: () => void;
  onConnect: () => void;
  onToggleTech: (v: boolean) => void;
}) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();
  const keepFocus = (e: React.MouseEvent) => e.preventDefault();
  const btn = "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-medium transition active:scale-[0.97]";
  const iconBtn = "grid size-7 place-items-center rounded-md text-muted transition hover:bg-surface-2 hover:text-fg";

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface p-1.5 shadow-[var(--shadow)]">
      <button type="button" onMouseDown={keepFocus} onClick={props.onAction} title="Añadir acción / proceso" className={cx(btn, "fn-action hover:brightness-[0.97]")}>
        <Plus size={14} /> Acción
      </button>
      <button type="button" onMouseDown={keepFocus} onClick={props.onDecision} title="Añadir decisión" className={cx(btn, "fn-amber text-amber-900 hover:brightness-[0.97] dark:text-amber-200")}>
        <Plus size={14} /> Decisión
      </button>
      <button type="button" onMouseDown={keepFocus} onClick={props.onNote} title="Añadir nota técnica" className={cx(btn, "border-line bg-surface hover:bg-surface-2")}>
        <Plus size={14} /> Nota
      </button>
      <button type="button" onMouseDown={keepFocus} onClick={props.onTerminal} title="Añadir inicio o fin" className={cx(btn, "fn-green text-emerald-800 hover:brightness-[0.97] dark:text-emerald-300")}>
        <Plus size={14} /> Inicio/Fin
      </button>
      <button
        type="button"
        onClick={props.onConnect}
        aria-pressed={props.connectActive}
        title="Conectar dos nodos con clics"
        className={cx(btn, props.connectActive ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface hover:bg-surface-2")}
      >
        <Plus size={14} /> Conector
      </button>

      <span className="mx-1 h-6 w-px bg-line" />

      <div className="flex items-center rounded-lg border border-line px-0.5">
        <button type="button" aria-label="Alejar" onClick={() => zoomOut({ duration: 200 })} className={iconBtn}>
          <Minus size={14} />
        </button>
        <span className="w-11 text-center text-[12.5px] tabular-nums text-muted">{Math.round(zoom * 100)}%</span>
        <button type="button" aria-label="Acercar" onClick={() => zoomIn({ duration: 200 })} className={iconBtn}>
          <Plus size={14} />
        </button>
        <button
          type="button"
          onClick={() => fitView({ padding: "40px", maxZoom: 1, duration: 300 })}
          className="flex h-7 items-center gap-1 rounded-md px-2 text-[12.5px] text-muted transition hover:bg-surface-2 hover:text-fg"
        >
          <Maximize size={13} /> Ajustar
        </button>
      </div>

      <span className="mx-1 h-6 w-px bg-line" />

      <div
        className="flex items-center gap-2 rounded-lg px-1.5 text-[12.5px]"
        title="Vista Simple: flujo limpio para presentar · Vista Dev: subtítulos técnicos y notas"
      >
        <button
          type="button"
          onClick={() => props.onToggleTech(false)}
          className={cx("flex items-center gap-1 transition", !props.showTech ? "font-medium text-fg" : "text-muted hover:text-fg")}
        >
          <Eye size={14} /> Simple
        </button>
        <Toggle label="Vista Dev" checked={props.showTech} onChange={props.onToggleTech} />
        <button
          type="button"
          onClick={() => props.onToggleTech(true)}
          className={cx("flex items-center gap-1 transition", props.showTech ? "font-medium text-fg" : "text-muted hover:text-fg")}
        >
          <Code2 size={14} /> Dev
        </button>
      </div>
    </div>
  );
}
