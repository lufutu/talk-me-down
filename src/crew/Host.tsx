import { useSender } from "@convex-dev/batched-replay/react";
import usePresence from "@convex-dev/presence/react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { api } from "../../convex/_generated/api";
import type { Job, Place, Thing } from "../game/crew.ts";
import type { Game } from "../game/game.ts";
import type { Result } from "../game/landing.ts";
import { RULES } from "../game/repairs.ts";
import { earned } from "../game/stickers.ts";
import { report } from "../report.ts";
import type { Board, Member, Room } from "./room.ts";

/** Milliseconds between two looks at the game. */
const TICK = 250;
/** The crew hears about anything but the plane at most this often. */
const NEWS = 1000;
const round = (value: number, to: number) => Math.round(value / to) * to;

/** The end of the flight, so that the crew sees what the player sees. */
function showOf(game: Game, { title, note, trust, ending }: Result) {
  const { x, z, heading, roll } = game.plane;
  const { tally, combo, slaps, fixed, broken } = game.report;
  const { gearDown, cow } = game;
  return {
    ...{ title, note, trust, ending, x, z, heading, roll, gearDown, cow },
    ...{ tally: { ...tally }, combo, slaps, fixed, broken },
    stickers: earned(game),
  };
}

/** The game for the crew, in steps, so that it does not change all the time. */
function boardOf(game: Game, flight: number): Board {
  const { repair, situation, result, verdict, plane } = game;
  return {
    flight,
    phase: result ? "over" : "flying",
    mode: game.mode,
    skies: game.skies,
    twist: game.twist,
    clip: game.line.clip,
    seconds: Math.round(game.timeLeft),
    points: result ? game.points : round(game.points, 100),
    closed: !game.prankable,
    united: game.united,
    care: [...game.care].map(([job, value]) => ({
      job,
      value: round(value, 10),
    })),
    situation: situation && {
      key: situation.key,
      round: `${flight}-${game.round}`,
      left: Math.max(0, Math.round(situation.left)),
    },
    repair: !repair
      ? null
      : repair.kind === "wires"
        ? {
            kind: "wires",
            left: Math.round(repair.left),
            wires: repair.wires,
            cut: [...repair.cut],
            rule: RULES.findIndex(({ text }) => text === repair.rule),
          }
        : repair.kind === "buttons"
          ? {
              kind: "buttons",
              left: Math.round(repair.left),
              panel: repair.panel,
              order: repair.order,
              done: repair.done,
            }
          : {
              kind: "gauge",
              left: Math.round(repair.left),
              green: repair.green,
              hits: repair.hits,
            },
    finds: game.finds
      .filter(({ taken, z }) => !taken && z < plane.z + 90)
      .slice(-20)
      .map(({ kind, x, z }) => ({ kind, x: round(x, 1), z: round(z, 1) })),
    cells: game.cells
      .filter(({ passed }) => !passed)
      .slice(-20)
      .map(({ x, z, radius, drift }) => ({
        x: round(x, 60),
        z: round(z, 1),
        radius: round(radius, 1),
        drift: round(drift, 0.1),
      })),
    hazards: game.hazards
      .filter(({ passed }) => !passed)
      .slice(-10)
      .map(({ kind, x, z, low, high, drift }) => ({
        kind,
        x: round(x, 20),
        z: round(z, 100),
        low: round(low, 1),
        high: round(high, 1),
        drift: round(drift, 0.1),
      })),
    chaser: game.chaser && {
      key: game.chaser.key,
      near: round(game.chaser.near, 0.25),
    },
    ending: result && {
      outcome: result.outcome,
      grade: result.grade,
      ...verdict,
      show: showOf(game, result),
    },
  };
}
/** What is worth telling. Seconds go by without anybody telling the crew. */
const newsIn = (board: Board) =>
  JSON.stringify({
    ...board,
    seconds: 0,
    situation: board.situation?.round,
    repair: board.repair && { ...board.repair, left: 0 },
  });

