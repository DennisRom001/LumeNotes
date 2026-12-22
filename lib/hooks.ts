import { useEffect, useEffectEvent, type RefObject } from "react";

export function useClickOutside(ref: RefObject<HTMLElement | null>, onOutside: () => void, active = true) {
  const handle = useEffectEvent((e: MouseEvent) => {
    if (!ref.current?.contains(e.target as Node)) onOutside();
  });
  useEffect(() => {
    if (!active) return;
    const listener = (e: MouseEvent) => handle(e);
    window.addEventListener("mousedown", listener);
    return () => window.removeEventListener("mousedown", listener);
  }, [active]);
}
