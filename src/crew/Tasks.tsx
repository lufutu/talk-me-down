import { BugIcon, CheckIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import type { Job, Thing } from "../game/crew.ts";
import { GREEN_HALF, needle } from "../game/repairs.ts";
import { THING_SIGNS } from "../ui/signs.ts";

type Task = { onDone: (good: boolean) => void };
const pick = <T,>(list: readonly T[]) =>
  list[Math.floor(Math.random() * list.length)];
const mixed = <T,>(list: readonly T[]) =>
  list
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
const CHOICE =
  "press grid min-h-14 place-items-center rounded-2xl bg-ink px-3 py-2 leading-tight font-bold text-paper";

/** Let the steam out when the needle is in the green. */
function Engine({ onDone }: Task) {
  const [green] = useState(() => 0.22 + Math.random() * 0.56);
  const mark = useRef<HTMLSpanElement>(null);
  const clock = useRef(0);
  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    const draw = () => {
      clock.current = (performance.now() - start) / 1000;
      if (mark.current)
        mark.current.style.left = `${needle(clock.current) * 100}%`;
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <>
      <div className="relative h-10 rounded-2xl bg-ink/15" aria-hidden>
        <span
          className="absolute inset-y-0 rounded-xl bg-go"
          style={{
            left: `${(green - GREEN_HALF) * 100}%`,
            width: `${GREEN_HALF * 200}%`,
          }}
        />
        <span
          ref={mark}
          className="absolute -inset-y-1 w-2.5 -translate-x-1/2 rounded-full bg-hot"
        />
      </div>
      <button
        type="button"
        onClick={() =>
          onDone(Math.abs(needle(clock.current) - green) <= GREEN_HALF)
        }
        className="button press w-full bg-pop"
      >
        Let the steam out!
      </button>
    </>
  );
}

const MENU: Thing[] = ["cheese", "icecream", "cake", "egg", "coffee"];
const NOT_FOOD: Thing[] = ["soap", "magnet", "bees", "suitcase"];
/** Somebody in some row wants something. */
function Cabin({ onDone }: Task) {
  const [{ row, wish, tray }] = useState(() => {
    const [wish, ...rest] = mixed(MENU);
    return {
      row: `${1 + Math.floor(Math.random() * 31)}${pick([..."ABCDEF"])}`,
      wish,
      tray: mixed([wish, rest[0], rest[1], pick(NOT_FOOD)]),
    };
  });
  const Wish = THING_SIGNS[wish].icon;
  return (
    <>
      <p className="flex items-center justify-center gap-2 text-xl font-bold">
        {row} wants
        <span
          role="img"
          aria-label={wish}
          className="grid size-12 place-items-center rounded-full bg-ink"
        >
          <Wish
            weight="fill"
            color={THING_SIGNS[wish].color}
            className="size-8"
          />
        </span>
      </p>
      <div className="grid grid-cols-4 gap-2">
        {tray.map((thing) => {
          const { icon: Sign, color } = THING_SIGNS[thing];
          return (
            <button
              key={thing}
              type="button"
              aria-label={thing}
              onClick={() => onDone(thing === wish)}
              className={CHOICE}
            >
              <Sign weight="fill" color={color} className="size-9" />
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Three bugs sit on the radar and jump when one of them goes. */
function RadarBugs({ onDone }: Task) {
  const places = () =>
    [0, 1, 2].map((i) => ({
      left: 8 + i * 30 + Math.random() * 16,
      top: 12 + Math.random() * 46,
    }));
  const [bugs, setBugs] = useState(() =>
    places().map((at, id) => ({ id, ...at })),
  );
  return (
    <div className="relative h-32 rounded-2xl bg-ink">
      {bugs.map(({ id, left, top }) => (
        <button
          key={id}
          type="button"
          aria-label="Bug"
          onClick={() => {
            const spots = places();
            const rest = bugs
              .filter((bug) => bug.id !== id)
              .map((bug) => ({ ...bug, ...spots[bug.id] }));
            setBugs(rest);
            if (!rest.length) onDone(true);
          }}
          className="absolute grid size-12 place-items-center transition-[left,top] duration-200"
          style={{ left: `${left}%`, top: `${top}%` }}
        >
          <BugIcon weight="fill" color="#ffd23f" className="tremble size-10" />
        </button>
      ))}
    </div>
  );
}

const KIND = [
  "You were born for this",
  "Your carpets are lovely",
  "The plane likes you",
  "Your mom would be proud",
  "Nice hat, Gary",
  "You steer like a swan",
  "I would buy a carpet from you",
  "You have strong elbows",
];
const RUDE = [
  "Is that smoke?",
  "Do not look down",
  "I left the oven on",
  "Who taught you that?",
  "We are all doomed",
  "Calm down",
  "Was that a wing?",
  "My cousin crashed once",
];
/** One nice thing among things that do not help. */
function Friend({ onDone }: Task) {
  const [{ nice, all }] = useState(() => {
    const nice = pick(KIND);
    return { nice, all: mixed([nice, ...mixed(RUDE).slice(0, 2)]) };
  });
  return (
    <div className="grid gap-2">
      {all.map((text) => (
        <button
          key={text}
          type="button"
          onClick={() => onDone(text === nice)}
          className={`${CHOICE} min-h-11!`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

const TASKS: Record<Job, (task: Task) => React.ReactNode> = {
  engine: Engine,
  cabin: Cabin,
  radar: RadarBugs,
  gary: Friend,
};

/** The work of a job, over and over, with a moment to see how it went. */
export function Work({ job, onDone }: { job: Job } & Task) {
  const [turn, setTurn] = useState({ id: 0, good: null as boolean | null });
  useEffect(() => {
    if (turn.good === null) return;
    const timer = setTimeout(
      () => setTurn(({ id }) => ({ id: id + 1, good: null })),
      turn.good ? 550 : 1100,
    );
    return () => clearTimeout(timer);
  }, [turn]);
  const Now = TASKS[job];
  return (
    <div className="grid min-h-32 content-center gap-2.5">
      {turn.good === null ? (
        <Now
          key={`${job}${turn.id}`}
          onDone={(good) => {
            setTurn({ ...turn, good });
            navigator.vibrate?.(good ? 20 : [40, 40, 40]);
            onDone(good);
          }}
        />
      ) : (
        <p
          role="status"
          className={`pop-in mx-auto grid size-20 place-items-center rounded-full text-paper ${turn.good ? "bg-go" : "bg-hot"}`}
        >
          {turn.good ? (
            <CheckIcon weight="bold" aria-label="Good" className="size-12" />
          ) : (
            <XIcon weight="bold" aria-label="Wrong" className="size-12" />
          )}
        </p>
      )}
    </div>
  );
}
