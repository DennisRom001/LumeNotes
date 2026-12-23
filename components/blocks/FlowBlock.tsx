"use client";

import { useMemo } from "react";
import { getSmoothStepPath } from "@xyflow/react";
import { ArrowUpRight, Workflow } from "lucide-react";
import { useStore } from "@/lib/store";
import type { BlockOf, FlowData, FlowNode } from "@/lib/types";
import { connectRects, isNegativeExit, type Rect } from "../flow/geometry";
import BlockHeader from "./BlockHeader";

export default function FlowBlock({ block }: { block: BlockOf<"flow"> }) {
  const { title, sectionId } = block.data;
  const updateBlockData = useStore((s) => s.updateBlockData);
  const section = useStore((s) => s.sections.find((x) => x.id === sectionId && x.flow));
  const open = () => section && useStore.getState().setActiveSection(section.id);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-card shadow-[var(--shadow)]">
      <BlockHeader
        tone="head-flow"
        icon={Workflow}
        value={title}
        placeholder={section?.name || "Flujo"}
        onChange={(v) => updateBlockData(block.id, { title: v })}
      >
        {section && (
          <button
            type="button"
            title={`Abrir ${section.name || "flujo"}`}
            aria-label="Abrir flujo"
            onClick={open}
            className="ml-auto grid size-7 shrink-0 place-items-center rounded-md transition-colors hover:bg-white/20"
          >
            <ArrowUpRight size={16} />
          </button>
        )}
      </BlockHeader>
      {section?.flow ? (
        <div
          className="flex min-h-0 flex-1 cursor-grab items-center justify-center p-4 active:cursor-grabbing"
          title="Doble clic para abrir el flujo"
          onDoubleClick={(e) => {
            e.stopPropagation();
            open();
          }}
        >
          <Diagram flow={section.flow} markerId={`fp-${block.id}`} />
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4 text-center text-[13px] text-muted">
          {sectionId ? "El flujo vinculado ya no existe." : "Elige el flujo que quieres mostrar."}
          <FlowSelect block={block} />
        </div>
      )}
    </div>
  );
}

export function FlowSelect({ block }: { block: BlockOf<"flow"> }) {
  const sections = useStore((s) => s.sections);
  const flows = sections.filter((x) => x.flow);
  const current = flows.find((f) => f.id === block.data.sectionId);
  if (flows.length === 0) return <span className="px-2 text-[12.5px] text-muted">Crea un flujo con el + del dock</span>;
  return (
    <select
      aria-label="Flujo que se muestra"
      value={current?.id ?? ""}
      onChange={(e) => {
        const next = flows.find((f) => f.id === e.target.value);
        if (!next) return;
        // El título sigue al flujo sólo si nadie lo ha personalizado.
        const auto = ["", "Flujo", current?.name].includes(block.data.title);
        useStore.getState().updateBlockData(block.id, { sectionId: next.id, ...(auto ? { title: next.name } : {}) });
      }}
      className="h-7 max-w-44 rounded-lg border border-line bg-surface px-1.5 text-[12.5px] text-fg outline-none focus:border-accent"
    >
      {!current && <option value="">Elegir flujo…</option>}
      {flows.map((f) => (
        <option key={f.id} value={f.id}>
          {f.name || "Sin título"}
        </option>
      ))}
    </select>
  );
}

// ---------- Miniatura ----------
// Se juntan las posiciones pero no los nodos, para que el texto siga legible en pequeño.
const SCALE_X = 0.62;
const SCALE_Y = 0.54;
const CHAR = 6.5;
const PAD = 6;

const clip = (s: string) => (s.length > 24 ? `${s.slice(0, 23).trimEnd()}…` : s);

/** Centro aproximado en el editor (el tamaño real sólo se conoce al dibujarlo allí). */
function centerOf(n: FlowNode) {
  const chars = n.data.label.length * 7.6;
  const sub = n.data.subtitle ? n.data.subtitle.length * 6.2 : 0;
  if (n.type === "decision") return { x: n.position.x + 115, y: n.position.y + 55 };
  if (n.type === "terminal") return { x: n.position.x + (chars + 62) / 2, y: n.position.y + 22 };
  return { x: n.position.x + Math.min(320, Math.max(240, Math.max(chars, sub) + 68)) / 2, y: n.position.y + (sub ? 31 : 24) };
}

