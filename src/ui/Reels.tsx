import { useEffect, useState } from "react";
import { ALL_WEATHER, named, type Weather } from "../game/modes.ts";
import { ALL_TWISTS, TWISTS, type Twist } from "../game/situations.ts";
import { SKY_SIGNS, TWIST_SIGNS, type Sign } from "./signs.ts";

const SKIES = ALL_WEATHER.map((name) => SKY_SIGNS[name]);
const EXTRAS = ALL_TWISTS.map((name) => TWIST_SIGNS[name]);
/** Seconds until the two reels stop. */
const STOPS = [0.9, 1.6];

function Reel({
  options,
  result,
  name,
  about,
  stopped,
  tick,
}: {
  options: Sign[];
  result: Sign[];
  name: string;
  about?: string;
  stopped: boolean;
  tick: number;
}) {
  const signs = stopped ? result : [options[tick % options.length]];
  return (
    <div className="flex-1 rounded-3xl bg-ink p-3 text-center text-paper flat:flex flat:items-center flat:justify-center flat:gap-2 flat:p-2">
      <p
        key={stopped ? "stop" : tick}
        className={`flex h-14 items-center justify-center gap-1 flat:h-9 big:h-20 ${stopped ? "pop-in" : "reel"}`}
        aria-hidden
      >
        {signs.map(({ icon: Sign, color }, i) => (
          <Sign
            key={i}
            weight="fill"
            color={color}
            className={
              signs.length > 2
                ? "size-10 flat:size-7 big:size-14"
                : "size-14 flat:size-9 big:size-20"
            }
          />
        ))}
      </p>
      <p
        className={`text-lg leading-tight font-bold text-balance flat:text-sm big:text-xl ${stopped ? "" : "opacity-0"}`}
      >
        {name}
        {about && (
          <span className="block text-sm font-medium flat:text-xs big:text-base">
            {about}
          </span>
        )}
      </p>
    </div>
  );
}

/** Rolls the weather and the twist, like a slot machine. */
export function Reels({
  skies,
  twist,
  onStop,
}: {
  skies: Weather[];
  twist: Twist;
  onStop: () => void;
}) {
  const [tick, setTick] = useState(() =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ? 99 : 0,
  );
  const time = tick * 0.09;
  const done = time > STOPS[1];
  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => {
      setTick(tick + 1);
      const next = (tick + 1) * 0.09;
      if (STOPS.some((stop) => time <= stop && next > stop)) onStop();
    }, 90);
    return () => clearTimeout(timer);
  }, [tick, time, done, onStop]);
  return (
    <section
      aria-label="Today's flight"
      className="pop-in flex w-full max-w-md gap-2 rounded-[2rem] bg-paper p-2"
    >
      <Reel
        options={SKIES}
        result={skies.map((sky) => SKY_SIGNS[sky])}
        name={named(skies)}
        stopped={time > STOPS[0]}
        tick={tick}
      />
      <Reel
        options={EXTRAS}
        result={[TWIST_SIGNS[twist]]}
        name={TWISTS[twist].name}
        about={TWISTS[twist].about}
        stopped={done}
        tick={tick + 3}
      />
    </section>
  );
}
