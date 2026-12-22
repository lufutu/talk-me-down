import { useImperativeHandle, useState, type Ref } from "react";
import type { Moment } from "../game/game.ts";

type Pop = { id: number; text: string; bad: boolean; x: number; y: number };
export type PopsHandle = {
  show: (moment: Moment | "phew", name?: string) => void;
};

/** A word, whether it is bad news, and where it shows in % of the screen. */
const WORDS: Partial<
  Record<Moment | "phew", [text: string, bad: boolean, x: number, y: number]>
> = {
  slap: ["SLAP!", true, 50, 25],
  bonk: ["BONK!", true, 50, 25],
  lightning: ["CRACK!", true, 50, 22],
  break: ["UH-OH!", true, 50, 52],
  snip: ["SNIP!", false, 46, 60],
  zap: ["ZAP!", true, 48, 58],
  beep: ["BEEP!", false, 50, 58],
  honk: ["HONK!", true, 50, 56],
  hit: ["CLANG!", false, 50, 56],
  thumb: ["OW!", true, 42, 52],
  fixed: ["FIXED!", false, 50, 28],
  not_fixed: ["CRUNCH!", true, 50, 54],
  phew: ["PHEW", false, 36, 26],
  bad: ["OH NO!", true, 50, 30],
  lucky: ["LUCKY!", false, 50, 20],
  star: ["SHINY!", false, 60, 34],
  clover: ["LUCK!", false, 60, 34],
  fuel: ["FUEL!", false, 60, 34],
  gift: ["A GIFT!", false, 60, 34],
  close: ["WHOOSH!", false, 50, 34],
  eject: ["FWOOSH!", true, 66, 30],
  turbo: ["TURBO!", false, 50, 36],
  hic: ["HIC!", true, 36, 26],
  boo: ["BOO!", false, 50, 40],
  slip: ["OOPS!", true, 38, 52],
  terrain: ["MOUNTAIN!", true, 50, 30],
  hazard: ["LOOK OUT!", true, 50, 56],
  bump: ["BUMP!", true, 50, 36],
  chase: ["RUN!", true, 36, 40],
  bite: ["CHOMP!", true, 36, 30],
  escape: ["BYE BYE!", false, 40, 34],
};

/** Big words that jump out of the picture, like in a comic. */
export function Pops({ ref }: { ref: Ref<PopsHandle> }) {
  const [pops, setPops] = useState<Pop[]>([]);
  useImperativeHandle(ref, () => ({
    show(moment, name) {
      const word = WORDS[moment];
      if (!word) return;
      const [text, bad, x, y] = word;
      const id = Math.random();
      setPops((all) => [
        ...all.slice(-3),
        { id, text: name ?? text, bad, x, y },
      ]);
    },
  }));
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {pops.map(({ id, text, bad, x, y }) => (
        <span
          key={id}
          onAnimationEnd={() =>
            setPops((all) => all.filter((pop) => pop.id !== id))
          }
          className={`comic absolute text-5xl font-bold big:text-8xl ${bad ? "text-hot" : "text-[#ffd23f]"}`}
          style={{ left: `${x}%`, top: `${y}%` }}
        >
          {text}
        </span>
      ))}
    </div>
  );
}

const PAPER = ["#ff4d8d", "#ffd23f", "#12b886", "#2f9bff", "#ffffff"];
const PIECES = Array.from({ length: 70 }, (_, i) => ({
  left: (i * 37.7) % 100,
  wait: ((i * 13) % 17) / 14,
  time: 2.4 + ((i * 7) % 11) / 6,
  turn: ((i * 53) % 9) * 160 - 640,
  drift: ((i * 29) % 21) - 10,
  color: PAPER[i % PAPER.length],
}));

export function Confetti() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-clip"
      aria-hidden
    >
      {PIECES.map(({ left, wait, time, turn, drift, color }, i) => (
        <span
          key={i}
          className="confetti absolute -top-6 h-4 w-2.5 rounded-xs"
          style={{
            left: `${left}%`,
            background: color,
            animationDelay: `${wait}s`,
            animationDuration: `${time}s`,
            ["--turn" as string]: `${turn}deg`,
            ["--drift" as string]: `${drift}vw`,
          }}
        />
      ))}
    </div>
  );
}
