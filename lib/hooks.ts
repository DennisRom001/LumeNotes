import { useEffect, useEffectEvent, type RefObject } from "react";

export function useClickOutside(ref: RefObject<HTMLElement | null>, onOutside: () => void, active = true, ignore?: HTMLElement) {
  const handle = useEffectEvent((e: MouseEvent) => {
    const t = e.target as Node;
    if (!ref.current?.contains(t) && !ignore?.contains(t)) onOutside();
  });
  useEffect(() => {
    if (!active) return;
    const listener = (e: MouseEvent) => handle(e);
    window.addEventListener("mousedown", listener);
    return () => window.removeEventListener("mousedown", listener);
  }, [active]);
}
