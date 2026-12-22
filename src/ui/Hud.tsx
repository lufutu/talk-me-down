import {
  AirplaneLandingIcon,
  MountainsIcon,
  MusicNotesIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  SpeedometerIcon,
} from "@phosphor-icons/react";
import {
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { MOUNTAIN, type Plane } from "../game/plane.ts";
import type { Sound } from "../sound/sound.ts";

export type DialsHandle = { draw: (plane: Plane) => void };

/** Attitude dial with height, speed and distance next to it. */
export function Dials({ ref }: { ref: Ref<DialsHandle> }) {
  const ball = useRef<SVGGElement>(null);
  const list = useRef<HTMLDListElement>(null);
  useImperativeHandle(ref, () => ({
    draw({ roll, pitch, speed, x, z }) {
      ball.current?.setAttribute(
        "transform",
        `rotate(${-roll} 50 50) translate(0 ${pitch * 2})`,
      );
      if (!list.current) return;
      // Behind the airport the next thing is the mountain
      const past = z < -900;
      const metres = past
        ? Math.max(0, z - MOUNTAIN)
        : Math.hypot(x, Math.max(0, z));
      list.current.dataset.past = String(past);
      const [far, fast] = list.current.querySelectorAll("dd");
      far.textContent = `${(metres / 1609).toFixed(1)} mi`;
      fast.textContent = `${Math.round(speed)} kt`;
    },
  }));
  return (
    <div className="flex items-center">
      <svg
        viewBox="0 0 100 100"
        className="z-10 size-20 shrink-0 big:size-28"
        aria-hidden
      >
        <defs>
          <clipPath id="dial">
            <circle cx="50" cy="50" r="41" />
          </clipPath>
        </defs>
        <circle cx="50" cy="50" r="50" fill="var(--color-ink)" />
        <circle cx="50" cy="50" r="45" fill="var(--color-paper)" />
        <g clipPath="url(#dial)">
          <g ref={ball}>
            <rect x="-60" y="-110" width="220" height="160" fill="#4fb0e6" />
            <rect x="-60" y="50" width="220" height="160" fill="#8a5a37" />
            <g
              stroke="var(--color-paper)"
              strokeWidth="3"
              strokeLinecap="round"
            >
              <path d="M-60 50H160" />
              <path d="M42 36H58M42 64H58M38 22H62M38 78H62" />
            </g>
          </g>
        </g>
        <path
          d="M20 50H37L43 57M80 50H63L57 57"
          fill="none"
          stroke="var(--color-hot)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="50" cy="50" r="3.5" fill="var(--color-hot)" />
      </svg>
      <dl
        ref={list}
        className="group -ml-5 grid grid-cols-[auto_auto] items-center gap-x-1.5 rounded-r-2xl bg-ink py-2 pr-3 pl-7 leading-snug font-bold whitespace-nowrap text-paper tabular-nums big:-ml-7 big:gap-x-2.5 big:pr-5 big:pl-10 big:text-2xl"
      >
        <dt aria-label="Distance">
          <AirplaneLandingIcon
            weight="fill"
            className="size-5 group-data-[past=true]:hidden big:size-7"
          />
          <MountainsIcon
            weight="fill"
            className="hidden size-5 text-hot group-data-[past=true]:block big:size-7"
          />
        </dt>
        <dd />
        <dt aria-label="Speed">
          <SpeedometerIcon weight="fill" className="size-5 big:size-7" />
        </dt>
        <dd />
      </dl>
    </div>
  );
}

export function Timer({ seconds }: { seconds: number }) {
  const left = Math.ceil(seconds);
  return (
    <p
      role="timer"
      aria-label="Fuel left"
      className={`rounded-2xl px-4 py-1 text-2xl ${left <= 10 ? "tremble" : ""} font-bold tabular-nums big:px-7 big:py-2 big:text-4xl ${
        left <= 30 ? "bg-hot text-ink" : "bg-ink text-paper"
      }`}
    >
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </p>
  );
}

/** One button for everything you hear, and one for the music alone. */
export function SoundButtons({ sound }: { sound: Sound }) {
  const [muted, setMuted] = useState(sound.muted);
  const [silent, setSilent] = useState(sound.music.off);
  const look =
    "pointer-events-auto relative grid size-11 shrink-0 place-items-center rounded-2xl bg-ink text-paper";
  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => {
          sound.mute(!muted);
          setMuted(!muted);
        }}
        aria-label="Sound"
        aria-pressed={!muted}
        className={look}
      >
        {muted ? (
          <SpeakerSlashIcon weight="fill" className="size-6" />
        ) : (
          <SpeakerHighIcon weight="fill" className="size-6" />
        )}
      </button>
      <button
        type="button"
        onClick={() => {
          sound.music.turn(!silent);
          setSilent(!silent);
        }}
        aria-label="Music"
        aria-pressed={!silent}
        className={look}
      >
        <MusicNotesIcon weight="fill" className="size-6" />
        {silent && (
          <span className="absolute h-1 w-8 rotate-45 rounded-full bg-paper ring-2 ring-ink" />
        )}
      </button>
    </div>
  );
}

