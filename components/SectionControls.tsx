"use client";

import { useRef, useState } from "react";
import { CopyPlus, FileDown, FileText, LayoutDashboard, Lock, LockOpen, Minus, MoreHorizontal, Plus } from "lucide-react";
import { useClickOutside } from "@/lib/hooks";
import { exportSectionMarkdown } from "@/lib/markdown";
import { useActiveSection, useCanvasZoom, useStore } from "@/lib/store";
import { cx } from "@/lib/utils";

// Aspecto común de los controles de la barra superior.
export const CONTROL = "flex h-9 shrink-0 items-center rounded-lg border border-line bg-surface text-[13px] shadow-[0_1px_2px_rgb(40_42_34/0.05)] transition-colors";

export default function SectionControls() {
  const section = useActiveSection();
  const updateSection = useStore((s) => s.updateSection);
  const isFlow = section.kind === "flow";
  const mode = section.viewMode ?? "canvas";

  return (
    <div className="flex items-center gap-2">
      {!isFlow && (
        <div role="radiogroup" aria-label="Modo de vista" className={cx(CONTROL, "p-[3px]")}>
          {([
            ["canvas", LayoutDashboard, "Lienzo"],
            ["page", FileText, "Página"],
          ] as const).map(([m, Icon, label]) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              aria-label={label}
              title={`Modo ${label}`}
              onClick={() => updateSection(section.id, { viewMode: m })}
              className={cx(
                "flex h-full items-center gap-1.5 rounded-md px-2.5 transition-colors",
                mode === m ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-fg",
              )}
            >
              <Icon size={14} /> <span className="max-lg:hidden">{label}</span>
            </button>
          ))}
        </div>
      )}
      {!isFlow && mode === "canvas" && (
        <button
          type="button"
          aria-pressed={!!section.locked}
          aria-label="Bloquear diseño"
          title={section.locked ? "Desbloquear diseño" : "Bloquear diseño"}
          onClick={() => updateSection(section.id, { locked: !section.locked })}
          className={cx(
            CONTROL,
            "gap-1.5 px-3",
            section.locked ? "border-accent/50 font-medium text-accent" : "text-muted hover:text-fg",
          )}
        >
          {section.locked ? <Lock size={14} /> : <LockOpen size={14} />}
          <span className="max-lg:hidden">{section.locked ? "Bloqueado" : "Bloquear diseño"}</span>
        </button>
      )}
      {!isFlow && mode === "canvas" && <ZoomControl />}
      <MoreMenu />
    </div>
  );
}

function ZoomControl() {
  const zoom = useCanvasZoom((s) => s.zoom);
  const step = (d: number) =>
    useCanvasZoom.setState((s) => ({ zoom: Math.min(1.5, Math.max(0.5, Math.round((s.zoom + d) * 10) / 10)) }));
  const btn = "grid h-full w-8 place-items-center text-muted transition-colors hover:text-fg disabled:opacity-35";
  return (
    <div className={CONTROL}>
      <button type="button" aria-label="Alejar" disabled={zoom <= 0.5} onClick={() => step(-0.1)} className={btn}>
        <Minus size={14} />
      </button>
      <button
        type="button"
        title="Volver al 100%"
        onClick={() => useCanvasZoom.setState({ zoom: 1 })}
        className="h-full w-11 text-center tabular-nums"
      >
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" aria-label="Acercar" disabled={zoom >= 1.5} onClick={() => step(0.1)} className={btn}>
        <Plus size={14} />
      </button>
    </div>
  );
}

function MoreMenu() {
  const section = useActiveSection();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useClickOutside(ref, () => setOpen(false), open);

  const item = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors hover:bg-surface-2";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Más opciones de la sección"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cx(CONTROL, "w-9 justify-center text-muted hover:text-fg")}
      >
        <MoreHorizontal size={16} />
      </button>
      {open && (
        <div className="anim-pop absolute right-0 top-11 z-50 w-60 rounded-xl border border-line bg-surface p-1 shadow-[var(--shadow-lg)]">
          <button
            type="button"
            className={item}
            onClick={() => {
              useStore.getState().duplicateSectionAsTemplate(section.id);
              setOpen(false);
            }}
          >
            <CopyPlus size={15} className="text-muted" />
            <span>
              Duplicar como plantilla
              <span className="block text-[11.5px] text-muted">Misma estructura, contenido limpio</span>
            </span>
          </button>
          <button
            type="button"
            className={item}
            onClick={() => {
              exportSectionMarkdown(section, useStore.getState().sections);
              setOpen(false);
            }}
          >
            <FileDown size={15} className="text-muted" /> Exportar a Markdown
          </button>
        </div>
      )}
    </div>
  );
}
