import { MODES, named, type Mode, type Weather } from "../game/modes.ts";
import { TWISTS, type Twist } from "../game/situations.ts";
import { MODE_SIGNS, SKY_SIGNS, TWIST_SIGNS } from "./signs.ts";

/** What is special about this flight, in pictures. */
export function Forecast({
  mode,
  skies,
  twist,
}: {
  mode: Mode;
  skies: Weather[];
  twist: Twist;
}) {
  const words = [
    ...(mode === "normal" ? [] : [MODES[mode].name]),
    named(skies),
    TWISTS[twist].name,
  ].join(", ");
  const Kind = MODE_SIGNS[mode];
  const signs = [
    ...skies.map((sky) => ({ key: sky, ...SKY_SIGNS[sky] })),
    { key: twist, ...TWIST_SIGNS[twist] },
  ];
  return (
    <p
      role="img"
      aria-label={words}
      title={words}
      className="pointer-events-auto flex w-max items-center gap-1.5 rounded-2xl bg-ink px-2 py-1 big:gap-2 big:px-3"
    >
      {mode !== "normal" && (
        <Kind weight="fill" color="#ffffff" className="size-5 big:size-7" />
      )}
      {signs.map(({ key, icon: Sign, color }) => (
        <Sign
          key={key}
          weight="fill"
          color={color}
          className="pop-in size-5 big:size-7"
        />
      ))}
    </p>
  );
}