/** A thermometer, and the bulb is Gary's face. */
export function Panic({ value }: { value: number }) {
  const height = 62 * (value / 100);
  // From a small smile to a wide open mouth
  const worry = value / 100;
  const smile = 3.5 - worry * 9;
  const eye = 2 + worry * 1.6;
  return (
    <div
      role="meter"
      aria-label="Panic"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      title="Panic"
      className={value > 78 ? "tremble" : ""}
    >
      <svg viewBox="0 0 54 118" className="h-28 big:h-48" aria-hidden>
        <path
          d="M27 2a15 15 0 0 1 15 15v48a25 25 0 1 1-30 0V17A15 15 0 0 1 27 2Z"
          fill="var(--color-ink)"
        />
        <path
          d="M27 7a10 10 0 0 1 10 10v51a20 20 0 1 1-20 0V17A10 10 0 0 1 27 7Z"
          fill="none"
          stroke="var(--color-paper)"
          strokeWidth="3"
        />
        <circle cx="27" cy="85" r="16" fill="var(--color-hot)" />
        <rect
          x="21"
          y={76 - height}
          width="12"
          height={height + 4}
          rx="6"
          fill="var(--color-hot)"
          style={{ transition: "y 200ms linear, height 200ms linear" }}
        />
        {[21, 33].map((x) => (
          <g key={x}>
            <circle cx={x} cy="82" r={eye + 1.6} fill="#fff" />
            <circle cx={x} cy="82" r="1.7" fill="var(--color-ink)" />
          </g>
        ))}
        {value > 70 ? (
          <ellipse
            cx="27"
            cy="93.500"
            rx="4.200"
            ry="4"
            fill="var(--color-ink)"
          />
        ) : (
          <path
            d={`M21 ${92 - smile / 3}Q27 ${92 + smile} 33 ${92 - smile / 3}`}
            fill="none"
            stroke="var(--color-ink)"
            strokeWidth="2.500"
            strokeLinecap="round"
          />
        )}
      </svg>
    </div>
  );
}

/** `from` says who talks. The captain sits on the other side. */
export function Bubble({
  children,
  from,
}: {
  children: ReactNode;
  from: "Gary" | "Captain";
}) {
  const captain = from === "Captain";
  return (
    <div
      className={`pop-in relative w-max max-w-60 big:max-w-[19rem] ${captain ? "origin-bottom-left big:absolute big:top-38 big:left-[42%]" : "origin-bottom-right"}`}
    >
      {captain && (
        <p className="absolute -top-3 left-5 rounded-full bg-pop px-3 text-sm font-bold big:text-base">
          Captain
        </p>
      )}
      <p
        aria-live="polite"
        className="rounded-[2rem] bg-paper px-5 py-3 text-center text-lg leading-tight font-bold text-balance big:px-7 big:py-5 big:text-2xl"
      >
        {children}
      </p>
      <svg
        viewBox="0 0 40 30"
        className="absolute right-8 -bottom-5 h-7 big:right-10"
        aria-hidden
      >
        <path d="M0 0H26Q28 18 40 28Q14 26 0 0Z" fill="var(--color-paper)" />
      </svg>
    </div>
  );
}

const BARS = [0.35, 0.6, 0.45, 0.9, 0.7, 1, 0.55, 0.8, 0.95, 0.5, 0.7, 0.4];

/** Microphone bars. `level` sets --level on this element from outside. */
export function Wave({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="flex h-9 items-center gap-1" aria-hidden>
      {BARS.map((size, i) => (
        <span
          key={i}
          className="h-full w-1 rounded-full bg-paper transition-transform duration-75"
          style={{
            transform: `scaleY(calc(0.12 + var(--level, 0) * ${size}))`,
          }}
        />
      ))}
    </div>
  );
}
