"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Rnd } from "react-rnd";
import { MousePointerClick } from "lucide-react";
import { MIN_SIZES } from "@/lib/defaults";
import { getIcon } from "@/lib/icons";
import { canvasViewport, insertBlockInPage, useActiveSection, useCanvasZoom, useSettings, useStore } from "@/lib/store";
import type { Block } from "@/lib/types";
import { blockCount, cx } from "@/lib/utils";
import AddBlockMenu, { BLOCK_OPTIONS } from "./AddBlockMenu";
import BlockFrame from "./BlockFrame";
import PageView from "./PageView";

const CANCEL = ".no-drag, input, textarea, button, a, select, [contenteditable='true']";

export default function Canvas() {
  const section = useActiveSection();
  const settings = useSettings();
  const selectedId = useStore((s) => s.selectedId);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; cx: number; cy: number; page?: boolean } | null>(null);
  // Última posición del puntero: el menú "/" inserta ahí.
  const pointer = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const isPage = section.viewMode === "page";
  const zoom = useCanvasZoom((s) => s.zoom);
  const prevZoom = useRef(zoom);

  // El contenedor se reutiliza entre secciones: cada una se abre desde el principio.
  useLayoutEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
  }, [section.id]);

  // Al cambiar el zoom se mantiene a la vista la misma zona del lienzo.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const ratio = zoom / prevZoom.current;
    prevZoom.current = zoom;
    if (!el || ratio === 1) return;
    el.scrollLeft *= ratio;
    el.scrollTop *= ratio;
  }, [zoom]);

  useEffect(() => {
    canvasViewport.el = scrollRef.current;
    return () => {
      canvasViewport.el = null;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if ((t instanceof Element && t.closest("input, textarea, select, [contenteditable='true']")) || document.querySelector("[data-modal]")) return;
      const st = useStore.getState();
      if (e.key === "Escape") {
        st.select(null);
        setMenu(null);
        return;
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        const sec = st.sections.find((x) => x.id === st.activeSectionId);
        if (sec?.viewMode === "page") {
          const r = st.selectedId ? document.querySelector(`[data-block-id="${st.selectedId}"]`)?.getBoundingClientRect() : null;
          setMenu({ x: 0, y: 0, cx: r ? r.left : window.innerWidth / 2 - 130, cy: r ? r.bottom + 8 : 180, page: true });
        } else if (pointer.current) {
          setMenu({ ...pointer.current });
        } else {
          const el = scrollRef.current!;
          const rr = el.getBoundingClientRect();
          setMenu({
            x: (el.scrollLeft + el.clientWidth / 2) / useCanvasZoom.getState().zoom - 130,
            y: (el.scrollTop + el.clientHeight / 2) / useCanvasZoom.getState().zoom - 100,
            cx: rr.left + rr.width / 2 - 130,
            cy: rr.top + rr.height / 2 - 100,
          });
        }
        return;
      }
      if (!st.selectedId) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        st.removeBlock(st.selectedId);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        st.duplicateBlock(st.selectedId);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const blocks = section.blocks;
  const width = Math.max(0, ...blocks.map((b) => b.x + b.w)) + 600;
  const height = Math.max(0, ...blocks.map((b) => b.y + b.h)) + 500;
  const grid = settings.snapToGrid ? settings.gridSize : 1;
  // Los grupos se pintan primero (debajo del resto).
  const ordered = [...blocks.filter((b) => b.type === "group"), ...blocks.filter((b) => b.type !== "group")];
  // Alineado con la columna donde empiezan los bloques.
  const headerLeft = 140;

  const openMenuAt = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setMenu({ x: (e.clientX - rect.left) / zoom, y: (e.clientY - rect.top) / zoom, cx: e.clientX, cy: e.clientY });
  };

  return (
    <main ref={scrollRef} className="thin-scroll relative flex-1 overflow-auto">
      {isPage ? (
        <PageView key={section.id} header={<CanvasHeader left={0} count={blocks.length} page />} />
      ) : (
      <div
        // El contenedor externo da el tamaño ya escalado (scroll); el interno dibuja a escala 1.
        key={section.id}
        className="anim-fade relative min-h-full min-w-full"
        style={{ width: width * zoom, height: height * zoom }}
      >
      <div
        className={cx("absolute left-0 top-0 origin-top-left", settings.canvasBg !== "plain" && `canvas-${settings.canvasBg}`)}
        style={{
          width: `${100 / zoom}%`,
          height: `${100 / zoom}%`,
          transform: zoom === 1 ? undefined : `scale(${zoom})`,
          ["--grid-size" as string]: `${settings.gridSize}px`,
        }}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) {
            useStore.getState().select(null);
            setMenu(null);
          }
        }}
        onDoubleClick={openMenuAt}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          pointer.current = { x: (e.clientX - rect.left) / zoom, y: (e.clientY - rect.top) / zoom, cx: e.clientX, cy: e.clientY };
        }}
        onMouseLeave={() => (pointer.current = null)}
      >
        <CanvasHeader left={headerLeft} count={blocks.length} />

        {ordered.map((b) => (
          <BlockItem key={b.id} block={b} grid={grid} zoom={zoom} selected={b.id === selectedId} locked={!!section.locked} />
        ))}

        {blocks.length === 0 && <EmptyState left={headerLeft} />}
      </div>
      </div>
      )}

      {menu && (
        <div
          className="fixed z-[7000]"
          style={{ left: Math.min(menu.cx, window.innerWidth - 270), top: Math.min(menu.cy, window.innerHeight - 340) }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <AddBlockMenu
            onPick={(type) => {
              if (menu.page) insertBlockInPage(type);
              else {
                const st = useStore.getState();
                const g = st.settings.snapToGrid ? st.settings.gridSize : 1;
                st.addBlock(type, Math.round(menu.x / g) * g, Math.round(menu.y / g) * g);
              }
              setMenu(null);
            }}
          />
        </div>
      )}
    </main>
  );
}