/** Connects the game in this browser with the friends in theirs. */
export function Host({
  room,
  game,
  flight,
  onCrew,
  onPrank,
}: {
  room: Room;
  game: RefObject<Game>;
  /** Number of the flight, or 0 when nobody flies. */
  flight: number;
  onCrew: (crew: Member[]) => void;
  onPrank: (thing: Thing, place: Place) => void;
}) {
  const { code, hostKey } = room;
  const sync = useMutation(api.rooms.sync);
  const settle = useMutation(api.crew.settle);
  const members = useQuery(api.crew.list, { code });
  const present = usePresence(api.presence, code, "tower");
  const incoming = useQuery(
    api.crew.incoming,
    flight ? { ...room, flight } : "skip",
  );
  const send = useSender(api.motion.append, {
    room: code,
    stream: hostKey,
    flushMs: 1000,
    onError: (error) => report("crew", error),
  });

  const here = (members ?? []).filter(({ name }) =>
    present?.some(({ userId, online }) => online && userId === name),
  );
  // As text, because the list is a new one every few seconds
  const who = JSON.stringify(here);
  const jobs = useRef<Job[]>([]);
  const tellCrew = useRef(onCrew);
  useEffect(() => {
    tellCrew.current = onCrew;
  });
  useEffect(() => {
    const crew = JSON.parse(who) as Member[];
    jobs.current = [...new Set(crew.map(({ job }) => job))];
    tellCrew.current(crew);
  }, [who]);

  const [decision, setDecision] = useState("");
  const votes = useQuery(
    api.crew.votes,
    decision ? { code, round: decision } : "skip",
  );
  useEffect(() => {
    if (votes) game.current.listen(votes);
  }, [votes, game]);

  const handled = useRef(new Set<string>());
  useEffect(() => {
    const fresh = (incoming ?? []).filter(({ id }) => !handled.current.has(id));
    if (!fresh.length) return;
    const now = game.current;
    const results = fresh.map(({ id, job, doing }) => {
      handled.current.add(id);
      if (doing.do === "work") return { id, worked: now.work(job, doing.good) };
      if (doing.do === "fix") return { id, worked: now.lendHand(doing.part) };
      const worked = now.prank(doing.thing, doing.place);
      if (worked) onPrank(doing.thing, doing.place);
      return { id, worked };
    });
    void settle({ code, hostKey, results });
  }, [incoming, game, settle, code, hostKey, onPrank]);

  useEffect(() => {
    if (!flight) return;
    let told = "";
    let toldAt = 0;
    let seconds = 0;
    let busy = false;
    const look = () => {
      const now = game.current;
      now.hire(jobs.current);
      setDecision(now.situation ? `${flight}-${now.round}` : "");
      if (!now.result) {
        const { x, z, altitude, speed, heading, roll, pitch } = now.plane;
        send({
          x: round(x, 0.1),
          z: round(z, 0.1),
          altitude: round(altitude, 0.1),
          speed: round(speed, 0.1),
          heading: round(heading, 0.001),
          roll: round(roll, 0.1),
          pitch: round(pitch, 0.1),
          panic: round(now.panic, 0.1),
        });
      }
      if (busy || performance.now() - toldAt < NEWS) return;
      const board = boardOf(now, flight);
      const news = newsIn(board);
      // Their clocks run by themselves. Ours stops when this page is hidden.
      const theirs = seconds - (performance.now() - toldAt) / 1000;
      if (news === told && Math.abs(theirs - now.timeLeft) < 2.5) return;
      busy = true;
      toldAt = performance.now();
      sync({ code, hostKey, now: board }).then(
        () => {
          told = news;
          seconds = board.seconds;
          busy = false;
        },
        () => (busy = false),
      );
    };
    look();
    const timer = setInterval(look, TICK);
    return () => clearInterval(timer);
  }, [flight, game, send, sync, code, hostKey]);

  return null;
}
