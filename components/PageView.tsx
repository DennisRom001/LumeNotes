"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { pageOrder } from "@/lib/sections";
import { insertBlockInPage, useActiveSection, useStore } from "@/lib/store";
import type { Block } from "@/lib/types";
import { cx } from "@/lib/utils";
import AddBlockMenu from "./AddBlockMenu";
import BlockFrame from "./BlockFrame";

const MIN_H: Partial<Record<Block["type"], string>> = {
  heading: "h-14",
  note: "min-h-[120px]",
  links: "min-h-[120px]",
  todo: "min-h-[120px]",
  database: "min-h-[160px]",
  flow: "h-[440px] grid-rows-[minmax(0,1fr)]",
};

// Modo Página: los bloques del lienzo en columna; el orden sale de su posición en el lienzo.
export default function PageView({ header }: { header: React.ReactNode }) {
  const section = useActiveSection();
  const items = pageOrder(section.blocks);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div
      className="page-mode anim-fade mx-auto w-full max-w-[880px] px-8 pb-48 pt-10"
      onMouseDown={(e) => e.target === e.currentTarget && useStore.getState().select(null)}
    >
      {header}
      <div className="mt-10 flex flex-col gap-8">
        {items.map(({ block, children }) =>
          block.type === "group" ? (
            <div key={block.id} className="relative">
              <div className="absolute inset-0" onMouseDown={() => useStore.getState().select(block.id)}>
                <PageFrame block={block} />
              </div>
              <div className="pointer-events-none relative flex flex-col gap-6 px-5 pb-5 pt-14">
                {children.length === 0 && <p className="text-[13px] text-muted">Grupo vacío</p>}
                {children.map((c) => (
                  <div key={c.id} className="pointer-events-auto">
                    <PageBlock block={c} />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <PageBlock key={block.id} block={block} />
          ),
        )}
      </div>

      <div className="relative mt-8">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex w-full items-center gap-2 rounded-xl border border-dashed border-line px-4 py-3 text-[13.5px] text-muted transition hover:border-accent hover:text-accent"
        >
          <Plus size={15} /> Añadir bloque
          <span className="ml-auto text-[12px]">
            o pulsa <kbd className="rounded border border-line bg-surface px-1.5 font-mono">/</kbd>
          </span>
        </button>
        {menuOpen && (
          <div className="absolute left-0 top-full z-50 mt-2">
            <AddBlockMenu
              onPick={(t) => {
                insertBlockInPage(t);
                setMenuOpen(false);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function PageFrame({ block }: { block: Block }) {
  const selected = useStore((s) => s.selectedId === block.id);
  return <BlockFrame block={block} selected={selected} />;
}

function PageBlock({ block }: { block: Block }) {
  return (
    <div className={cx("relative grid", MIN_H[block.type])} onMouseDown={() => useStore.getState().select(block.id)}>
      <PageFrame block={block} />
    </div>
  );
}
