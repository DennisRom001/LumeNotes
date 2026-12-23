"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, CopyPlus, FileBraces, FileDown, FileUp, FileText, LayoutDashboard, Lock, LockOpen, Minus, MoreHorizontal, Plus, X } from "lucide-react";
import { exportFlowJson, flowEditor, FlowFileError, readFlowFile } from "@/lib/flow-json";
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

type Notice = { ok: boolean; title: string; detail: string; undo?: () => void };

function MoreMenu() {
  const section = useActiveSection();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ref = useRef<HTMLDivElement>(null);

  useClickOutside(ref, () => setOpen(false), open);

  // El aviso y su "Deshacer" sólo valen para la sección en la que se importó.
  useEffect(() => setNotice(null), [section.id]);
  useEffect(() => {
    if (!notice?.ok) return;
    const t = window.setTimeout(() => setNotice(null), 10_000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const importFlow = async (file: File) => {
    setNotice(null);
    try {
      const next = await readFlowFile(file);
      const api = flowEditor.api;
      // Se cambió de sección mientras se leía el archivo.
      if (api?.sectionId !== section.id) return;
      const previous = api.snapshot();
      const stored = useStore.getState().sections.find((s) => s.id === section.id)?.flow;
      try {
        api.replace({ ...next, showTech: next.showTech ?? previous.showTech });
      } catch {
        if (stored) useStore.getState().updateFlow(section.id, stored);
        throw new FlowFileError("No queda espacio en el almacenamiento del navegador.");
      }
      const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
      setNotice({
        ok: true,
        title: "Diagrama importado",
        detail: `${count(next.nodes.length, "nodo", "nodos")} y ${count(next.edges.length, "conexión", "conexiones")}. Reemplaza al anterior.`,
        undo: () => {
          if (flowEditor.api?.sectionId === section.id) flowEditor.api.replace(previous);
          setNotice(null);
        },
      });
    } catch (e) {
      const detail = e instanceof FlowFileError ? e.message : "No se pudo leer el archivo.";
      setNotice({ ok: false, title: "No se importó el diagrama", detail: `${detail} Tu diagrama no ha cambiado.` });
    }
  };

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
          {section.kind === "flow" && (
            <>
              <button
                type="button"
                className={item}
                onClick={() => {
                  if (flowEditor.api) exportFlowJson(section, flowEditor.api);
                  setOpen(false);
                }}
              >
                <FileBraces size={15} className="text-muted" /> Exportar a JSON
              </button>
              <button
                type="button"
                className={item}
                onClick={() => {
                  fileRef.current?.click();
                  setOpen(false);
                }}
              >
                <FileUp size={15} className="text-muted" />
                <span>
                  Importar desde JSON
                  <span className="block text-[11.5px] text-muted">Reemplaza el diagrama actual</span>
                </span>
              </button>
            </>
          )}
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) importFlow(f);
          e.target.value = "";
        }}
      />
      {notice && !open && (
        <div
          role={notice.ok ? "status" : "alert"}
          className="anim-pop absolute right-0 top-11 z-50 flex w-80 items-start gap-2.5 rounded-xl border border-line bg-surface p-3 text-[13px] shadow-[var(--shadow-lg)]"
        >
          {notice.ok ? (
            <CircleCheck size={16} className="mt-0.5 shrink-0 text-[var(--ok)]" />
          ) : (
            <CircleAlert size={16} className="mt-0.5 shrink-0 text-red-500" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-medium">{notice.title}</p>
            <p className="mt-0.5 text-[12.5px] text-muted">{notice.detail}</p>
            {notice.undo && (
              <button type="button" onClick={notice.undo} className="mt-1.5 text-[12.5px] font-medium text-accent hover:underline">
                Deshacer
              </button>
            )}
          </div>
          <button type="button" aria-label="Cerrar aviso" onClick={() => setNotice(null)} className="text-muted hover:text-fg">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
