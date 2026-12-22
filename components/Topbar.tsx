"use client";

import { useRef, useState } from "react";
import { Moon, Plus, Sun } from "lucide-react";
import logo from "@/public/icon-192.png";
import { useClickOutside } from "@/lib/hooks";
import { addBlockAtViewportCenter, useActiveSection, useSettings, useStore } from "@/lib/store";
import { resolveDark } from "@/lib/utils";
import AddBlockMenu from "./AddBlockMenu";
import SectionControls, { CONTROL } from "./SectionControls";

export default function Topbar() {
  const section = useActiveSection();
  const settings = useSettings();
  const setSettings = useStore((s) => s.setSettings);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isDark = resolveDark(settings.theme);

  useClickOutside(menuRef, () => setMenuOpen(false), menuOpen);

  return (
    <header className="relative z-[6000] flex h-14 shrink-0 items-center justify-between gap-4 px-6">
      <div className="flex min-w-0 items-center gap-2.5 text-[14px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo.src} alt="LumeNotes" width={34} height={34} className="size-[34px] shrink-0 rounded-lg dark:bg-[#eceee9]" />
        <span className="text-muted max-sm:hidden">Workspace</span>
        <span className="text-muted/70 max-sm:hidden">/</span>
        <span className="truncate font-semibold">{section.name || "Sin título"}</span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <SectionControls />
        <button
          type="button"
          title="Cambiar tema"
          aria-label="Cambiar tema"
          onClick={() => setSettings({ theme: isDark ? "light" : "dark" })}
          className={`${CONTROL} w-9 justify-center text-muted hover:text-fg`}
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        {section.kind !== "flow" && (
          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label="Añadir bloque"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3 text-[13px] font-medium text-accent-fg shadow-sm transition hover:brightness-110 active:scale-[0.98]"
            >
              <Plus size={16} /> <span className="max-lg:hidden">Añadir bloque</span>
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-11">
                <AddBlockMenu
                  onPick={(t) => {
                    addBlockAtViewportCenter(t);
                    setMenuOpen(false);
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
