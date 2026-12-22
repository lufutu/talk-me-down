import { useEffect, useRef } from "react";
import type { Sound } from "./sound.ts";

const never = () => false;

/** Every button makes a small noise, unless it is `isQuiet` now. */
export function useTaps(sound: Sound, isQuiet = never) {
  useEffect(() => {
    const tap = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      // Browsers wait for a click before they allow sound.
      sound.start();
      if (event.target.closest("button, a") && !isQuiet()) sound.sample("tap");
    };
    document.addEventListener("click", tap, true);
    return () => document.removeEventListener("click", tap, true);
  }, [sound, isQuiet]);
}

/** The cabin chime, when a friend comes on board. */
export function useArrivals(sound: Sound, names: string[]) {
  const seen = useRef(new Set<string>());
  // As text, because the list is a new one every few seconds
  const who = JSON.stringify(names);
  useEffect(() => {
    const now = JSON.parse(who) as string[];
    if (now.some((name) => !seen.current.has(name))) sound.sample("chime");
    seen.current = new Set([...seen.current, ...now]);
  }, [who, sound]);
}
