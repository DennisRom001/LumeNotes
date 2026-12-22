"use client";

import { useRef, useState } from "react";
import { LayoutDashboard, Plus, Settings, Workflow } from "lucide-react";
import { getIcon } from "@/lib/icons";
import { useSettings, useStore } from "@/lib/store";
import type { PillPosition } from "@/lib/types";
import { cx } from "@/lib/utils";

const WRAPPER: Record<PillPosition, string> = {
  left: "left-4 top-1/2 -translate-y-1/2",
  right: "right-4 top-1/2 -translate-y-1/2",
  bottom: "bottom-5 left-1/2 -translate-x-1/2",
  top: "top-3 left-1/2 -translate-x-1/2",
};

const HIDDEN: Record<PillPosition, string> = {
  left: "translateX(calc(-100% - 1.5rem))",
  right: "translateX(calc(100% + 1.5rem))",
  bottom: "translateY(calc(100% + 1.5rem))",
  top: "translateY(calc(-100% - 1.5rem))",
};

const HOTZONE: Record<PillPosition, string> = {
  left: "left-0 top-14 bottom-0 w-3",
  right: "right-0 top-14 bottom-0 w-3",
  bottom: "bottom-0 left-0 right-0 h-3",
  top: "top-0 left-0 right-0 h-3",
};

const TOOLTIP: Record<PillPosition, string> = {
  left: "left-full ml-3 top-1/2 -translate-y-1/2",
  right: "right-full mr-3 top-1/2 -translate-y-1/2",
  bottom: "bottom-full mb-3 left-1/2 -translate-x-1/2",
  top: "top-full mt-3 left-1/2 -translate-x-1/2",
};

const TIP = "pointer-events-none absolute z-10 whitespace-nowrap rounded-md bg-fg px-2 py-1 text-[12px] font-medium text-bg shadow-lg";

