import {
  ArrowFatLinesUpIcon,
  HandWavingIcon,
  MicrophoneIcon,
  MicrophoneSlashIcon,
  MusicNotesIcon,
  PaperPlaneRightIcon,
  PhoneXIcon,
  SmileyIcon,
  SmileyXEyesIcon,
  SpiralIcon,
  type Icon,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { ALL_EMOTES, EMOTES, type Emote } from "../game/looks.ts";
import type { Cast } from "../scene/friends.ts";
import { called, deed, TOWER, type Party } from "./party.ts";

const EMOTE_SIGNS: Record<Emote, Icon> = {
  wave: HandWavingIcon,
  dance: MusicNotesIcon,
  jump: ArrowFatLinesUpIcon,
  spin: SpiralIcon,
  laugh: SmileyIcon,
  faint: SmileyXEyesIcon,
};

/** Everything that can be done with the body. */
export function Emotes({ party }: { party: Party }) {
  const tower = party.name === TOWER;
  return (
    <div role="group" aria-label="Moves" className="grid grid-cols-6 gap-1.5">
      {ALL_EMOTES.map((emote) => {
        const Sign = EMOTE_SIGNS[emote];
        const { name } = EMOTES[emote];
        return (
          <button
            key={emote}
            type="button"
            onClick={() => party.move(emote)}
            aria-label={tower ? `Everybody: ${name}` : name}
            title={name}
            className="press grid h-12 place-items-center rounded-2xl bg-pop text-ink"
          >
            <Sign weight="fill" className="size-7" />
          </button>
        );
      })}
    </div>
  );
}

/** Turns the microphone on, then mutes it and back. */
export function VoiceButton({
  party,
  small = false,
}: {
  party: Party;
  small?: boolean;
}) {
  const { call, muted } = party;
  const Mic = muted ? MicrophoneSlashIcon : MicrophoneIcon;
  return (
    <button
      type="button"
      onClick={call ? party.mute : party.join}
      aria-label={
        !call ? "Join by voice" : muted ? "Unmute yourself" : "Mute yourself"
      }
      aria-pressed={call ? !muted : undefined}
      className={`press flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-2xl px-3 font-bold ${call ? (muted ? "bg-hot" : "bg-go") : "bg-paper"}`}
    >
      <Mic weight="fill" className="size-7" />
      {!call && !small && "Voice"}
    </button>
  );
}

/** Type something, or turn the microphone on. */
export function TalkBar({ party }: { party: Party }) {
  const [text, setText] = useState("");
  const { call, problem } = party;
  return (
    <div className="relative flex w-full gap-1.5">
      {problem && (
        <p
          role="alert"
          className="pop-in absolute right-0 bottom-full mb-2 rounded-2xl bg-paper px-3 py-1.5 leading-tight font-semibold text-[#c2185b]"
        >
          {problem}
        </p>
      )}
      <form
        className="flex min-w-0 flex-1 rounded-2xl bg-ink text-paper focus-within:outline-3 focus-within:outline-pop"
        onSubmit={(event) => {
          event.preventDefault();
          const line = text.trim();
          if (!line) return;
          setText("");
          void party.say(line).then((ok) => {
            // Too fast. Give it back, unless something else is there by now.
            if (!ok) setText((now) => now || line);
          });
        }}
      >
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={120}
          aria-label="Say something"
          placeholder="Say something"
          autoComplete="off"
          className="h-12 min-w-0 flex-1 bg-transparent pl-4 text-lg font-semibold outline-none placeholder:text-paper/65"
        />
        <button
          aria-label="Send"
          className="press grid size-12 shrink-0 place-items-center"
        >
          <PaperPlaneRightIcon weight="fill" className="size-6" />
        </button>
      </form>
      <VoiceButton party={party} />
      {call && (
        <button
          type="button"
          onClick={party.leave}
          aria-label="Leave the call"
          className="press grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-paper"
        >
          <PhoneXIcon weight="fill" className="size-7" />
        </button>
      )}
    </div>
  );
}

/** What everybody said. The newest is at the bottom. */
export function Log({
  party,
  className = "",
}: {
  party: Party;
  className?: string;
}) {
  const list = useRef<HTMLOListElement>(null);
  const { lines } = party;
  useEffect(() => {
    const end = list.current;
    if (end) end.scrollTop = end.scrollHeight;
  }, [lines]);
  if (!lines.length) return null;
  return (
    <ol
      ref={list}
      role="log"
      aria-label="Chat"
      tabIndex={0}
      className={`w-full overflow-y-auto overscroll-contain rounded-2xl bg-ink/80 px-3.5 py-2 text-left leading-snug font-medium text-paper [scrollbar-color:rgb(255_255_255/0.4)_transparent] [scrollbar-width:thin] ${className}`}
    >
      {lines.map(({ id, from, text, emote }) => (
        <li key={id} className="break-words">
          <b className={from === party.name ? "text-pop" : "text-[#8ff0c5]"}>
            {called(from)}
          </b>{" "}
          {text ?? (
            <span className="text-paper/80">{emote && deed(emote, from)}</span>
          )}
        </li>
      ))}
    </ol>
  );
}

/** Names under the faces in the cockpit, and what they say above them. */
export function Names({
  cast,
  party,
  people,
}: {
  cast: RefObject<Cast | null>;
  party: Party;
  people: string[];
}) {
  const host = useRef<HTMLDivElement>(null);
  const { level, bubbles, voices } = party;
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const box = host.current;
      if (!box) return;
      const spots = cast.current?.spots() ?? [];
      const { clientWidth: w, clientHeight: h } = box;
      /** The names that hang already, so that no name hangs over another. */
      const hung: { x: number; y: number; half: number }[] = [];
      for (const child of box.children as HTMLCollectionOf<HTMLElement>) {
        const { name = "", part } = child.dataset;
        const spot = spots.find((one) => one.name === name);
        child.style.visibility = spot ? "visible" : "hidden";
        if (!spot) continue;
        // Nothing hangs over the edge
        const half = child.offsetWidth / 2 + 6;
        const x = Math.max(half, Math.min(w - half, spot.x * w));
        let y =
          part === "bubble"
            ? Math.max(child.offsetHeight + 6, spot.top * h)
            : spot.chin * h;
        if (part === "name") {
          const high = child.offsetHeight + 2;
          const covered = () =>
            hung.some(
              (other) =>
                Math.abs(other.x - x) < other.half + half - 10 &&
                Math.abs(other.y - y) < high,
            );
          while (covered()) y += high;
          hung.push({ x, y, half });
        }
        child.style.translate = `calc(${x}px - 50%) ${part === "bubble" ? `calc(${y}px - 100%)` : `${y}px`}`;
        if (part === "name")
          child.style.boxShadow =
            level(name) > 0.08 ? "0 0 0 4px var(--color-go)" : "none";
      }
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [cast, level]);
  return (
    <div
      ref={host}
      className="pointer-events-none absolute inset-0 overflow-clip"
    >
      {people.map((name) => (
        <p
          key={name}
          data-name={name}
          data-part="name"
          className="invisible absolute top-0 left-0 flex items-center gap-1 rounded-xl bg-ink px-2 py-0.5 text-sm leading-tight font-bold whitespace-nowrap text-paper big:text-base"
        >
          {name}
          {voices.has(name) &&
            (voices.get(name) ? (
              <MicrophoneSlashIcon
                weight="fill"
                aria-label="Muted"
                color="#ff8fbd"
                className="size-4"
              />
            ) : (
              <MicrophoneIcon
                weight="fill"
                aria-label="On the call"
                color="#8ff0c5"
                className="size-4"
              />
            ))}
        </p>
      ))}
      {[...bubbles]
        .filter(([from]) => from !== TOWER)
        .map(([from, { id, text }]) => (
          <div
            key={id}
            data-name={from}
            data-part="bubble"
            aria-hidden
            className="invisible absolute top-0 left-0 z-10 w-max max-w-[min(15rem,60vw)]"
          >
            <p className="pop-in relative rounded-2xl bg-paper px-3 py-1.5 text-center leading-tight font-semibold break-words text-ink after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-8 after:border-b-0 after:border-transparent after:border-t-paper">
              {text}
            </p>
          </div>
        ))}
    </div>
  );
}
