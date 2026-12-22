import type { CSSProperties } from "react";

/** Every letter is a picture: file, left, top and width in a box of 1000 x 415, and how crooked it stands. */
const PIECES: [string, number, number, number, number, number, string][] = [
  ["t", 4, 18, 113, 135, -5, "logo-bob"],
  ["a", 105, 10, 129, 137, 3, "logo-bob"],
  ["l", 224, 18, 97, 135, -3, "logo-bob"],
  ["k", 312, 9, 114, 135, 5, "logo-bob"],
  ["m", 500, 16, 145, 135, -4, "logo-bob"],
  ["e", 636, 9, 109, 136, 5, "logo-bob"],
  ["d", 8, 142, 226, 263, -4, "logo-bob"],
  ["o", 224, 133, 258, 274, 3, "logo-yell"],
  ["w", 474, 146, 282, 255, -2, "logo-bob"],
  ["n", 747, 150, 236, 260, 6, "logo-bob"],
  ["plane", 758, 14, 236, 118, 6, "logo-loop"],
];

/** The name of the game. The letters fall in, and the O is Gary. */
export function Logo() {
  return (
    <h1 className="relative aspect-[1000/415] w-full">
      <span className="sr-only">Talk Me Down</span>
      {PIECES.map(([name, x, y, w, h, turn, moves], i) => (
        <span
          key={name}
          aria-hidden
          className={`absolute ${name === "plane" ? "logo-arrive" : "logo-drop"}`}
          style={
            {
              left: `${x / 10}%`,
              top: `${(y / 415) * 100}%`,
              width: `${w / 10}%`,
              rotate: `${turn}deg`,
              "--wait": `${i * 70}ms`,
            } as CSSProperties
          }
        >
          <img
            src={`/title/${name}.webp`}
            alt=""
            width={w}
            height={h}
            draggable={false}
            className={`h-auto w-full ${moves}`}
          />
        </span>
      ))}
    </h1>
  );
}
