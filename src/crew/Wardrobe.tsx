import {
  AirplaneTakeoffIcon,
  BaseballCapIcon,
  DiceFiveIcon,
  EyeglassesIcon,
  HairDryerIcon,
  SmileyIcon,
  TShirtIcon,
  type Icon,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import {
  DYES,
  FACES,
  HAIRS,
  HATS,
  LONGEST_NAME,
  randomLook,
  randomName,
  SKINS,
  TOPS,
  type Look,
  type Self,
} from "../game/looks.ts";
import type { Thumbs } from "../scene/thumbs.ts";

type Part = keyof Look;
const TABS: { part: Part; name: string; sign: Icon }[] = [
  { part: "skin", name: "Skin", sign: SmileyIcon },
  { part: "hair", name: "Hair", sign: HairDryerIcon },
  { part: "hat", name: "Hat", sign: BaseballCapIcon },
  { part: "face", name: "Face", sign: EyeglassesIcon },
  { part: "top", name: "Sweater", sign: TShirtIcon },
];
const SHAPES = { hair: HAIRS, hat: HATS, face: FACES };

let pictures: Thumbs | null = null;

function Colors({
  colors,
  value,
  onPick,
}: {
  colors: Record<string, string>;
  value: string;
  onPick: (name: string) => void;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {Object.entries(colors).map(([name, color]) => (
        <button
          key={name}
          type="button"
          aria-label={name}
          aria-pressed={value === name}
          onClick={() => onPick(name)}
          className={`press size-11 rounded-full ${value === name ? "outline-4 outline-offset-2 outline-ink" : ""}`}
          style={{ background: color }}
        />
      ))}
    </div>
  );
}

/** Where a friend chooses a name and a look. The mirror is the cockpit. */
export function Wardrobe({
  self,
  busy,
  problem,
  known,
  onChange,
  onDone,
}: {
  self: Self;
  busy: boolean;
  problem: string;
  /** True for a friend who is on board and wants other clothes. */
  known: boolean;
  onChange: (self: Self) => void;
  onDone: () => void;
}) {
  const [part, setPart] = useState<Part>("hat");
  const [thumbs, setThumbs] = useState(pictures);
  useEffect(() => {
    if (pictures) return;
    // First the friend, then the pictures of the clothes
    let gone = false;
    const timer = setTimeout(() => {
      void import("../scene/thumbs.ts")
        .then(({ takeThumbs }) => {
          pictures ??= takeThumbs();
          if (!gone) setThumbs(pictures);
        })
        .catch(console.warn);
    }, 500);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, []);
  const { name, look } = self;
  const wear = (change: Record<string, string>) =>
    onChange({ name, look: { ...look, ...change } });
  const shapes = part in SHAPES ? SHAPES[part as keyof typeof SHAPES] : null;
  return (
    <form
      aria-label="Who are you?"
      onSubmit={(event) => {
        event.preventDefault();
        onDone();
      }}
      className="pop-in grid w-full max-w-md grid-cols-1 gap-2.5 rounded-[2rem] bg-paper p-3 big:gap-3.5 big:p-5"
    >
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(event) => onChange({ name: event.target.value, look })}
          maxLength={LONGEST_NAME}
          aria-label="Your name"
          placeholder="Your name"
          autoComplete="nickname"
          spellCheck={false}
          className="h-13 min-w-0 flex-1 rounded-2xl bg-ink/10 px-4 text-2xl font-bold placeholder:text-ink/60"
        />
        <button
          type="button"
          onClick={() =>
            onChange({ name: known ? name : randomName(), look: randomLook() })
          }
          aria-label="Surprise me"
          className="press grid size-13 shrink-0 place-items-center rounded-2xl bg-hot"
        >
          <DiceFiveIcon weight="fill" className="size-8" />
        </button>
      </div>
      <div role="tablist" className="grid grid-cols-5 gap-1.5">
        {TABS.map(({ part: own, name, sign: Sign }) => (
          <button
            key={own}
            type="button"
            role="tab"
            aria-selected={own === part}
            aria-label={name}
            onClick={() => setPart(own)}
            className="press grid h-11 place-items-center rounded-2xl bg-ink/10 aria-selected:bg-ink aria-selected:text-pop"
          >
            <Sign weight="fill" className="size-7" />
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        className="grid min-h-31 grid-cols-1 content-center gap-2.5 flat:min-h-0 big:min-h-60"
      >
        {part === "hair" && (
          <Colors
            colors={DYES}
            value={look.dye}
            onPick={(dye) => wear({ dye })}
          />
        )}
        {shapes ? (
          <div className="grid auto-cols-[4.6rem] grid-flow-col gap-1.5 overflow-x-auto p-1 [scrollbar-width:none] [@media(height>=46rem)]:grid-flow-row [@media(height>=46rem)]:auto-cols-auto [@media(height>=46rem)]:grid-cols-4">
            {Object.entries(shapes).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-label={label}
                aria-pressed={look[part] === key}
                title={label}
                onClick={() => wear({ [part]: key })}
                className={`press grid aspect-square place-items-center overflow-clip rounded-2xl text-xs leading-tight font-bold ${look[part] === key ? "bg-pop outline-3 outline-ink" : "bg-[#bfe9ff]"}`}
              >
                {thumbs ? (
                  <img
                    src={thumbs[part as keyof Thumbs][key]}
                    alt=""
                    className="size-full"
                  />
                ) : (
                  label
                )}
              </button>
            ))}
          </div>
        ) : (
          <Colors
            colors={part === "skin" ? SKINS : TOPS}
            value={look[part]}
            onPick={(color) => wear({ [part]: color })}
          />
        )}
      </div>
      {problem && (
        <p role="alert" className="text-center font-semibold text-[#c2185b]">
          {problem}
        </p>
      )}
      <button
        disabled={busy}
        className="button press flex items-center justify-center gap-2.5 bg-pop text-xl"
      >
        <AirplaneTakeoffIcon weight="fill" className="size-7" />
        {known ? "Looks good" : "Get on board"}
      </button>
    </form>
  );
}
