import {
  AirplaneIcon,
  ArrowBendUpLeftIcon,
  ArrowBendUpRightIcon,
  ArrowFatDownIcon,
  ArrowFatUpIcon,
  FeatherIcon,
  HandPalmIcon,
  HeartIcon,
  LightningIcon,
  MinusIcon,
  SpeedometerIcon,
  TireIcon,
  WarningIcon,
  type Icon,
} from "@phosphor-icons/react";
import { useState } from "react";
import type { Game } from "../game/game.ts";

type Steer = { icon: Icon; text: string; on: (now: Controls) => boolean };
/** Each group has its "stop doing that" in the middle. */
const STEER: { name: string; keys: Steer[] }[] = [
  {
    name: "Turn",
    keys: [
      {
        icon: ArrowBendUpLeftIcon,
        text: "Turn left",
        on: ({ turn }) => turn < 0,
      },
      { icon: AirplaneIcon, text: "Straighten out", on: ({ turn }) => !turn },
      {
        icon: ArrowBendUpRightIcon,
        text: "Turn right",
        on: ({ turn }) => turn > 0,
      },
    ],
  },
  {
    name: "Height",
    keys: [
      { icon: ArrowFatUpIcon, text: "Pull up", on: ({ climb }) => climb > 0 },
      {
        icon: MinusIcon,
        text: "Level off",
        on: ({ climb }) => !climb,
      },
      {
        icon: ArrowFatDownIcon,
        text: "Push down",
        on: ({ climb }) => climb < 0,
      },
    ],
  },
];
/** Things you should probably not say to Gary. */
const BAD_IDEAS = ["Calm down", "Pull the yoke", "Let go", "Look outside"];

export type Controls = {
  hands: Game["hands"];
  gearDown: boolean;
  fast: boolean;
  /** Where Gary holds the wheel now: -1, 0 or 1. */
  turn: number;
  climb: number;
  /** Something kind that Gary has not heard before. */
  kind: string;
  hiccups: boolean;
  /** Changes now and then, to pick another bad idea. */
  tick: number;
};

/** Orders to click, for when typing is too slow. */
export function Quick({
  now,
  hint,
  repairing,
  deciding,
  onSay,
}: {
  now: Controls;
  /** What a good controller would say now. That button waves. */
  hint: string;
  /** On a phone the repair manual needs the room. */
  repairing: boolean;
  /** And so does a decision, but then he still has to steer. */
  deciding: boolean;
  onSay: (text: string) => void;
}) {
  const [gently, setGently] = useState(true);
  const wave = (text: string) => (hint.startsWith(text) ? "nudge" : "");
  const urgent = [
    ...(now.hands === "yoke_out" ? ["Put it back"] : []),
    ...(now.hands === "off" ? ["Hold the wheel"] : []),
    ...(now.hiccups ? ["Boo!"] : []),
  ];
  const actions: { icon: Icon; word: string; text: string }[] = [
    { icon: HeartIcon, word: "Praise", text: now.kind },
    { icon: HandPalmIcon, word: "Slap", text: "Slap the pilot" },
    ...(now.gearDown
      ? []
      : [{ icon: TireIcon, word: "Wheels", text: "Wheels down" }]),
    ...(now.fast
      ? [{ icon: SpeedometerIcon, word: "Slower", text: "Slow down" }]
      : []),
  ];
  const bad = BAD_IDEAS[now.tick % BAD_IDEAS.length];
  const tile =
    "press pointer-events-auto flex h-14 min-w-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 text-xs leading-none font-bold whitespace-nowrap big:h-16 big:min-w-18 big:flex-none big:text-sm";
  return (
    <div className="flex w-full flex-col items-center gap-1.5 flat:flex-row flat:justify-center big:flex-row big:justify-center big:gap-3">
      <div
        className={`flex w-full gap-1.5 flat:w-auto big:w-auto big:gap-3 ${repairing ? "max-big:hidden" : ""}`}
      >
        {STEER.map(({ name, keys }) => (
          <div
            key={name}
            role="group"
            aria-label={name}
            className="pointer-events-auto grid flex-1 grid-cols-3 gap-1 rounded-[1.25rem] bg-paper p-1"
          >
            {keys.map(({ icon: Sign, text, on }, i) => (
              <button
                key={text}
                type="button"
                aria-label={text}
                title={text}
                aria-pressed={on(now)}
                onClick={() =>
                  onSay(gently && i !== 1 ? `${text} gently` : text)
                }
                className={`press grid h-12 min-w-12 place-items-center rounded-2xl big:h-14 big:min-w-15 ${on(now) ? "bg-ink text-paper" : "bg-ink/10 text-ink"} ${wave(text)}`}
              >
                <Sign weight="fill" className="size-7 big:size-8" />
              </button>
            ))}
          </div>
        ))}
      </div>
      <div
        className={`flex w-full justify-center gap-1.5 flat:w-auto big:w-auto ${deciding ? "max-big:hidden" : ""}`}
      >
        <button
          type="button"
          aria-pressed={gently}
          onClick={() => setGently(!gently)}
          className={`${tile} ${repairing ? "max-big:hidden" : ""} ${gently ? "bg-paper text-ink" : "bg-pop text-ink"}`}
        >
          {gently ? (
            <FeatherIcon weight="fill" className="size-6 big:size-7" />
          ) : (
            <LightningIcon weight="fill" className="size-6 big:size-7" />
          )}
          {gently ? "Gently" : "A lot!"}
        </button>
        {urgent.map((text) => (
          <button
            key={text}
            type="button"
            onClick={() => onSay(text)}
            className={`${tile} pop-in bg-pop text-sm whitespace-normal text-ink big:text-base`}
          >
            {text}
          </button>
        ))}
        {actions.map(({ icon: Sign, word, text }) => (
          <button
            key={word}
            type="button"
            title={text}
            onClick={() => onSay(text)}
            className={`${tile} bg-ink text-paper ${wave(text)}`}
          >
            <Sign weight="fill" className="size-6 big:size-7" />
            {word}
          </button>
        ))}
        {!urgent.length && (
          <button
            key={bad}
            type="button"
            onClick={() => onSay(bad)}
            className={`${tile} pop-in bg-ink text-paper max-big:whitespace-normal`}
          >
            <WarningIcon
              weight="fill"
              color="#ffd23f"
              className="size-5 shrink-0 big:size-7"
            />
            {bad}
          </button>
        )}
      </div>
    </div>
  );
}
