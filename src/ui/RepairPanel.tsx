import { useImperativeHandle, useRef, type Ref } from "react";
import {
  BUTTONS,
  GREEN_HALF,
  HITS_NEEDED,
  needle,
  REPAIR_SECONDS,
  type Color,
  type Repair,
} from "../game/repairs.ts";
import { Picture } from "./icons.tsx";

export type RepairHandle = { draw: (repair: Repair | null) => void };

const PAINT: Record<Color, string> = {
  red: "#e5483a",
  blue: "#2f7fd6",
  yellow: "#f4bd21",
  green: "#3f9e57",
};
const TITLES = {
  wires: "Sparks! Which wire?",
  buttons: "Autopilot is confused",
  gauge: "The engine coughs",
};
const angle = (value: number) => -80 + value * 160;
const spot = (value: number, radius: number) => {
  const a = (angle(value) * Math.PI) / 180;
  return `${80 + Math.sin(a) * radius} ${82 - Math.cos(a) * radius}`;
};

/**
 * The repair manual. Only the player can read it, so they have to tell Gary.
 * With `onSay` the parts can be clicked as well.
 */
export function RepairPanel({
  ref,
  repair,
  onSay,
}: {
  ref: Ref<RepairHandle>;
  repair: Repair;
  onSay?: (text: string) => void;
}) {
  const hand = useRef<SVGGElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => ({
    draw(now) {
      if (!now) return;
      time.current?.style.setProperty(
        "transform",
        `scaleX(${Math.max(0, now.left / REPAIR_SECONDS)})`,
      );
      if (now.kind !== "gauge") return;
      hand.current?.setAttribute(
        "transform",
        `rotate(${angle(needle(now.clock))} 80 82)`,
      );
      // Fat while it waits for the word, so the player sees that Gary heard.
      hand.current?.setAttribute("stroke-width", now.held > 0 ? "12" : "6");
    },
  }));
  const button = (text: string) => ({
    type: "button" as const,
    disabled: !onSay,
    onClick: () => onSay?.(text),
  });

  return (
    <section
      aria-label="Repair manual"
      className="pop-in pointer-events-auto w-full max-w-sm overflow-hidden rounded-3xl bg-paper text-ink"
    >
      <h2 className="bg-pop px-4 py-1.5 text-center text-lg leading-tight font-bold">
        {TITLES[repair.kind]}
      </h2>
      <span ref={time} className="block h-1.5 origin-left bg-ink" aria-hidden />
      <div className="flex flex-col items-center gap-2 px-4 pt-2 pb-3">
        {repair.kind === "wires" && (
          <>
            <p className="text-center leading-tight font-semibold text-balance">
              {repair.rule}
            </p>
            <div className="flex w-full justify-center gap-2">
              {repair.wires.map((color, i) => {
                const cut = repair.cut.includes(color);
                return (
                  <button
                    key={i}
                    {...button(`Cut the ${color} wire`)}
                    aria-label={`Wire ${i + 1}, ${color}${cut ? ", cut" : ""}`}
                    className="press flex w-16 flex-col items-center rounded-xl pt-1 hover:enabled:bg-ink/10"
                  >
                    <svg viewBox="0 0 40 70" className="h-15 big:h-18">
                      <path
                        d={
                          cut
                            ? "M20 0C28 10 12 16 17 27M23 44C28 52 12 58 20 70"
                            : "M20 0C32 18 8 30 20 42S26 58 20 70"
                        }
                        fill="none"
                        stroke={PAINT[color]}
                        strokeWidth="10"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="text-sm font-bold">{color}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {repair.kind === "buttons" && (
          <>
            <ol className="flex w-full flex-col gap-0.5 leading-tight font-semibold">
              {repair.order.map((name, i) => (
                <li
                  key={name}
                  className={
                    i < repair.done
                      ? "line-through opacity-60"
                      : i === repair.done
                        ? "font-bold"
                        : ""
                  }
                >
                  {i + 1}. Press {BUTTONS[name]}
                </li>
              ))}
            </ol>
            <div className="grid w-full grid-cols-6 gap-1.5">
              {repair.panel.map((name) => (
                <button
                  key={name}
                  {...button(`Press the ${name}`)}
                  aria-label={name}
                  className="press grid min-h-11 place-items-center rounded-xl bg-ink/15 py-1 hover:enabled:bg-ink/30"
                >
                  <Picture name={name} />
                </button>
              ))}
            </div>
          </>
        )}

        {repair.kind === "gauge" && (
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 160 96" className="h-24 big:h-28" aria-hidden>
              <path
                d={`M${spot(0, 66)}A66 66 0 0 1 ${spot(1, 66)}`}
                fill="none"
                stroke="var(--color-ink)"
                strokeOpacity="0.2"
                strokeWidth="18"
              />
              <path
                d={`M${spot(repair.green - GREEN_HALF, 66)}A66 66 0 0 1 ${spot(repair.green + GREEN_HALF, 66)}`}
                fill="none"
                stroke="var(--color-go)"
                strokeWidth="18"
              />
              <g ref={hand} strokeWidth="6">
                <path
                  d="M80 82V20"
                  stroke="var(--color-hot)"
                  strokeLinecap="round"
                />
              </g>
              <circle cx="80" cy="82" r="9" fill="var(--color-ink)" />
            </svg>
            <div className="flex max-w-36 flex-col items-center gap-2 text-center leading-tight font-semibold">
              {onSay ? (
                <button
                  {...button("Hit it!")}
                  className="button press bg-pop text-ink"
                >
                  Hit it!
                </button>
              ) : (
                <p className="text-lg font-bold">In the green, say “hit it!”</p>
              )}
              <p
                role="img"
                aria-label={`${repair.hits} of ${HITS_NEEDED} hits`}
                className="flex gap-2"
              >
                {Array.from({ length: HITS_NEEDED }, (_, i) => (
                  <span
                    key={i}
                    className={`size-5 rounded-full ${i < repair.hits ? "pop-in bg-go" : "bg-ink/20"}`}
                  />
                ))}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
