import type { ReactNode } from "react";
import type { Button } from "../game/repairs.ts";
import type { FindKind } from "../game/situations.ts";

const INK = "#23298c";
const line = {
  fill: "none",
  stroke: INK,
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const DRAWINGS: Record<Button, ReactNode> = {
  star: (
    <path
      d="M24 5l5.7 12 13.3 1.7-9.8 9.1 2.5 13.1L24 34.5l-11.7 6.4 2.5-13.1L5 18.7 18.3 17Z"
      {...line}
      fill="#ffcf3f"
    />
  ),
  moon: (
    <path
      d="M29 6a18.5 18.5 0 1 0 12.5 26A15.5 15.5 0 0 1 29 6Z"
      {...line}
      fill="#c9d6ff"
    />
  ),
  duck: (
    <>
      <path
        d="M20 23c-2-3-2.5-6-1.5-9a8.5 8.5 0 0 1 16.5 2c0 3-1.5 5-3 7 6 1 10 4 11 0 1.5 9-4 18-16 18C14 41 7 35 7 28c5 1 9-1 13-5Z"
        {...line}
        fill="#ffd84a"
      />
      <path d="M18.5 15 9 17.5l8.5 4Z" {...line} fill="#f58b3c" />
      <circle cx="25" cy="15" r="2.2" fill={INK} />
    </>
  ),
  banana: (
    <path
      d="M33 5l5 1c4 15-4 34-24 36-4 .4-7-1-8-4 14-1 25-13 27-33Z"
      {...line}
      fill="#ffe14d"
    />
  ),
  cactus: (
    <>
      <path
        d="M19 36V11a5 5 0 0 1 10 0v13h3v-6a4 4 0 0 1 8 0v7a7 7 0 0 1-7 7h-4v4ZM19 28h-4a7 7 0 0 1-7-7v-4a4 4 0 0 1 8 0v4h3"
        {...line}
        fill="#5dbb6b"
      />
      <path d="M14 36h20l-2.5 8h-15Z" {...line} fill="#e0805a" />
    </>
  ),
  crown: (
    <path
      d="M7 38 5 14l10.5 8L24 8l8.5 14L43 14l-2 24Z"
      {...line}
      fill="#ffc531"
    />
  ),
};

export function Picture({ name }: { name: Button }) {
  return (
    <svg viewBox="0 0 48 48" className="size-9 big:size-11" aria-hidden>
      {DRAWINGS[name]}
    </svg>
  );
}

const LEAF = "M12 12C6 11 4 7 6.5 5S12 6 12 12Z";
const FINDS: Record<FindKind, ReactNode> = {
  star: (
    <path
      d="M12 2l3 6.6 7 .9-5.200 4.900 1.400 7.100L12 18l-6.200 3.500 1.400-7.100L2 9.500l7-.9Z"
      fill="#ffcf3f"
    />
  ),
  clover: (
    <g fill="#3f9d58">
      {[0, 90, 180, 270].map((turn) => (
        <path
          key={turn}
          d={LEAF}
          transform={`rotate(${turn} 12 12)`}
          stroke="#3f9d58"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      ))}
    </g>
  ),
  fuel: (
    <path
      d="M5 8l4-4h3l1 2h5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z"
      fill="#ff4d8d"
    />
  ),
  gift: (
    <>
      <path d="M4 9h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" fill="#8f6fd1" />
      <path
        d="M12 9v13M12 9C9 9 6 7 7.500 4.500S12 5 12 9c0-4 3-7 4.500-4.500S15 9 12 9Z"
        fill="none"
        stroke="#ffcf3f"
        strokeWidth="2.400"
      />
    </>
  ),
};
export function FindIcon({
  kind,
  className,
}: {
  kind: FindKind;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {FINDS[kind]}
    </svg>
  );
}

/** A small passport, a bit too full. */
export function PassportIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 50" className={className} aria-hidden>
      <path
        d="M9 6 36 3a3 3 0 0 1 3 3v37l-30 4Z"
        fill="#ffffff"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect
        x="2"
        y="5"
        width="31"
        height="42"
        rx="5"
        fill="#8a5cf0"
        stroke={INK}
        strokeWidth="2.5"
      />
      <circle
        cx="17.5"
        cy="22"
        r="8.500"
        fill="none"
        stroke="#ffd23f"
        strokeWidth="2.600"
      />
      <path
        d="M17.500 25c-1.500-2.200-4.500-2-6.500.5 2 2.500 5 2.200 6.500 0 1.500 2.200 4.500 2.500 6.500 0-2-2.500-5-2.700-6.500-.5ZM13 36h9"
        fill="#ffd23f"
        stroke="#ffd23f"
        strokeWidth="2.400"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
