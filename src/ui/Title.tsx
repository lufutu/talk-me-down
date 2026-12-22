import {
  KeyboardIcon,
  MicrophoneIcon,
  QuestionIcon,
  StickerIcon,
  TrophyIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { useRef } from "react";
import { MODES, type Mode } from "../game/modes.ts";
import { number } from "../game/points.ts";
import { STICKERS } from "../game/stickers.ts";
import type { CallStep } from "../voice/listen.ts";
import { Calling } from "./Calling.tsx";
import { InviteButton } from "../crew/Hud.tsx";
import type { Party } from "../crew/party.ts";
import { Emotes, Log, TalkBar } from "../crew/Talk.tsx";
import { HowTo } from "./HowTo.tsx";
import type { Sound } from "../sound/sound.ts";
import { Album } from "./Album.tsx";
import { Booth } from "./Booth.tsx";
import { Bubble, SoundButtons } from "./Hud.tsx";
import { Logo } from "./Logo.tsx";
import type { Records } from "./records.ts";
import { MODE_SIGNS } from "./signs.ts";

export type Choice = { mode: Mode };

/** One picture for each kind of flight. Only the chosen one says its name. */
function Modes({
  value,
  short,
  onPick,
}: {
  value: Mode;
  /** Leaves more of the cockpit to see on a phone. */
  short: boolean;
  onPick: (mode: Mode) => void;
}) {
  const { name, about } = MODES[value];
  return (
    <fieldset
      className={`w-full max-w-sm ${short ? "flat:max-w-[calc(50%-0.7rem)]" : ""} rounded-[1.75rem] bg-paper p-2 pb-2.5 text-center`}
    >
      <legend className="sr-only">Kind of flight</legend>
      <div className="grid grid-cols-5 gap-1.5">
        {(Object.keys(MODES) as Mode[]).map((mode) => {
          const Sign = MODE_SIGNS[mode];
          return (
            <label
              key={mode}
              title={MODES[mode].name}
              className="press grid h-13 cursor-pointer place-items-center rounded-2xl bg-ink/10 has-checked:bg-ink has-checked:text-[#ffd23f] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-hot flat:h-11 big:h-15"
            >
              <input
                type="radio"
                name="mode"
                aria-label={MODES[mode].name}
                checked={mode === value}
                onChange={() => onPick(mode)}
                className="sr-only"
              />
              <Sign weight="fill" className="size-7 big:size-9" />
            </label>
          );
        })}
      </div>
      <p key={value} className="pop-in mt-2 leading-none" aria-live="polite">
        <span className="text-xl font-bold big:text-2xl">{name}</span>
        <span
          className={`mt-1 block text-sm font-medium big:text-base ${short ? "max-big:hidden" : ""}`}
        >
          {about}
        </span>
      </p>
    </fieldset>
  );
}

export function Title({
  calling,
  problem,
  choice,
  records,
  line,
  friends,
  party,
  sound,
  onInvite,
  onChoose,
  onTalk,
  onType,
  onCancel,
}: {
  /** What the call waits for, or null when nobody is calling. */
  calling: CallStep | null;
  problem: string;
  choice: Choice;
  records: Records;
  /** What Gary says. He tells the story, so nothing else has to. */
  line: string;
  /** How many friends are on board. */
  friends: number;
  /** What friends say to each other, once there are any. */
  party: Party | null;
  sound: Sound;
  onInvite: () => void;
  onChoose: (choice: Choice) => void;
  onTalk: () => void;
  onType: () => void;
  onCancel: () => void;
}) {
  const help = useRef<HTMLDialogElement>(null);
  return (
    <div className="absolute inset-0 flex flex-col items-center p-3 big:p-5">
      <div className="title-top">
        {records.flights > 0 ? (
          <div className="flex w-max gap-2">
            <p className="flex h-11 w-max items-center gap-3 rounded-2xl bg-ink px-3 font-bold text-paper tabular-nums big:text-xl">
              <span
                className="hidden items-center gap-1.5 flat:flex big:flex"
                aria-label={`Best flight ${number(records.best)}`}
              >
                <TrophyIcon
                  weight="fill"
                  color="#ffd23f"
                  className="size-5 big:size-6"
                />
                {number(records.best)}
              </span>
              <span
                className={`items-center gap-1.5 ${party ? "hidden flat:flex big:flex" : "flex"}`}
                aria-label={`${records.stickers.length} of ${Object.keys(STICKERS).length} stickers`}
              >
                <StickerIcon
                  weight="fill"
                  color="#ff8fbd"
                  className="size-5 big:size-6"
                />
                {records.stickers.length}/{Object.keys(STICKERS).length}
              </span>
            </p>
            <Album seen={records.endings} />
          </div>
        ) : (
          <span />
        )}
        <div className="flex justify-end gap-2 [grid-area:tools]">
          {party && (
            <button
              type="button"
              onClick={onInvite}
              aria-label={`${friends} friends on board`}
              className="press flex h-11 items-center gap-1.5 rounded-2xl bg-go px-3 text-lg font-bold big:hidden"
            >
              <UsersThreeIcon weight="fill" className="size-6" />
              {friends}
            </button>
          )}
          <SoundButtons sound={sound} />
          <button
            type="button"
            aria-label="How to play"
            onClick={() => help.current?.showModal()}
            className={`press grid size-11 place-items-center rounded-2xl bg-ink text-paper ${records.flights ? "" : "nudge"}`}
          >
            <QuestionIcon weight="bold" className="size-6" />
          </button>
        </div>
        <div
          className={`mx-auto w-full max-w-[19rem] [grid-area:logo] big:max-w-none max-big:[@media(height<45rem)]:max-w-[13.5rem] ${party ? "origin-top max-big:hidden big:scale-60" : ""}`}
        >
          <Logo />
        </div>
        <div
          className={`mt-1 [grid-area:says] ${party ? "max-big:hidden" : ""}`}
        >
          <Bubble from="Gary">{line}</Bubble>
        </div>
      </div>

      <div className="mt-auto flex w-full flex-col items-center gap-2.5 flat:flex-row flat:flex-wrap flat:items-end flat:justify-center big:gap-3">
        {party && !calling && (
          <section
            aria-label="Your friends"
            className="relative grid w-full max-w-sm grid-cols-1 gap-2 flat:max-w-none flat:grid-cols-2 wide:absolute wide:bottom-5 wide:left-5"
          >
            <Booth className="bottom-[calc(100%-0.75rem)] left-0 h-28 w-31 big:h-46 big:w-51" />
            <Log
              party={party}
              className="max-h-22 transition-[max-height] hover:max-h-72 focus:max-h-72 hidden wide:block"
            />
            <Emotes party={party} />
            <TalkBar party={party} />
          </section>
        )}
        {!calling && (
          <Modes
            value={choice.mode}
            short={!!party}
            onPick={(mode) => onChoose({ mode })}
          />
        )}
        <div
          className={`flex w-full max-w-sm flex-col items-center gap-2 ${party ? "flat:max-w-[calc(50%-0.7rem)]" : ""}`}
        >
          {problem && (
            <p
              role="alert"
              className="rounded-2xl bg-paper px-4 py-2 text-center leading-tight font-semibold text-balance text-[#c2185b]"
            >
              {problem}
            </p>
          )}
          {calling ? (
            <Calling step={calling} onCancel={onCancel} />
          ) : (
            <div className="grid w-full grid-cols-[1fr_auto] gap-2.5">
              <button
                type="button"
                onClick={onTalk}
                className="button press flex min-h-16 items-center justify-center gap-2 bg-pop text-2xl text-ink big:min-h-18"
              >
                <MicrophoneIcon weight="fill" className="size-8" />
                Answer Gary
              </button>
              <button
                type="button"
                onClick={onType}
                className="press flex w-20 flex-col items-center justify-center rounded-[1.1rem] bg-ink text-sm leading-none font-bold text-paper"
              >
                <KeyboardIcon weight="fill" className="size-8" />
                Type
              </button>
              <div className={`col-span-2 ${party ? "max-big:hidden" : ""}`}>
                <InviteButton count={friends} onClick={onInvite} />
              </div>
            </div>
          )}
          <p className="rounded-full bg-ink/75 px-3 py-0.5 text-xs font-medium text-paper">
            Your voice goes to AssemblyAI
          </p>
        </div>
      </div>
      <HowTo ref={help} />
    </div>
  );
}
