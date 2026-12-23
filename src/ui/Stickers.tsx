import { ArrowsClockwiseIcon, XIcon } from "@phosphor-icons/react";
import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { STICKERS } from "../game/stickers.ts";
import type { Stuck } from "./records.ts";
import { pictureOf } from "./signs.ts";

const SIZES = [0.55, 2] as const;
const sized = (size: number) => Math.min(SIZES[1], Math.max(SIZES[0], size));

/** One sticker on a page. The one that is picked can turn and grow. */
export function StuckSticker({
  one,
  picked,
  held,
  onPick,
  onLift,
  onPeel,
  onChange,
}: {
  one: Stuck;
  picked: boolean;
  /** It is in the hand, so it is not here. */
  held: boolean;
  onPick: () => void;
  onLift: (event: PointerEvent<HTMLElement>) => void;
  onPeel: () => void;
  onChange: (news: Partial<Stuck>) => void;
}) {
  const whole = useRef<HTMLDivElement>(null);
  const { key, x, y, turn, size } = one;
  const onKey = (event: KeyboardEvent) => {
    const step = {
      ArrowLeft: { x: x - 2 },
      ArrowRight: { x: x + 2 },
      ArrowUp: { y: y - 2 },
      ArrowDown: { y: y + 2 },
      "+": { size: sized(size + 0.1) },
      "=": { size: sized(size + 0.1) },
      "-": { size: sized(size - 0.1) },
      "[": { turn: turn - 8 },
      "]": { turn: turn + 8 },
    }[event.key];
    if (event.key === "Delete" || event.key === "Backspace") onPeel();
    else if (step) onChange(step);
    else return;
    event.preventDefault();
  };
  /** Pulls the corner: round the middle to turn it, away from it to grow. */
  const twist = (event: PointerEvent<HTMLElement>) => {
    const from = event.currentTarget;
    const box = whole.current!.getBoundingClientRect();
    const middle = [box.left + box.width / 2, box.top + box.height / 2];
    const look = ({
      clientX,
      clientY,
    }: Pick<globalThis.PointerEvent, "clientX" | "clientY">) => {
      const [dx, dy] = [clientX - middle[0], clientY - middle[1]];
      return { far: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) * 57.3 };
    };
    const start = look(event);
    const move = (now: globalThis.PointerEvent) => {
      const { far, angle } = look(now);
      onChange({
        turn: Math.round(turn + angle - start.angle),
        size: sized((size * far) / start.far),
      });
    };
    from.setPointerCapture(event.pointerId);
    from.addEventListener("pointermove", move);
    from.addEventListener(
      "lostpointercapture",
      () => from.removeEventListener("pointermove", move),
      { once: true },
    );
  };
  const corner =
    "absolute grid size-10 place-items-center rounded-full border-3 border-paper";
  return (
    <div
      ref={whole}
      data-sticker
      className={`absolute aspect-square ${picked ? "z-10" : ""} ${held ? "opacity-0" : ""}`}
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: `${(100 / 3) * size}%`,
        transform: `translate(-50%, -50%) rotate(${turn}deg)`,
      }}
    >
      <button
        type="button"
        aria-label={`${STICKERS[key].name}. Arrows move it, plus and minus change the size, brackets turn it, Delete takes it off`}
        aria-pressed={picked}
        onPointerDown={onLift}
        onClick={onPick}
        onFocus={(event) =>
          event.currentTarget.matches(":focus-visible") && onPick()
        }
        onKeyDown={onKey}
        className={`sticker-spot size-full cursor-grab touch-none rounded-3xl ${picked ? "outline-3 outline-offset-0 outline-hot outline-dashed" : ""}`}
      >
        <img
          src={pictureOf(key)}
          alt=""
          draggable={false}
          className="sticker slapped pointer-events-none size-full"
        />
      </button>
      {picked && (
        <>
          <button
            type="button"
            aria-label="Take it off"
            onClick={onPeel}
            className={`${corner} -top-4 -left-4 bg-hot text-paper`}
          >
            <XIcon weight="bold" className="size-5" />
          </button>
          <span
            onPointerDown={twist}
            className={`${corner} -right-4 -bottom-4 cursor-nwse-resize touch-none bg-pop text-ink`}
          >
            <ArrowsClockwiseIcon weight="bold" className="size-5" />
          </span>
        </>
      )}
    </div>
  );
}
