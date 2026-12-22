import { useEffect, useMemo, useRef } from "react";
import { endingFor, isEnding } from "../game/endings.ts";
import { Game } from "../game/game.ts";
import type { Look } from "../game/looks.ts";
import type { Cast, Passenger } from "../scene/friends.ts";
import { SLIDE_SECONDS, Stage } from "../scene/Stage.tsx";
import type { Ended } from "./room.ts";

/** A game that stands still at the end of somebody else's flight. */
function replay({ mode, skies, ending }: Ended) {
  const { outcome, grade, show } = ending;
  const { x, z, heading, roll, gearDown, cow, title, note, trust } = show;
  const game = new Game(Math.random, { mode, skies });
  Object.assign(game.plane, { x, z, heading, roll, altitude: 0 });
  game.gearDown = gearDown;
  game.cow = cow;
  const named = show.ending ?? "";
  game.result = {
    ...{ outcome, grade, title, note, trust, score: 0, hedges: 0 },
    ending: isEnding(named) ? named : endingFor(game, outcome, Math.random),
  };
  return game;
}

/** The same cockpit as on the player's screen, and the same landing. */
export default function Cabin({
  people,
  draft,
  ended,
  mouth,
  onCast,
  onStill,
  level,
}: {
  people: Passenger[];
  draft: Look | null;
  /** The flight that has just ended, or null before the next one. */
  ended: Ended | null;
  mouth: () => number | null;
  /** The plane does not slide any more. */
  onStill: () => void;
  onCast: (cast: Cast | null) => void;
  level: (name: string) => number;
}) {
  // As text, because the board is a new one with every piece of news
  const last = ended && JSON.stringify(ended);
  const flight = useMemo(
    () =>
      last
        ? replay(JSON.parse(last) as Ended)
        : new Game(Math.random, { mode: "normal" }),
    [last],
  );
  const game = useRef(flight);
  const since = useRef(0);
  useEffect(() => {
    game.current = flight;
    since.current = 0;
  }, [flight]);
  return (
    <Stage
      game={game}
      running={false}
      onFrame={(dt) => {
        if (!game.current.result || since.current > SLIDE_SECONDS) return;
        since.current += dt;
        if (since.current > SLIDE_SECONDS) onStill();
      }}
      mouth={mouth}
      people={people}
      draft={draft}
      onCast={onCast}
      level={level}
    />
  );
}
