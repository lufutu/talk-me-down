import { ArrowFatUpIcon } from "@phosphor-icons/react";
import type { Ref } from "react";
import type { Way } from "../game/hazards.ts";

export type Threat = { way: Way; seconds: number };
const TURN: Record<Way, number> = { over: 0, right: 90, under: 180, left: 270 };
const SAY: Record<Way, string> = {
  over: "Go over",
  right: "Go right",
  under: "Go under",
  left: "Go left",
};

/**
 * A frame around the camera in the nose of the plane, for as long as something
 * is in the way. The picture itself is drawn by the stage behind the page.
 */
export function NoseCam({
  ref,
  threat: { way, seconds },
  onDodge,
}: {
  /** The hole in the frame. */
  ref: Ref<HTMLDivElement>;
  threat: Threat;
  /** Without this the order has to be said out loud. */
  onDodge?: () => void;
}) {
  const close = seconds < 6;
  const Frame = onDodge ? "button" : "div";
  return (
    <Frame
      {...(onDodge ? { type: "button" as const, onClick: onDodge } : {})}
      aria-label={`Something is in the way. ${SAY[way]}`}
      className={`pointer-events-auto relative block h-28 w-40 rounded-3xl border-[7px] transition-colors flat:h-24 flat:w-36 big:h-42 big:w-66 big:border-[9px] ${close ? "border-hot" : "border-ink"}`}
    >
      <div ref={ref} className="absolute inset-0" />
      {/* Rounds the corners of the picture, which is a rectangle */}
      <div
        className={`absolute -inset-px rounded-[1.1rem] shadow-[0_0_0_7px] ${close ? "shadow-hot" : "shadow-ink"} [clip-path:inset(0)]`}
      />
      <span
        className={`absolute -right-4 -bottom-4 grid size-13 place-items-center rounded-full bg-pop text-ink big:size-18 ${close ? "tremble" : ""}`}
      >
        <ArrowFatUpIcon
          key={way}
          weight="fill"
          className="size-8 big:size-11"
          style={{ rotate: `${TURN[way]}deg` }}
        />
      </span>
      <span className="absolute top-1 left-2 text-2xl leading-none font-bold text-paper tabular-nums [-webkit-text-stroke:5px_var(--color-ink)] [paint-order:stroke_fill] big:text-4xl">
        {Math.ceil(seconds)}
      </span>
    </Frame>
  );
}