export default function Pill({ onOpenSettings }: { onOpenSettings: () => void }) {
  const sections = useStore((s) => s.sections);
  const activeId = useStore((s) => s.activeSectionId);
  const setActive = useStore((s) => s.setActiveSection);
  const addSection = useStore((s) => s.addSection);
  const s = useSettings();
  const [hover, setHover] = useState(false);
  const [newMenu, setNewMenu] = useState(false);
  // Etiqueta de la sección bajo el cursor. Va fuera de la lista, que recorta su desborde.
  const [tip, setTip] = useState<{ label: string; at: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const pos = s.pillPosition;
  const vertical = pos === "left" || pos === "right";
  const expanded = s.pillMode === "expanded" || (s.pillExpandOnHover && hover);
  const hidden = s.pillAutoHide && !hover && !newMenu;

  const enter = () => {
    window.clearTimeout(timer.current);
    setHover(true);
  };
  const leave = () => {
    timer.current = window.setTimeout(() => {
      setHover(false);
      setNewMenu(false);
    }, 280);
  };

  const surface = {
    glass: "border border-line shadow-[var(--shadow)]",
    solid: "bg-surface border border-line shadow-[var(--shadow)]",
    minimal: "bg-transparent",
  }[s.pillStyle];

  const item = (active: boolean) =>
    cx(
      "group/item relative flex shrink-0 items-center rounded-lg transition-colors duration-150",
      expanded ? (vertical ? "h-9 w-full gap-2.5 px-2.5" : "h-9 gap-2 px-3") : "size-9 justify-center",
      active
        ? s.pillStyle === "minimal"
          ? "text-accent"
          : "bg-accent text-accent-fg"
        : "text-fg/80 hover:bg-fg/[0.07] hover:text-fg",
    );

  const segment = cx("rounded-xl p-1", surface, vertical && expanded && "w-44");
  // Fondo y blur van en línea: dependen de los sliders de Configuración.
  const glass =
    s.pillStyle === "glass"
      ? {
          background: `color-mix(in oklab, var(--surface) ${s.glassOpacity}%, transparent)`,
          backdropFilter: `blur(${s.glassBlur}px) saturate(160%)`,
          WebkitBackdropFilter: `blur(${s.glassBlur}px) saturate(160%)`,
        }
      : undefined;

  const tooltip = (label: string, always = false) =>
    (always || !expanded) && (
      <span
        className={cx(TIP, "opacity-0 transition-opacity duration-150 group-hover/item:opacity-100", TOOLTIP[pos])}
      >
        {label}
      </span>
    );

  return (
    <>
      {s.pillAutoHide && (
        <div className={cx("fixed z-[5500]", HOTZONE[pos])} onMouseEnter={enter}>
          <span
            className={cx(
              "absolute rounded-full bg-muted/40 transition-opacity",
              vertical ? "top-1/2 h-10 w-1 -translate-y-1/2" : "left-1/2 h-1 w-10 -translate-x-1/2",
              pos === "left" && "left-1",
              pos === "right" && "right-1",
              pos === "bottom" && "bottom-1",
              pos === "top" && "top-1",
              hidden ? "opacity-100" : "opacity-0",
            )}
          />
        </div>
      )}

      <nav
        aria-label="Secciones"
        // Arriba comparte zona con la barra del espacio: su menú debe quedar por encima.
        className={cx("fixed", pos === "top" ? "z-[6100]" : "z-[5600]", WRAPPER[pos])}
        onMouseEnter={enter}
        onMouseLeave={leave}
      >
        <div
          className={cx(
            "flex items-center gap-2 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
            vertical ? "flex-col" : "flex-row",
          )}
          style={{ transform: hidden ? HIDDEN[pos] : undefined, opacity: hidden ? 0 : 1 }}
        >
          <div className={cx("relative flex items-center gap-1", vertical ? "flex-col" : "flex-row", segment)} style={glass}>
          {tip && !expanded && (
            <span className={cx(TIP, TOOLTIP[pos])} style={vertical ? { top: tip.at } : { left: tip.at }}>
              {tip.label}
            </span>
          )}
          <div
            onMouseLeave={() => setTip(null)}
            className={cx(
              "thin-scroll flex gap-1",
              vertical ? "max-h-[62vh] w-full flex-col items-center overflow-y-auto" : "max-w-[calc(100vw-13rem)] flex-row overflow-x-auto",
            )}
          >
            {sections.map((sec) => {
              const Icon = getIcon(sec.icon);
              const active = sec.id === activeId;
              return (
                <button
                  key={sec.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  aria-label={sec.name || "Sin título"}
                  onClick={() => setActive(sec.id)}
                  onMouseEnter={(e) => {
                    const b = e.currentTarget.getBoundingClientRect();
                    const box = e.currentTarget.parentElement!.parentElement!.getBoundingClientRect();
                    setTip({
                      label: sec.name || "Sin título",
                      at: vertical ? b.top - box.top + b.height / 2 : b.left - box.left + b.width / 2,
                    });
                  }}
                  className={item(active)}
                >
                  <Icon size={18} strokeWidth={active ? 2.1 : 1.8} className="shrink-0" />
                  {expanded && <span className="anim-fade truncate text-[13px] font-medium">{sec.name || "Sin título"}</span>}
                </button>
              );
            })}
          </div>

          <span className={cx("shrink-0 bg-line", vertical ? "h-px w-6" : "h-5 w-px")} />

          <div className={cx("relative", vertical && expanded && "w-full")}>
            <button
              type="button"
              aria-label="Nueva sección"
              aria-expanded={newMenu}
              onClick={() => setNewMenu((v) => !v)}
              className={item(newMenu)}
            >
              <Plus size={18} className={cx("shrink-0 transition-transform duration-200", newMenu && "rotate-45")} />
              {expanded && vertical && <span className="anim-fade text-[13px] font-medium">Nueva sección</span>}
              {!newMenu && tooltip("Nueva sección", !vertical)}
            </button>
            {newMenu && (
              <div className={cx("anim-pop absolute z-20 w-56 rounded-2xl border border-line bg-surface p-1.5 shadow-[var(--shadow-lg)]", TOOLTIP[pos])}>
                {([
                  ["canvas", LayoutDashboard, "Lienzo libre", "Notas, enlaces y tareas"],
                  ["flow", Workflow, "Diagrama de flujo", "Nodos y conectores"],
                ] as const).map(([kind, Icon, label, desc]) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => {
                      addSection(kind);
                      setNewMenu(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-surface-2"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line text-muted">
                      <Icon size={16} />
                    </span>
                    <span>
                      <span className="block text-[13px] font-medium text-fg">{label}</span>
                      <span className="block text-[11.5px] text-muted">{desc}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          </div>
          <div className={segment} style={glass}>
            <button type="button" aria-label="Configuración" onClick={onOpenSettings} className={item(false)}>
              <Settings size={18} className="shrink-0" />
              {expanded && vertical && <span className="anim-fade text-[13px] font-medium">Configuración</span>}
              {tooltip("Configuración", !vertical)}
            </button>
          </div>
        </div>
      </nav>
    </>
  );
}
