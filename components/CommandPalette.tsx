"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CopyPlus, CornerDownLeft, FileDown, FileText, LayoutDashboard, Moon, Plus, Search, Settings, Sun, Workflow,
  type LucideIcon,
} from "lucide-react";
import { getIcon } from "@/lib/icons";
import { exportSectionMarkdown } from "@/lib/markdown";
import { useSettings, useStore } from "@/lib/store";
import { cx, resolveDark, stripAccents } from "@/lib/utils";

interface Command {
  id: string;
  group: "Secciones" | "Acciones";
  label: string;
  hint?: string;
  icon: LucideIcon;
  run: () => void;
}

const norm = (s: string) => stripAccents(s).toLowerCase();

export default function CommandPalette({ onClose, onOpenSettings }: { onClose: () => void; onOpenSettings: () => void }) {
  const sections = useStore((s) => s.sections);
  const activeId = useStore((s) => s.activeSectionId);
  const settings = useSettings();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const active = sections.find((s) => s.id === activeId);
  const dark = resolveDark(settings.theme);

  const commands = useMemo<Command[]>(() => {
    const st = useStore.getState;
    const list: Command[] = sections.map((s) => ({
      id: `go-${s.id}`,
      group: "Secciones",
      label: s.name || "Sin título",
      hint: s.id === activeId ? "Actual" : s.kind === "flow" ? "Flujo" : undefined,
      icon: getIcon(s.icon),
      run: () => st().setActiveSection(s.id),
    }));
    list.push(
      { id: "new-canvas", group: "Acciones", label: "Nueva hoja (lienzo)", icon: Plus, run: () => st().addSection("canvas") },
      { id: "new-flow", group: "Acciones", label: "Nuevo diagrama de flujo", icon: Workflow, run: () => st().addSection("flow") },
      {
        id: "theme",
        group: "Acciones",
        label: dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro",
        icon: dark ? Sun : Moon,
        run: () => st().setSettings({ theme: dark ? "light" : "dark" }),
      },
      { id: "settings", group: "Acciones", label: "Abrir Configuración", hint: "Ctrl ,", icon: Settings, run: onOpenSettings },
    );
    if (active) {
      if (active.kind !== "flow") {
        const page = active.viewMode === "page";
        list.push({
          id: "mode",
          group: "Acciones",
          label: page ? "Ver como lienzo" : "Ver como página",
          icon: page ? LayoutDashboard : FileText,
          run: () => st().updateSection(active.id, { viewMode: page ? "canvas" : "page" }),
        });
      }
      list.push(
        { id: "template", group: "Acciones", label: "Duplicar sección actual como plantilla", icon: CopyPlus, run: () => st().duplicateSectionAsTemplate(active.id) },
        { id: "md", group: "Acciones", label: "Exportar sección actual a Markdown", icon: FileDown, run: () => exportSectionMarkdown(active, st().sections) },
      );
    }
    return list;
  }, [sections, activeId, active, dark, onOpenSettings]);

  const filtered = commands.filter((c) => norm(c.label).includes(norm(query.trim())));

  useEffect(() => setIndex(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${index}"]`)?.scrollIntoView({ block: "nearest" });
  }, [index]);

  const run = (c: Command | undefined) => {
    if (!c) return;
    onClose();
    c.run();
  };

  let lastGroup = "";
  return (
    <div data-modal className="anim-fade fixed inset-0 z-[9600] flex items-start justify-center p-4 pt-[14vh]">
      <div className="absolute inset-0 bg-zinc-900/15 backdrop-blur-[3px] dark:bg-black/40" onMouseDown={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Paleta de comandos"
        className="anim-pop relative flex max-h-[60vh] w-[min(580px,100%)] flex-col overflow-hidden rounded-2xl border border-line bg-surface/90 shadow-[var(--shadow-lg)] backdrop-blur-2xl"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={17} className="shrink-0 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIndex((i) => Math.min(i + 1, filtered.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                run(filtered[index]);
              } else if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              }
            }}
            placeholder="Buscar secciones o acciones…"
            className="h-14 w-full bg-transparent text-[15px] outline-none placeholder:text-muted/70"
          />
          <kbd className="shrink-0 rounded-md border border-line px-1.5 py-0.5 font-mono text-[11px] text-muted">Esc</kbd>
        </div>
        <div ref={listRef} className="thin-scroll overflow-y-auto p-1.5">
          {filtered.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-muted">Sin resultados</p>}
          {filtered.map((c, i) => {
            const header = c.group !== lastGroup;
            lastGroup = c.group;
            const Icon = c.icon;
            return (
              <div key={c.id}>
                {header && <div className="px-3 pb-1 pt-2.5 text-[11px] font-medium uppercase tracking-wider text-muted">{c.group}</div>}
                <button
                  type="button"
                  data-idx={i}
                  onMouseMove={() => setIndex(i)}
                  onClick={() => run(c)}
                  className={cx(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[14px] transition-colors",
                    i === index ? "bg-accent-soft text-accent" : "text-fg",
                  )}
                >
                  <Icon size={16} className="shrink-0" />
                  <span className="truncate">{c.label}</span>
                  {c.hint && <span className="ml-auto shrink-0 text-[11.5px] text-muted">{c.hint}</span>}
                  {i === index && !c.hint && <CornerDownLeft size={13} className="ml-auto opacity-60" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
