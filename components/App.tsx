"use client";

import { useEffect, useState } from "react";
import { ACCENTS } from "@/lib/defaults";
import { useActiveSection, useSettings } from "@/lib/store";
import Canvas from "./Canvas";
import CommandPalette from "./CommandPalette";
import FlowView from "./flow/FlowView";
import Pill from "./Pill";
import Topbar from "./Topbar";
import SettingsModal from "./settings/SettingsModal";

const FONT_SIZES = { sm: "14.5px", md: "16px", lg: "17.5px" } as const;

export default function App() {
  const settings = useSettings();
  const isFlow = useActiveSection().kind === "flow";
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      root.classList.toggle("dark", settings.theme === "dark" || (settings.theme === "system" && mq.matches));
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings.theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--accent", ACCENTS[settings.accent]);
    // El blanco no se lee sobre el amarillo.
    root.style.setProperty("--accent-fg", settings.accent === "yellow" ? "#241c08" : "#ffffff");
    root.style.fontSize = FONT_SIZES[settings.fontScale];
  }, [settings.accent, settings.fontScale]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === ",") {
        e.preventDefault();
        setSettingsOpen(true);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Con el dock fijo arriba, o a la izquierda con etiquetas, se le reserva su franja.
  const dockFixed = !settings.pillAutoHide;
  const reserve = {
    paddingTop: dockFixed && settings.pillPosition === "top" ? 60 : undefined,
    paddingLeft: dockFixed && settings.pillPosition === "left" && settings.pillMode === "expanded" ? 72 : undefined,
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg text-fg" style={reserve}>
      <Topbar />
      {isFlow ? <FlowView /> : <Canvas />}
      <Pill onOpenSettings={() => setSettingsOpen(true)} />
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {paletteOpen && (
        <CommandPalette
          onClose={() => setPaletteOpen(false)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}
    </div>
  );
}
