import {
  AirplaneLandingIcon,
  AirplaneTiltIcon,
  BroadcastIcon,
  FireIcon,
  HandPalmIcon,
  HeartIcon,
  PathIcon,
  PencilSimpleIcon,
  QuestionMarkIcon,
  TrophyIcon,
  UsersThreeIcon,
  WrenchIcon,
  XIcon,
  type Icon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { ALL_ENDINGS, ENDINGS, type EndingKey } from "../game/endings.ts";
import type { Outcome } from "../game/landing.ts";
import { LONGEST_NAME } from "../game/looks.ts";
import { MODES, WEATHER } from "../game/modes.ts";
import { number, rankFor } from "../game/points.ts";
import { STICKERS } from "../game/stickers.ts";
import type { Entry, Records } from "./records.ts";
import { ENDING_SIGNS, MODE_SIGNS, pictureOf, SKY_SIGNS } from "./signs.ts";

// Every size here is a share of the page (cqw), so a page looks the same on a
// phone and on a big screen, and a sticker stays where somebody put it.

const MOUSTACHE =
  "M50 61C46 56 38 55 33 60 28 65 22 65 17 60 18 71 29 76 39 72 44 70 48 67 50 64 52 67 56 70 61 72 71 76 82 71 83 60 78 65 72 65 67 60 62 55 54 56 50 61Z";
/** A plane with a moustache: the sign of an airline nobody asked for. */
export function Emblem({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <circle
        cx="50"
        cy="50"
        r="46"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
      />
      <AirplaneTiltIcon x="27" y="10" width="46" height="46" weight="fill" />
      <path d={MOUSTACHE} fill="currentColor" />
    </svg>
  );
}

export function Cover({ name }: { name: string }) {
  return (
    <div className="paper flex flex-col items-center justify-between rounded-[1.4rem] bg-[#7a4bf0] py-[11cqw] text-pop shadow-[inset_1.1rem_0_0_#5b2fd0,0_0.6rem_0_#3a1f9e]">
      <p className="text-[12cqw] leading-none font-bold tracking-[0.06em]">
        PASSPORT
      </p>
      <Emblem className="w-[54cqw]" />
      <p className="max-w-[80cqw] truncate text-[7cqw] leading-none font-bold">
        {name}
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: string }) {
  return (
    <div>
      <dt className="text-[4.4cqw] leading-none font-semibold opacity-70">
        {label}
      </dt>
      <dd className="mt-[1cqw] text-[6.2cqw] leading-[1.05] font-bold">
        {children}
      </dd>
    </div>
  );
}
export function Identity({
  records,
  onName,
}: {
  records: Records;
  onName: (name: string) => void;
}) {
  const { name, flights, best } = records;
  // Like in a real one, only machines enjoy reading this
  const code = `P<TOWER<<${name.toUpperCase().replace(/[^A-Z0-9]/g, "<")}`;
  return (
    <div className="paper guilloche flex flex-col bg-[#ffd9ea] p-[6cqw]">
      <p className="text-[8.5cqw] leading-none font-bold text-[#d61f68]">
        PASSPORT
      </p>
      <div className="my-auto flex gap-[4cqw]">
        <img
          src="/stickers/photo.webp"
          alt="An old control tower with a moustache, shouting"
          draggable={false}
          className="w-[47cqw] shrink-0 self-start -rotate-2"
        />
        <dl className="grid min-w-0 content-start gap-[3.6cqw] pt-[1.5cqw]">
          <Field label="Rank">{rankFor(best)}</Field>
          <Field label="Flights">{number(flights)}</Field>
          <Field label="Eyes">Googly</Field>
        </dl>
      </div>
      <label className="mb-[6cqw] flex items-center gap-[2cqw] rounded-[4cqw] bg-paper px-[4cqw] py-[2.4cqw] focus-within:outline-3 focus-within:outline-hot">
        <input
          // Whatever is saved comes back, also when it is a new funny name
          key={name}
          defaultValue={name}
          aria-label="Your name"
          maxLength={LONGEST_NAME}
          autoComplete="off"
          onBlur={({ target }) => target.value !== name && onName(target.value)}
          onKeyDown={({ key, currentTarget }) =>
            key === "Enter" && currentTarget.blur()
          }
          className="min-w-0 flex-1 bg-transparent text-[max(8cqw,16px)] leading-tight font-bold outline-none select-text"
        />
        <PencilSimpleIcon weight="fill" className="size-[7cqw] text-hot" />
      </label>
      <p
        aria-hidden
        className="-mx-[6cqw] -mb-[6cqw] overflow-hidden bg-paper/70 px-[6cqw] py-[3.5cqw] font-mono text-[5cqw] leading-[1.35] font-bold tracking-[0.12em]"
      >
        {code.padEnd(24, "<").slice(0, 24)}
        <br />
        {`GARY<HELP<${String(best).padStart(6, "0")}`.padEnd(24, "<")}
      </p>
    </div>
  );
}

export function Best({ records }: { records: Records }) {
  const { best, bests } = records;
  const tiles: { icon: Icon; value: string; word: string; color: string }[] = [
    {
      ...{ icon: AirplaneLandingIcon, word: "Safe landings" },
      ...{ value: number(bests.safe), color: "#12a06f" },
    },
    {
      ...{ icon: FireIcon, word: "Best combo" },
      ...{ value: `×${Math.max(1, bests.combo)}`, color: "#f0591a" },
    },
    {
      ...{ icon: HeartIcon, word: "Gary's trust" },
      ...{ value: `${bests.trust}%`, color: "#e8327a" },
    },
    {
      ...{ icon: HandPalmIcon, word: "Slaps" },
      ...{ value: number(bests.slaps), color: "#8a5cf0" },
    },
    {
      ...{ icon: WrenchIcon, word: "Repairs" },
      ...{ value: number(bests.fixed), color: "#2f7ff0" },
    },
    {
      ...{ icon: PathIcon, word: "Dodges" },
      ...{ value: number(bests.dodged), color: "#c77800" },
    },
  ];
  return (
    <div className="paper guilloche flex flex-col gap-[4cqw] bg-[#cfeaff] p-[6cqw]">
      <p className="flex items-center gap-[4cqw] rounded-[6cqw] bg-ink px-[5cqw] py-[4cqw] text-paper">
        <TrophyIcon
          weight="fill"
          color="#ffd23f"
          className="size-[17cqw] shrink-0"
        />
        <span>
          <span className="block text-[15cqw] leading-none font-bold tabular-nums">
            {number(best)}
          </span>
          <span className="block text-[5cqw] leading-tight font-semibold">
            Best flight
          </span>
        </span>
      </p>
      <ul className="grid flex-1 grid-cols-2 gap-[3cqw]">
        {tiles.map(({ icon: Sign, value, word, color }) => (
          <li
            key={word}
            className="flex flex-col justify-center rounded-[5cqw] bg-paper px-[4cqw] leading-none"
          >
            <span className="flex items-center gap-[2cqw] text-[10.5cqw] font-bold tabular-nums">
              <Sign weight="fill" color={color} className="size-[10cqw]" />
              {value}
            </span>
            <span className="mt-[1.5cqw] text-[4.7cqw] font-semibold">
              {word}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const HOME = "#0a8258";
const WET = "#1c62d6";
const CRASH = "#d11f5e";
const LOST = "#7337d8";
/** The ink of a stamp says how it ended, even from far away. */
const INKS: Record<Outcome, string> = {
  ...{ runway: HOME, grass: "#4c7d00" },
  ...{ water: WET, whale: WET, shark: WET, kraken: WET, missed: WET },
  ...{ mountain: CRASH, peak: CRASH, jet: CRASH, balloon: CRASH },
  ...{ flock: CRASH, blimp: LOST, space: LOST, cloud: LOST, fuel: "#b8500a" },
};
const ring = (points: number, deep: number) =>
  Array.from({ length: 121 }, (_, i) => {
    const a = (i / 120) * Math.PI * 2;
    const r = 47 - deep * (0.5 - 0.5 * Math.cos(a * points));
    return `${i ? "L" : "M"}${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`;
  }).join("") + "Z";
const FRAMES = [
  "M50 3A47 47 0 1 0 50 97 47 47 0 1 0 50 3Z",
  ring(20, 4),
  "M31 3H69L97 31V69L69 97H31L3 69V31Z",
];
const dateOf = (flight: number) =>
  new Date(flight)
    .toLocaleDateString("en-GB", {
      ...{ day: "2-digit", month: "short", year: "numeric" },
    })
    .toUpperCase();

function Stamp({ entry }: { entry: Entry }) {
  const { of, title } = ENDINGS[entry.ending];
  const { icon: Sign } = ENDING_SIGNS[of];
  const words = title.replace(/\.$/, "").toUpperCase();
  const size = Math.min(9.4, 158 / words.length);
  return (
    <svg viewBox="0 0 100 100" className="size-full" color={INKS[of]}>
      <g filter="url(#worn)" fill="currentColor">
        <path
          d={FRAMES[entry.no % FRAMES.length]}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.4"
        />
        <path
          id={`up-${entry.no}`}
          d="M17.500 57A33.200 33.200 0 1 1 82.500 57"
          fill="none"
        />
        <path
          id={`down-${entry.no}`}
          d="M11 58A39.700 39.700 0 0 0 89 58"
          fill="none"
        />
        <text fontSize={size} fontWeight="700" textAnchor="middle">
          <textPath href={`#up-${entry.no}`} startOffset="50%">
            {words}
          </textPath>
        </text>
        <text
          fontSize="7.6"
          fontWeight="700"
          textAnchor="middle"
          letterSpacing="0.6"
        >
          <textPath href={`#down-${entry.no}`} startOffset="50%">
            {dateOf(entry.flight)}
          </textPath>
        </text>
        <Sign x="22" y="26" width="29" height="29" weight="fill" />
        <text x="65" y="48" fontSize="20" fontWeight="700" textAnchor="middle">
          {entry.grade}
        </text>
        <text x="50" y="72" fontSize="17" fontWeight="700" textAnchor="middle">
          {number(entry.points)}
        </text>
      </g>
    </svg>
  );
}

/** Nobody stamps a passport straight. */
const crooked = (no: number) => ((no * 47) % 23) - 11;
export function Stamps({
  entries,
  first,
  next,
  fresh,
  onPick,
}: {
  entries: Entry[];
  /** The number of the first place on this page. */
  first: number;
  /** The number that the next flight gets. */
  next: number;
  /** The one that comes down just now. */
  fresh: number;
  onPick: (entry: Entry) => void;
}) {
  return (
    <div className="paper guilloche bg-[#e3dbff] p-[4cqw]">
      <svg className="absolute size-0" aria-hidden>
        <filter id="worn">
          <feTurbulence baseFrequency="0.55" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 5.6" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
      </svg>
      <ul className="grid h-full grid-cols-2 grid-rows-3 gap-[2cqw]">
        {Array.from({ length: 6 }, (_, i) => {
          const no = first + i;
          const entry = entries.find((one) => one.no === no);
          const shift = `${((no * 31) % 9) - 4}cqw`;
          return (
            <li key={no} className="grid min-h-0 place-items-center">
              {entry ? (
                <button
                  type="button"
                  onClick={() => onPick(entry)}
                  aria-label={`${ENDINGS[entry.ending].title} ${number(entry.points)} points, ${entry.grade}, ${dateOf(entry.flight)}`}
                  className={`press relative size-[41cqw] ${no === fresh ? "stamp" : ""}`}
                  style={{ rotate: `${crooked(no)}deg`, translate: shift }}
                >
                  <Stamp entry={entry} />
                  {entry.isBest && (
                    <TrophyIcon
                      weight="fill"
                      className="absolute top-0 right-0 size-[11cqw] rounded-full bg-pop p-[1.8cqw]"
                    />
                  )}
                  {entry.helped && (
                    <UsersThreeIcon
                      weight="fill"
                      className="absolute top-0 right-0 size-[11cqw] rounded-full bg-go p-[1.8cqw]"
                    />
                  )}
                </button>
              ) : (
                no >= next && (
                  <span
                    className={`grid size-[34cqw] place-items-center rounded-full border-[0.8cqw] border-dashed border-ink/25 text-[13cqw] font-bold text-ink/25 ${no === next ? "" : "opacity-60"}`}
                  >
                    {no + 1}
                  </span>
                )
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Everything about one flight, on a boarding pass. */
export function Slip({
  entry,
  onClose,
}: {
  entry: Entry;
  onClose: () => void;
}) {
  const { title, note, of } = ENDINGS[entry.ending];
  const { icon: Sign } = ENDING_SIGNS[of];
  const ModeSign = MODE_SIGNS[entry.mode];
  const facts: { icon: Icon; short: string; words: string }[] = [
    { icon: FireIcon, short: `×${entry.combo}`, words: "Best combo" },
    { icon: HeartIcon, short: `${entry.trust}%`, words: "Gary's trust" },
    { icon: HandPalmIcon, short: String(entry.slaps), words: "Slaps" },
    { icon: WrenchIcon, short: String(entry.fixed), words: "Repairs" },
  ];
  return (
    <section
      aria-label={title}
      className="pop-in absolute inset-x-0 bottom-[3%] z-20 mx-auto max-h-[94%] w-[min(94%,27rem)] overflow-y-auto rounded-3xl bg-paper shadow-[0_0.5rem_0_--alpha(var(--color-ink)/35%)]"
    >
      <div
        className="flex items-center gap-2.5 rounded-t-3xl px-4 py-2.5 text-paper"
        style={{ background: INKS[of] }}
      >
        <Sign weight="fill" className="size-9 shrink-0" />
        <h3 className="mr-auto text-xl leading-none font-bold text-balance big:text-2xl">
          {title}
        </h3>
        <button
          type="button"
          autoFocus
          aria-label="Close"
          onClick={onClose}
          className="press grid size-10 shrink-0 place-items-center rounded-full bg-pop text-ink"
        >
          <XIcon weight="bold" className="size-5" />
        </button>
      </div>
      <div className="px-4 pt-2.5 pb-3.5">
        <p className="leading-tight font-medium">{note}</p>
        <p className="mt-2 flex items-baseline gap-3 border-t-3 border-dashed border-ink/25 pt-2 font-bold">
          <span className="text-4xl leading-none tabular-nums">
            {number(entry.points)}
          </span>
          <span className="text-2xl leading-none">{entry.grade}</span>
          <span className="ml-auto text-sm tabular-nums">
            {dateOf(entry.flight)}
          </span>
        </p>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {facts.map(({ icon: Fact, short, words }) => (
            <li
              key={words}
              title={words}
              className="flex items-center gap-1 text-lg font-bold tabular-nums"
            >
              <Fact
                weight="fill"
                aria-label={words}
                className="size-6 text-hot"
              />
              {short}
            </li>
          ))}
        </ul>
        <p className="mt-2 flex flex-wrap items-center gap-1.5 font-bold">
          <span className="flex items-center gap-1.5 rounded-xl bg-ink px-2.5 py-1 text-paper">
            <ModeSign weight="fill" className="size-5 text-pop" />
            {MODES[entry.mode].name}
          </span>
          {entry.skies.map((sky) => {
            const { icon: Sky, color } = SKY_SIGNS[sky];
            return (
              <span
                key={sky}
                title={WEATHER[sky].name}
                className="grid size-8 place-items-center rounded-xl bg-ink"
              >
                <Sky
                  weight="fill"
                  color={color}
                  aria-label={WEATHER[sky].name}
                  className="size-5"
                />
              </span>
            );
          })}
        </p>
        {entry.crew.length > 0 && (
          <p className="mt-2 flex items-center gap-1.5 leading-tight font-bold">
            {entry.helped ? (
              <BroadcastIcon weight="fill" className="size-6 text-go" />
            ) : (
              <UsersThreeIcon weight="fill" className="size-6 text-go" />
            )}
            {entry.crew.join(", ")}
          </p>
        )}
        {entry.stickers.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1">
            {entry.stickers.map((key) => (
              <li key={key}>
                <img
                  src={pictureOf(key)}
                  alt={STICKERS[key].name}
                  title={STICKERS[key].name}
                  className="sticker size-12"
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

const HALF = Math.ceil(ALL_ENDINGS.length / 2);
/** All the ways a flight can end. The ones to find only give a hint. */
export function Endings({
  part,
  seen,
}: {
  part: number;
  seen: readonly EndingKey[];
}) {
  const [picked, setPicked] = useState<EndingKey | null>(null);
  const mine = ALL_ENDINGS.slice(part * HALF, (part + 1) * HALF);
  const found = mine.filter((key) => seen.includes(key));
  return (
    <div className="paper guilloche flex flex-col bg-[#c9f5e2] p-[5cqw]">
      <ul className="grid grid-cols-5 gap-[2.2cqw]">
        {mine.map((key) => {
          const has = seen.includes(key);
          const { icon: Sign, color } = ENDING_SIGNS[ENDINGS[key].of];
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => setPicked(key === picked ? null : key)}
                aria-pressed={key === picked}
                aria-label={has ? ENDINGS[key].title : ENDINGS[key].hint}
                className={`press grid aspect-square w-full place-items-center rounded-[4cqw] ${has ? "bg-ink" : "bg-paper/75 text-ink/40"} ${key === picked ? "outline-3 outline-hot" : ""}`}
              >
                {has ? (
                  <Sign weight="fill" color={color} className="size-[10cqw]" />
                ) : (
                  <QuestionMarkIcon weight="bold" className="size-[7cqw]" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <p
        key={picked}
        aria-live="polite"
        className="pop-in my-auto text-center text-[6cqw] leading-[1.1] font-bold text-balance"
      >
        {!picked
          ? `${found.length}/${mine.length}`
          : seen.includes(picked)
            ? ENDINGS[picked].title
            : ENDINGS[picked].hint}
        {picked && seen.includes(picked) && (
          <span className="block text-[4.7cqw] font-medium">
            {ENDINGS[picked].note}
          </span>
        )}
      </p>
    </div>
  );
}

/** Nothing but paper. */
export function Free({ part }: { part: number }) {
  return (
    <div
      className={`paper guilloche grid place-items-center ${part ? "bg-[#cfeaff]" : "bg-[#fff0a8]"}`}
    >
      {part ? (
        <Emblem className="w-[60cqw] -rotate-12 text-ink/10" />
      ) : (
        <p className="-rotate-12 text-center text-[17cqw] leading-[0.95] font-bold text-ink/12">
          STICK
          <br />
          THEM
          <br />
          HERE
        </p>
      )}
    </div>
  );
}
