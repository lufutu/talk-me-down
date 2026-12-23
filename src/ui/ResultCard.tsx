import {
  CopyIcon,
  FilmSlateIcon,
  CheckIcon,
  HandPalmIcon,
  HeartIcon,
  HouseIcon,
  TrophyIcon,
  UsersThreeIcon,
  WrenchIcon,
  XIcon,
  type Icon,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { ALL_ENDINGS } from "../game/endings.ts";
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
import { Blame } from "../crew/Blame.tsx";
import type { Party } from "../crew/party.ts";
import type { Member } from "../crew/room.ts";
import { Emotes, Log, TalkBar, VoiceButton } from "../crew/Talk.tsx";
import type { Sound } from "../sound/sound.ts";
import { SoundButtons } from "./Hud.tsx";
import { PassportIcon } from "./icons.tsx";
import { pictureOf, REASON_SIGNS } from "./signs.ts";

export type Flight = {
  mode: Mode;
  twist: Twist;
  points: number;
  tally: Tally;
  combo: number;
  slaps: number;
  fixed: number;
  broken: number;
};
/** What only the player has: records of this browser. */
export type Mine = {
  best: number;
  isBest: boolean;
  /** How many endings this player has seen, and whether this one is new. */
  endings: number;
  isNew: boolean;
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

/** The end of a flight. The player and the friends see the same card. */
export function ResultCard({
  result,
  flight,
  mine,
  slaps,
  everyone,
  crew,
  sound,
  waiting = "",
  fresh = [],
  stickers = [],
  onPassport,
  onAgain,
  onHome,
}: {
  result: Pick<Result, "outcome" | "title" | "note" | "grade" | "trust">;
  flight: Flight;
  mine?: Mine;
  /** Slaps by everyone, ever. */
  slaps?: number;
  everyone?: { flights: number; points: number[] };
  /** The room, when friends came along. */
  crew?: { code: string; flight: number; party: Party; people: Member[] };
  sound: Sound;
  /** What a friend reads in the place of the button for the next flight. */
  waiting?: string;
  /** Stickers of this flight, and those that are new for whoever looks. */
  stickers?: StickerKey[];
  fresh?: StickerKey[];
  onPassport: () => void;
  onAgain?: () => void;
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
      words: `Gary trusts ${mine ? "you" : "the tower"} ${result.trust}%`,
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
  const earned = (Object.keys(REASONS) as Reason[])
    .map((reason) => [reason, flight.tally[reason]] as const)
    .filter(([, value]) => value > 0);
  const where = `${MODES[flight.mode].name}, ${TWISTS[flight.twist].name.toLowerCase()}`;
  const copy = async () => {
    const text = `Talk Me Down: "${result.title}" ${crew ? "We" : "I"} got ${number(flight.points)} points and a ${result.grade} (${where}). Gary trusts ${mine ? "me" : "the tower"} ${result.trust}%.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="absolute inset-0 flex overflow-y-auto p-3 big:p-6">
      {result.outcome === "runway" && <Confetti />}
      <div className="relative z-10 mt-auto flex w-full max-w-md flat:max-w-sm flex-col gap-3 flat:gap-2 big:my-auto">
        <section className="pop-in relative rounded-[2rem] bg-paper p-4 flat:p-3 big:p-7">
          {mine?.isNew && (
            <p className="stamp absolute -top-4 left-5 z-10 flex -rotate-3 items-center gap-1.5 rounded-xl bg-[#ffd23f] px-2.5 py-1 leading-none font-bold tabular-nums big:text-xl">
              <FilmSlateIcon weight="fill" className="size-5 big:size-6" />
              New ending! {mine.endings}/{ALL_ENDINGS.length}
            </p>
          )}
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
          {mine && (
            <p className="mt-1 flex items-center gap-1.5 text-sm font-bold tabular-nums big:text-base">
              <TrophyIcon weight="fill" color="#d99400" className="size-5" />
              {mine.isBest ? "New best!" : number(mine.best)}
              {others.length > 4 &&
                `, better than ${Math.round((beaten / others.length) * 100)}% of flights`}
            </p>
          )}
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
          {crew && (
            <div className="mt-2 big:mt-3">
              <Blame {...crew} />
            </div>
          )}
        </section>
        {crew && (
          <div className="flat:hidden">
            <Emotes party={crew.party} />
          </div>
        )}
        <button
          type="button"
          onClick={onPassport}
          className="press relative flex min-h-15 items-center gap-1 rounded-[1.1rem] bg-[#7a4bf0] py-1 pr-3 pl-17 text-left text-lg leading-tight font-bold text-paper big:text-xl"
        >
          <PassportIcon className="absolute -top-2 left-1.5 h-17 -rotate-8" />
          <span className="mr-auto">
            {fresh.length > 1
              ? `${fresh.length} new stickers!`
              : fresh.length
                ? "New sticker!"
                : "Passport"}
          </span>
          {(fresh.length ? fresh : stickers).slice(0, 3).map((key, i) => (
            <img
              key={key}
              src={pictureOf(key)}
              alt={STICKERS[key].name}
              title={STICKERS[key].about}
              className="sticker stamp -my-2 -ml-3 size-16 big:size-18"
              style={{
                animationDelay: `${0.9 + i * 0.25}s`,
                rotate: `${i % 2 ? 7 : -7}deg`,
              }}
            />
          ))}
        </button>
        <div className="grid grid-cols-[1fr_auto_auto] gap-2.5">
          {onAgain ? (
            <button
              type="button"
              onClick={onAgain}
              className="button press bg-pop text-ink"
            >
              Fly again
            </button>
          ) : (
            <p
              role="status"
              className="grid min-h-14 place-items-center rounded-[1.1rem] bg-ink px-3 text-center leading-tight font-bold text-paper"
            >
              {waiting}
            </p>
          )}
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
            aria-label={onAgain ? "Home" : "Back to the cockpit"}
            title={onAgain ? "Home" : "Back to the cockpit"}
            className="press grid w-15 place-items-center rounded-[1.1rem] bg-ink text-paper"
          >
            {onAgain ? (
              <HouseIcon weight="fill" className="size-7" />
            ) : (
              <XIcon weight="bold" className="size-7" />
            )}
          </button>
        </div>
      </div>
      <div className="absolute top-3 right-3 z-10 flex gap-2 big:top-5 big:right-5">
        {crew && (
          <div className="wide:hidden">
            <VoiceButton party={crew.party} small />
          </div>
        )}
        <SoundButtons sound={sound} />
      </div>
      {crew && (
        <div className="absolute right-3 bottom-3 z-10 hidden w-84 flat:block">
          <Emotes party={crew.party} />
        </div>
      )}
      {crew && (
        <div className="absolute right-5 bottom-5 z-10 hidden w-96 grid-cols-1 gap-2 wide:grid">
          <Log
            party={crew.party}
            className="max-h-26 transition-[max-height] hover:max-h-80 focus:max-h-80"
          />
          <TalkBar party={crew.party} />
        </div>
      )}
    </div>
  );
}
