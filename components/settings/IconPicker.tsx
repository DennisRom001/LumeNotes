"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { ICON_NAMES, ICONS } from "@/lib/icons";
import { cx } from "@/lib/utils";
import Popover from "../Popover";

export default function IconPicker({
  anchor, value, onSelect, onClose,
}: { anchor: HTMLElement; value: string; onSelect: (name: string) => void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const names = ICON_NAMES.filter((n) => n.toLowerCase().includes(query.toLowerCase()));

  return (
    <Popover anchor={anchor} width={304} height={300} onClose={onClose} className="flex flex-col p-2">
      <div className="mb-2 flex items-center gap-2 rounded-lg bg-surface-2 px-2.5">
        <Search size={14} className="text-muted" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar icono…"
          className="h-8 w-full bg-transparent text-[13px] outline-none"
        />
      </div>
      <div className="thin-scroll grid flex-1 auto-rows-min grid-cols-8 gap-1 overflow-auto">
        {names.map((n) => {
          const Icon = ICONS[n];
          return (
            <button
              key={n}
              type="button"
              title={n}
              onClick={() => onSelect(n)}
              className={cx(
                "grid aspect-square place-items-center rounded-lg transition-colors",
                n === value ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-fg",
              )}
            >
              <Icon size={17} />
            </button>
          );
        })}
        {names.length === 0 && <p className="col-span-8 py-6 text-center text-[12.5px] text-muted">Sin resultados</p>}
      </div>
    </Popover>
  );
}
