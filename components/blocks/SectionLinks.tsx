"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CornerDownLeft } from "lucide-react";
import { getIcon } from "@/lib/icons";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";

interface Trigger {
  query: string;
  rect: DOMRect;
  node: Text;
  start: number; // offset de "[[" dentro del nodo de texto
  end: number;
}

function readTrigger(): Trigger | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  const node = range.startContainer;
  if (node.nodeType !== Node.TEXT_NODE) return null;
  const before = (node.textContent ?? "").slice(0, range.startOffset);
  const m = /\[\[([^[\]\n]{0,40})$/.exec(before);
  if (!m) return null;
  const rect = range.getBoundingClientRect();
  return { query: m[1], rect, node: node as Text, start: range.startOffset - m[0].length, end: range.startOffset };
}

export function useSectionLinks(editor: React.RefObject<HTMLDivElement | null>, onChange: (html: string) => void) {
  const sections = useStore((s) => s.sections);
  const activeId = useStore((s) => s.activeSectionId);
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const [index, setIndex] = useState(0);

  const matches = trigger
    ? sections.filter((s) => s.id !== activeId && s.name.toLowerCase().includes(trigger.query.toLowerCase())).slice(0, 6)
    : [];

  const refresh = useCallback(() => {
    const t = readTrigger();
    setTrigger(t);
    setIndex(0);
  }, []);

  const insert = (sectionId: string, name: string) => {
    if (!trigger || !editor.current) return;
    const range = document.createRange();
    range.setStart(trigger.node, trigger.start);
    range.setEnd(trigger.node, trigger.end);
    range.deleteContents();
    const a = document.createElement("a");
    a.setAttribute("data-section", sectionId);
    a.setAttribute("contenteditable", "false");
    a.textContent = name;
    const space = document.createTextNode(" ");
    range.insertNode(space);
    range.insertNode(a);
    const sel = window.getSelection()!;
    const after = document.createRange();
    after.setStartAfter(space);
    after.collapse(true);
    sel.removeAllRanges();
    sel.addRange(after);
    setTrigger(null);
    onChange(editor.current.innerHTML);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!trigger || matches.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => (i + (e.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      insert(matches[index].id, matches[index].name);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setTrigger(null);
    }
  };

  const onClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a[data-section]");
    if (!a) return;
    e.preventDefault();
    const id = a.getAttribute("data-section")!;
    const st = useStore.getState();
    if (st.sections.some((s) => s.id === id)) st.setActiveSection(id);
  };

  // Marca como rotos los vínculos a secciones que ya no existen y refresca su nombre.
  useEffect(() => {
    editor.current?.querySelectorAll("a[data-section]").forEach((a) => {
      const sec = sections.find((s) => s.id === a.getAttribute("data-section"));
      a.classList.toggle("is-broken", !sec);
      if (sec && a.textContent !== sec.name) a.textContent = sec.name;
    });
  });

  const popup =
    trigger &&
    createPortal(
      <div
        className="anim-pop fixed z-[9800] w-64 rounded-xl border border-line bg-surface p-1 shadow-[var(--shadow-lg)]"
        style={{ left: Math.min(trigger.rect.left, window.innerWidth - 270), top: trigger.rect.bottom + 6 }}
        onMouseDown={(e) => e.preventDefault()}
      >
        <div className="px-2.5 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">Vincular sección</div>
        {matches.length === 0 && <p className="px-2.5 py-2 text-[12.5px] text-muted">Sin coincidencias</p>}
        {matches.map((s, i) => {
          const Icon = getIcon(s.icon);
          return (
            <button
              key={s.id}
              type="button"
              onMouseEnter={() => setIndex(i)}
              onClick={() => insert(s.id, s.name)}
              className={cx(
                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px]",
                i === index ? "bg-accent-soft text-accent" : "text-fg",
              )}
            >
              <Icon size={15} className="shrink-0" />
              <span className="truncate">{s.name}</span>
              {i === index && <CornerDownLeft size={12} className="ml-auto opacity-60" />}
            </button>
          );
        })}
      </div>,
      document.body,
    );

  return { onKeyDown, onKeyUp: refresh, onInputCheck: refresh, onClick, onBlur: () => setTrigger(null), popup };
}