function CanvasHeader({ left, count, page }: { left: number; count: number; page?: boolean }) {
  const section = useActiveSection();
  const updateSection = useStore((s) => s.updateSection);
  const pendingTitleFocus = useStore((s) => s.pendingTitleFocus);
  const inputRef = useRef<HTMLInputElement>(null);
  const Icon = getIcon(section.icon);

  useEffect(() => {
    if (pendingTitleFocus && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
      useStore.getState().clearTitleFocus();
    }
  }, [pendingTitleFocus, section.id]);

  return (
    <div className={cx("anim-fade-up z-[4500] select-none", page ? "relative" : "absolute top-6")} style={page ? undefined : { left }}>
      <div className="flex items-center gap-3">
        <Icon size={30} strokeWidth={2} className="shrink-0" />
        <input
          ref={inputRef}
          value={section.name}
          onChange={(e) => updateSection(section.id, { name: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          placeholder="Sin título"
          aria-label="Nombre de la sección"
          className="min-w-24 max-w-[min(60vw,640px)] bg-transparent text-[2.3rem] font-bold leading-tight tracking-tight outline-none [field-sizing:content] placeholder:text-muted/60"
        />
        <span className="shrink-0 rounded-lg bg-fg/[0.08] px-2.5 py-1 text-[12.5px] font-medium text-muted">Mi Espacio</span>
      </div>
      <p className="mt-1.5 text-[14px] text-muted">
        {count === 0 ? "Vacío" : blockCount(count)} · {page ? "Pulsa / para insertar un bloque" : "Doble clic o / para añadir"}
      </p>
    </div>
  );
}

function EmptyState({ left }: { left: number }) {
  return (
    <div className="anim-fade-up pointer-events-none absolute top-44" style={{ left }}>
      <div className="pointer-events-auto max-w-md rounded-xl border border-dashed border-[var(--edge)] bg-card p-6">
        <div className="flex items-center gap-2 text-[14px] font-medium">
          <MousePointerClick size={16} className="text-accent" /> Empieza a construir tu lienzo
        </div>
        <p className="mt-1 text-[13px] text-muted">Haz doble clic en cualquier punto o elige un bloque:</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {BLOCK_OPTIONS.map(({ type, label, icon: Icon }, i) => (
            <button
              key={type}
              type="button"
              onClick={() => useStore.getState().addBlock(type, left + (i % 3) * 320, 200 + Math.floor(i / 3) * 260)}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[13px] transition hover:border-accent hover:text-accent"
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function BlockItem({ block, grid, zoom, selected, locked }: { block: Block; grid: number; zoom: number; selected: boolean; locked: boolean }) {
  const st = useStore.getState;
  const min = MIN_SIZES[block.type];
  const snap = (v: number) => (grid > 1 ? Math.round(v / grid) * grid : Math.round(v));
  const isGroup = block.type === "group";

  return (
    <Rnd
      size={{ width: block.w, height: block.h }}
      position={{ x: block.x, y: block.y }}
      bounds="parent"
      scale={zoom}
      minWidth={min.w}
      minHeight={min.h}
      dragGrid={[grid, grid]}
      resizeGrid={[grid, grid]}
      cancel={CANCEL}
      disableDragging={locked}
      enableResizing={!locked}
      className={cx("block-item", selected && "is-selected")}
      style={{ zIndex: (isGroup ? 0 : 1000) + block.z + (selected && !isGroup ? 4000 : 0) }}
      onMouseDown={() => {
        st().select(block.id);
        st().bringToFront(block.id);
      }}
      onDrag={isGroup ? (_e, d) => st().moveBlock(block.id, d.x, d.y) : undefined}
      onDragStop={(_e, d) => {
        st().moveBlock(block.id, snap(d.x), snap(d.y));
        st().commitDrop(block.id);
      }}
      onResizeStop={(_e, _dir, ref, _delta, pos) => {
        st().resizeBlock(block.id, snap(pos.x), snap(pos.y), snap(ref.offsetWidth), snap(ref.offsetHeight));
        st().commitDrop(block.id);
      }}
      resizeHandleComponent={{ bottomRight: <div className="corner-handle" /> }}
    >
      <BlockFrame block={block} selected={selected} />
    </Rnd>
  );
}
