import { useImperativeHandle, useState, type Ref } from "react";
import { number } from "../game/points.ts";
import { FindIcon } from "./icons.tsx";

/** Points, combo and clovers of this flight. */
export function Score({
  points,
  combo,
  clovers,
  double,
}: {
  points: number;
  combo: number;
  clovers: number;
  double: boolean;
}) {
  const times = combo * (double ? 2 : 1);
  return (
    <div className="flex items-center gap-1.5 rounded-2xl bg-paper py-1 pr-1.5 pl-3 font-bold tabular-nums big:py-1.5 big:pl-4 big:text-2xl">
      <span aria-label="Points">{number(points)}</span>
      <span
        key={times}
        aria-label="Combo"
        className={`pop-in rounded-xl px-2 ${double ? "bg-[#ffd23f]" : times > 1 ? "bg-hot" : "bg-ink/10"}`}
      >
        ×{times}
      </span>
      {clovers > 0 && (
        <span
          key={`c${clovers}`}
          aria-label={`${clovers} clovers`}
          className="pop-in flex items-center gap-0.5"
        >
          <FindIcon kind="clover" className="size-5 big:size-6" />
          {clovers}
        </span>
      )}
    </div>
  );
}

type Gain = { id: number; points: number; x: number };
export type GainsHandle = { show: (points: number) => void };

/** Points that fly up where they were earned. */
export function Gains({ ref }: { ref: Ref<GainsHandle> }) {
  const [gains, setGains] = useState<Gain[]>([]);
  useImperativeHandle(ref, () => ({
    show(points) {
      const id = Math.random();
      setGains((all) => [...all.slice(-3), { id, points, x: 42 + id * 16 }]);
    },
  }));
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {gains.map(({ id, points, x }) => (
        <span
          key={id}
          onAnimationEnd={() =>
            setGains((all) => all.filter((gain) => gain.id !== id))
          }
          className="gain absolute top-1/2 text-3xl font-bold text-paper big:text-5xl"
          style={{ left: `${x}%` }}
        >
          +{number(points)}
        </span>
      ))}
    </div>
  );
}
