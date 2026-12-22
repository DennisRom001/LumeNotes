"use client";

import { useEffect, useRef } from "react";
import { Paperclip, StickyNote } from "lucide-react";
import { useStore } from "@/lib/store";
import type { BlockOf } from "@/lib/types";
import { cx, sanitizeHtml } from "@/lib/utils";
import BlockHeader from "./BlockHeader";
import { useSectionLinks } from "./SectionLinks";

export default function NoteBlock({ block }: { block: BlockOf<"note"> }) {
  const updateBlockData = useStore((s) => s.updateBlockData);
  const { title, html, color, variant } = block.data;
  const postit = variant === "postit";

  return (
    <div
      className={cx(
        `paper-${color} flex h-full w-full flex-col overflow-hidden rounded-xl border shadow-[var(--shadow)]`,
        postit ? "border-[color-mix(in_oklab,var(--tint)_40%,transparent)] bg-[var(--paper)]" : "border-line bg-card",
      )}
    >
      <BlockHeader
        icon={postit ? Paperclip : StickyNote}
        value={title}
        placeholder="Título"
        onChange={(v) => updateBlockData(block.id, { title: v })}
      />
      <RichText
        html={html}
        onChange={(v) => updateBlockData(block.id, { html: v })}
        autoFocus={useStore.getState().lastAddedId === block.id && !html}
      />
    </div>
  );
}

function RichText({ html, onChange, autoFocus }: { html: string; onChange: (html: string) => void; autoFocus: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  // Sólo sincroniza desde el store cuando el editor no tiene el foco (evita saltos del cursor).
  useEffect(() => {
    const el = ref.current;
    if (!el || document.activeElement === el) return;
    const clean = sanitizeHtml(html);
    if (el.innerHTML !== clean) el.innerHTML = clean;
  }, [html]);

  const links = useSectionLinks(ref, onChange);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
    {links.popup}
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      data-placeholder="Escribe algo…"
      onInput={(e) => {
        onChange(e.currentTarget.innerHTML === "<br>" ? "" : e.currentTarget.innerHTML);
        links.onInputCheck();
      }}
      onKeyDown={links.onKeyDown}
      onKeyUp={(e) => !["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].includes(e.key) && links.onKeyUp()}
      onClick={links.onClick}
      onBlur={links.onBlur}
      onPaste={(e) => {
        // Pegar como texto plano para no arrastrar estilos externos.
        e.preventDefault();
        document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
      }}
      onDoubleClick={(e) => e.stopPropagation()}
      className="rte thin-scroll flex-1 cursor-text overflow-auto px-4 py-3 text-[14px] leading-relaxed text-fg/90"
    />
    </>
  );
}
