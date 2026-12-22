import { UsersThreeIcon } from "@phosphor-icons/react";
import { useImperativeHandle, useState, type Ref } from "react";
import {
  JOBS,
  LOW,
  prankText,
  type Job,
  type Place,
  type Thing,
} from "../game/crew.ts";
import { JOB_SIGNS, THING_SIGNS } from "../ui/signs.ts";

/** How well the friends do their jobs, for the player. */
export function Care({
  bars,
  united,
}: {
  bars: { job: Job; value: number }[];
  united: boolean;
}) {
  if (!bars.length) return null;
  return (
    <ul
      aria-label="Crew"
      className={`mt-2 flex w-full gap-1 rounded-2xl p-1.5 big:gap-1.5 big:p-2 ${united ? "bg-go text-ink" : "bg-ink text-paper"}`}
    >
      {bars.map(({ job, value }) => {
        const Sign = JOB_SIGNS[job];
        const low = value < LOW;
        return (
          <li
            key={job}
            role="meter"
            aria-label={JOBS[job].name}
            aria-valuenow={Math.round(value)}
            aria-valuemin={0}
            aria-valuemax={100}
            title={JOBS[job].name}
            className="grid flex-1 justify-items-center gap-1"
          >
            <Sign
              weight="fill"
              className={`size-5 big:size-7 ${low ? "tremble text-[#ff8fbd]" : ""}`}
            />
            <span className="h-1.5 w-full overflow-clip rounded-full bg-paper/30">
              <span
                className={`block h-full origin-left rounded-full transition-transform duration-300 ${low ? "bg-hot" : "bg-paper"}`}
                style={{ transform: `scaleX(${value / 100})` }}
              />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export type SplatsHandle = { show: (thing: Thing, place: Place) => void };
type Splat = { id: number; thing: Thing; place: Place };

/** Something just hit the plane. It does not say who threw it. */
export function Splats({ ref }: { ref: Ref<SplatsHandle> }) {
  const [splats, setSplats] = useState<Splat[]>([]);
  useImperativeHandle(ref, () => ({
    show(thing, place) {
      const id = Math.random();
      setSplats((all) => [...all.slice(-1), { id, thing, place }]);
      setTimeout(
        () => setSplats((all) => all.filter((splat) => splat.id !== id)),
        2600,
      );
    },
  }));
  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-x-0 top-[34%] big:top-[18%] z-10 flex flex-col items-center gap-2 px-3"
    >
      {splats.map(({ id, thing, place }) => {
        const { icon: Sign, color } = THING_SIGNS[thing];
        return (
          <p
            key={id}
            className="splat flex items-center gap-2 rounded-full bg-ink py-1 pr-5 pl-2 text-xl leading-tight font-bold text-paper big:text-3xl"
          >
            <Sign weight="fill" color={color} className="size-10 big:size-14" />
            {prankText(thing, place)}!
          </p>
        );
      })}
    </div>
  );
}

/** Opens the invitation. Says how many friends came. */
export function InviteButton({
  count,
  onClick,
}: {
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={count ? `${count} friends on board` : "Bring friends"}
      className="press flex min-h-11 w-full items-center justify-center gap-2 rounded-[1.1rem] bg-go text-lg leading-none font-bold text-ink"
    >
      <UsersThreeIcon weight="fill" className="size-7" />
      {count ? `${count} on board` : "Bring friends"}
    </button>
  );
}