function layout(flow: FlowData) {
  const nodes = flow.nodes
    .filter((n) => n.type !== "note")
    .map((n) => {
      const text = clip(n.data.label || (n.type === "decision" ? "¿Condición?" : "Acción"));
      const c = centerOf(n);
      const w = n.type === "decision" ? Math.max(110, text.length * CHAR * 1.55) : Math.max(64, text.length * CHAR + 26);
      const h = n.type === "decision" ? 54 : 30;
      const rect: Rect = { x: c.x * SCALE_X - w / 2, y: c.y * SCALE_Y - h / 2, w, h };
      return { id: n.id, type: n.type, text, rect };
    });
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = flow.edges.flatMap((e) => {
    const a = byId.get(e.source);
    const b = byId.get(e.target);
    if (!a || !b) return [];
    const { sa, ta, sp, tp } = connectRects(a.rect, b.rect, { straighten: true });
    const [path, lx, ly] = getSmoothStepPath({
      sourceX: sa.x, sourceY: sa.y, sourcePosition: sp,
      targetX: ta.x, targetY: ta.y, targetPosition: tp,
      borderRadius: 7, offset: 12,
    });
    const label = clip(e.label ?? "");
    return [{ id: e.id, path, lx, ly, label, dashed: e.kind === "dashed", negative: isNegativeExit(a.type, label) }];
  });
  const x0 = Math.min(...nodes.map((n) => n.rect.x)) - PAD;
  const y0 = Math.min(...nodes.map((n) => n.rect.y)) - PAD;
  const x1 = Math.max(...nodes.map((n) => n.rect.x + n.rect.w)) + PAD;
  const y1 = Math.max(...nodes.map((n) => n.rect.y + n.rect.h)) + PAD;
  return { nodes, edges, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

const mix = (color: string, pct: number) => `color-mix(in oklab, var(${color}) ${pct}%, var(--surface))`;

function Diagram({ flow, markerId }: { flow: FlowData; markerId: string }) {
  const d = useMemo(() => layout(flow), [flow]);
  if (d.nodes.length === 0) return <p className="text-[13px] text-muted">Este flujo todavía está vacío.</p>;

  return (
    <svg
      role="img"
      aria-label="Vista previa del diagrama"
      viewBox={`${d.x} ${d.y} ${d.w} ${d.h}`}
      className="h-full w-full"
      style={{ maxWidth: d.w * 1.3, maxHeight: d.h * 1.3 }}
    >
      <defs>
        {(["ok", "warn"] as const).map((c) => (
          <marker key={c} id={`${markerId}-${c}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M1,1 L9,5 L1,9" fill="none" stroke={`var(--${c})`} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
        ))}
      </defs>
      {d.edges.map((e) => {
        const c = e.negative ? "warn" : "ok";
        return <path key={e.id} d={e.path} fill="none" stroke={`var(--${c})`} strokeWidth={1.5} strokeDasharray={e.dashed ? "7 5" : undefined} markerEnd={`url(#${markerId}-${c})`} />;
      })}
      {d.nodes.map(({ id, type, text, rect: r }) => {
        const cx = r.x + r.w / 2;
        const cy = r.y + r.h / 2;
        return (
          <g key={id}>
            {type === "decision" ? (
              <polygon
                points={`${cx},${r.y} ${r.x + r.w},${cy} ${cx},${r.y + r.h} ${r.x},${cy}`}
                fill={mix("--warn", 18)}
                stroke={mix("--warn", 70)}
                strokeLinejoin="round"
              />
            ) : (
              <rect
                x={r.x} y={r.y} width={r.w} height={r.h}
                rx={type === "terminal" ? r.h / 2 : 7}
                fill={type === "terminal" ? mix("--ok", 13) : "var(--surface)"}
                stroke={type === "terminal" ? mix("--ok", 60) : mix("--edge", 70)}
              />
            )}
            <text x={cx} y={cy} dy="0.35em" textAnchor="middle" fontSize={11.5} fontWeight={500} fill="var(--fg)">
              {text}
            </text>
          </g>
        );
      })}
      {d.edges.map(({ id, label, lx, ly, negative }) => {
        if (!label) return null;
        const w = label.length * 6 + 12;
        const c = negative ? "--warn" : "--ok";
        return (
          <g key={id}>
            <rect x={lx - w / 2} y={ly - 8} width={w} height={16} rx={5} fill={mix(c, 18)} stroke={mix(c, 55)} />
            <text x={lx} y={ly} dy="0.35em" textAnchor="middle" fontSize={10} fontWeight={600} fill="var(--fg)">
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
