import {
  CopyIcon,
  CheckIcon,
  HandPalmIcon,
  HeartIcon,
  HouseIcon,
  TrophyIcon,
  UsersThreeIcon,
  WrenchIcon,
  type Icon,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import type { Result } from "../game/landing.ts";
import { MODES, type Mode } from "../game/modes.ts";
import {
  number,
  rankFor,
  REASONS,
  type Reason,
  type Tally,
} from "../game/points.ts";
import { TWISTS, type Twist } from "../game/situations.ts";
import { STICKERS, type StickerKey } from "../game/stickers.ts";
import { Confetti } from "./Effects.tsx";
import { REASON_SIGNS } from "./signs.ts";

export type Flight = {
  mode: Mode;
  twist: Twist;
  points: number;
  tally: Tally;
  combo: number;
  slaps: number;
  fixed: number;
  broken: number;
  /** Stickers that are new in this browser. */
  fresh: StickerKey[];
  best: number;
  isBest: boolean;
};

/** Counts up to `goal` in about a second. */
function useCount(goal: number) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (shown >= goal) return;
    const step = Math.max(1, Math.ceil(goal / 45));
    const timer = setTimeout(() => setShown(Math.min(goal, shown + step)), 20);
    return () => clearTimeout(timer);
  }, [shown, goal]);
  return shown;
}

export function ResultCard({
  result,
  flight,
  slaps,
  everyone,
  onAgain,
  onHome,
}: {
  result: Result;
  flight: Flight;
  /** Slaps by everyone, ever. */
  slaps: number | undefined;
  everyone: { flights: number; points: number[] } | undefined;
  onAgain: () => void;
  onHome: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const points = useCount(flight.points);
  const others = everyone?.points ?? [];
  const beaten = others.filter((other) => other < flight.points).length;
  const facts: { icon: Icon; short: string; words: string }[] = [
    { icon: UsersThreeIcon, short: "42/42", words: "42 of 42 passengers safe" },
    {
      icon: HeartIcon,
      short: `${result.trust}%`,
      words: `Gary trusts you ${result.trust}%`,
    },
    ...(flight.broken
      ? [
          {
            icon: WrenchIcon,
            short: `${flight.fixed}/${flight.broken}`,
            words: `${flight.fixed} of ${flight.broken} things repaired`,
          },
        ]
      : []),
    ...(flight.slaps
      ? [
          {
            icon: HandPalmIcon,
            short: `×${flight.slaps}`,
            words: `Pilot slapped ${flight.slaps === 1 ? "once" : `${flight.slaps} times`}${slaps ? `, and ${number(slaps)} times by all players` : ""}`,
          },
        ]
      : []),
  ];
  const earned = (Object.entries(flight.tally) as [Reason, number][]).filter(
    ([, value]) => value > 0,
  );
  const where = `${MODES[flight.mode].name}, ${TWISTS[flight.twist].name.toLowerCase()}`;
  const copy = async () => {
    const text = `Talk Me Down: "${result.title}" I got ${number(flight.points)} points and a ${result.grade} (${where}). Gary trusts me ${result.trust}%.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="absolute inset-0 flex items-end overflow-y-auto p-3 big:items-center big:p-6">
      {result.outcome === "runway" && <Confetti />}
      <div className="relative z-10 flex w-full max-w-md flat:max-w-sm flex-col gap-3">
        <section className="pop-in relative rounded-[2rem] bg-paper p-4 flat:p-3 big:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl leading-none font-bold uppercase flat:text-xl big:text-4xl">
                {result.title}
              </h2>
              <p className="mt-1.5 leading-tight font-medium flat:text-sm big:text-lg">
                {result.note}
              </p>
            </div>
            <p
              aria-label={`Grade ${result.grade}`}
              className="stamp shrink-0 rounded-2xl bg-ink px-4 py-1 text-4xl font-bold text-paper flat:text-3xl big:text-5xl"
            >
              {result.grade}
            </p>
          </div>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-3 border-t-4 border-ink pt-1.5 big:mt-4 big:pt-3">
            <span className="text-4xl leading-none font-bold tabular-nums big:text-6xl">
              {number(points)}
            </span>
            <span className="font-bold big:text-xl">
              {rankFor(flight.points)}
            </span>
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-bold tabular-nums big:text-base">
            <TrophyIcon weight="fill" color="#d99400" className="size-5" />
            {flight.isBest ? "New best!" : number(flight.best)}
            {others.length > 4 &&
              `, better than ${Math.round((beaten / others.length) * 100)}% of flights`}
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5 flat:mt-1.5 big:mt-4 big:gap-2">
            {earned.map(([reason, value], i) => {
              const { icon: Sign, word } = REASON_SIGNS[reason];
              return (
                <li
                  key={reason}
                  title={REASONS[reason]}
                  className="pop-in flex flex-[1_0_30%] flex-col items-center rounded-2xl bg-ink/10 px-1 py-1.5 leading-none flat:flex-row flat:justify-center flat:gap-1.5 big:py-2.5"
                  style={{ animationDelay: `${0.25 + i * 0.12}s` }}
                >
                  <Sign weight="fill" className="size-6 big:size-7" />
                  <span className="mt-0.5 font-bold tabular-nums big:text-xl">
                    {number(value)}
                  </span>
                  <span className="mt-0.5 text-xs font-semibold flat:hidden big:text-sm">
                    {word}
                  </span>
                </li>
              );
            })}
          </ul>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 flat:hidden big:mt-3">
            {facts.map(({ icon: Sign, short, words }) => (
              <li
                key={words}
                title={words}
                className="flex items-center gap-1 font-bold tabular-nums big:text-lg"
              >
                <Sign
                  weight="fill"
                  aria-label={words}
                  className="size-5 text-hot big:size-6"
                />
                {short}
              </li>
            ))}
          </ul>
          {flight.fresh.length > 0 && (
            <ul
              aria-label="New stickers"
              className="mt-2 flex flex-wrap gap-1.5 big:mt-3"
            >
              {flight.fresh.slice(0, 4).map((key, i) => (
                <li
                  key={key}
                  title={STICKERS[key].about}
                  className="stamp rounded-xl bg-[#ffd23f] px-2.5 py-1 text-sm leading-tight font-bold"
                  style={{
                    animationDelay: `${0.9 + i * 0.25}s`,
                    rotate: `${i % 2 ? 2 : -2}deg`,
                  }}
                >
                  {STICKERS[key].name}
                </li>
              ))}
              {flight.fresh.length > 4 && (
                <li className="self-center text-sm font-bold">
                  +{flight.fresh.length - 4} more
                </li>
              )}
            </ul>
          )}
        </section>
        <div className="grid grid-cols-[1fr_auto_auto] gap-2.5">
          <button
            type="button"
            onClick={onAgain}
            className="button press bg-pop text-ink"
          >
            Fly again
          </button>
          <button
            type="button"
            onClick={() => void copy()}
            aria-label={copied ? "Copied" : "Copy the result"}
            title="Copy the result"
            className="press grid w-15 place-items-center rounded-[1.1rem] bg-ink text-paper"
          >
            {copied ? (
              <CheckIcon weight="bold" className="pop-in size-7" />
            ) : (
              <CopyIcon weight="fill" className="size-7" />
            )}
          </button>
          <button
            type="button"
            onClick={onHome}
            aria-label="Home"
            title="Home"
            className="press grid w-15 place-items-center rounded-[1.1rem] bg-ink text-paper"
          >
            <HouseIcon weight="fill" className="size-7" />
          </button>
        </div>
      </div>
    </div>
  );
}
