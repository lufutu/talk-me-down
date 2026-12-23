import {
  KeyboardIcon,
  LightbulbIcon,
  PaperPlaneRightIcon,
} from "@phosphor-icons/react";
import { useAction, useMutation, useQuery } from "convex/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { api } from "../convex/_generated/api";
import { Host } from "./crew/Host";
import { Care, Splats, type SplatsHandle } from "./crew/Hud";
import { Invite } from "./crew/Invite";
import { TOWER, useParty } from "./crew/party";
import { savedRoom, saveRoom, type Member, type Room } from "./crew/room";
import { Names } from "./crew/Talk";
import { kindness, nextOrder } from "./game/coach";
import type { Place, Thing } from "./game/crew";
import { Game, type Moment } from "./game/game";
import type { ChaserKey } from "./game/hazards";
import type { Result } from "./game/landing";
import { CLIPS } from "./game/lines";
import { MODES } from "./game/modes";
import type { Plane } from "./game/plane";
import type { Cast } from "./scene/friends";
import { SLIDE_SECONDS, Stage, type Shout } from "./scene/Stage";
import { useArrivals, useTaps } from "./sound/hooks";
import { Sound } from "./sound/sound";
import { Booth } from "./ui/Booth";
import { Pops, type PopsHandle } from "./ui/Effects";
import { Forecast } from "./ui/Forecast";
import {
  Bubble,
  Dials,
  SoundButtons,
  Panic,
  Timer,
  Wave,
  type DialsHandle,
} from "./ui/Hud";
import { NoseCam } from "./ui/NoseCam";
import { Quick, type Controls } from "./ui/Quick";
import { Radar, type RadarHandle } from "./ui/Radar";
import { Passport } from "./ui/Passport";
import { addFlight, readRecords } from "./ui/records";
import { Reels } from "./ui/Reels";
import { RepairPanel, type RepairHandle } from "./ui/RepairPanel";
import { ResultCard, type Flight, type Mine } from "./ui/ResultCard";
import { Gains, Score, type GainsHandle } from "./ui/Score";
import type { StickerKey } from "./game/stickers";
import { SituationCard } from "./ui/SituationCard";
import { Timing, type Reaction } from "./ui/Timing";
import { Title, type Choice } from "./ui/Title";
import { report } from "./report";
import { isFixing, isPicking, parseCommands } from "./voice/commands";
import { Echo } from "./voice/echo";
import { BLOCKED, listen, type CallStep, type Order } from "./voice/listen";

type Phase = "title" | "connecting" | "flying" | "over";

const PROBLEMS = {
  no_key: "The AssemblyAI key is not set yet. See README.md, step 2.",
  bad_key: "AssemblyAI refused the key. Check it and set it again.",
  limit: "No more voice flights today. You can still type your orders.",
  unavailable: "The speech service did not answer. Try again in a moment.",
};
const SHOW_TIMING = new URLSearchParams(location.search).has("timing");

const CHOICE = "choice";
function savedChoice(): Choice {
  try {
    const saved = JSON.parse(localStorage.getItem(CHOICE) ?? "{}") as Choice;
    if (saved.mode in MODES) return { mode: saved.mode };
  } catch {
    // Something else wrote there. Start over.
  }
  return { mode: "normal" };
}
/** The endings that this player has not seen yet come first. */
const newGame = ({ mode }: Choice) =>
  new Game(Math.random, { mode, known: new Set(readRecords().endings) });
const CHASED: Record<ChaserKey, string> = {
  shark: "SHARK!",
  kraken: "TENTACLES!",
  space: "ALIENS!",
  cloud: "GRUMPY!",
};
/** Orders with a button, which waves instead of a written hint. */
const HAS_BUTTON =
  /^(Turn|Straighten|Pull up|Push|Level|Slap|Wheels|Slow|Boo|Hold|Put it)/;
/** Seconds that the slot machine stays on the screen. */
const REELS = 5;

/** The parts of a flight that are drawn by React, a few times a second. */
function look(flight: Game) {
  const { repair, plane, situation } = flight;
  const controls: Controls = {
    hands: flight.hands,
    gearDown: flight.gearDown,
    fast: plane.target.speed > 120,
    turn: Math.abs(plane.target.roll) > 2 ? Math.sign(plane.target.roll) : 0,
    climb: Math.abs(plane.target.pitch) > 1 ? Math.sign(plane.target.pitch) : 0,
    tick: Math.floor(flight.clock / 14),
    kind: kindness(flight),
    hiccups: flight.hiccups,
  };
  // The answer to a repair is in the manual, so only give it away at the end.
  const stuck = !repair || repair.left < 7;
  const order =
    nextOrder(flight) ??
    (!flight.slaps && flight.clock > 30 && flight.pilot.state === "asleep"
      ? "Slap the pilot"
      : "");
  return {
    line: flight.line,
    panic: flight.panic,
    seconds: flight.timeLeft,
    // The choices of a situation are on the screen already.
    hint: flight.quiet > 3.5 && stuck && !situation ? order : "",
    skies: flight.skies,
    twist: flight.twist,
    points: flight.points,
    combo: flight.combo,
    double: flight.double,
    clovers: flight.clovers,
    reels: flight.clock < REELS,
    controls,
    care: [...flight.care].map(([job, value]) => ({ job, value })),
    united: flight.united,
    situation: situation && { ...situation },
    repair: repair && { ...repair },
    threat: flight.threat,
  };
}

function browserId() {
  const saved = localStorage.getItem("browserId");
  if (saved) return saved;
  const id = crypto.randomUUID();
  localStorage.setItem("browserId", id);
  return id;
}

export default function App() {
  const startSession = useAction(api.voice.startSession);
  const recordReaction = useMutation(api.reactions.record);
  const recordLanding = useMutation(api.landings.record);
  const everyone = useQuery(api.landings.recent);
  const saved = useQuery(api.reactions.recent, SHOW_TIMING ? {} : "skip");

  const slaps = useQuery(api.landings.slaps);
  const [records, setRecords] = useState(readRecords);
  const [choice, setChoice] = useState(savedChoice);
  const [firstGame] = useState(() => newGame(choice));
  const game = useRef(firstGame);
  const [echo] = useState(() => new Echo());
  const [sound] = useState(
    () => new Sound((text, from, to) => echo.say(text, from, to)),
  );
  /** What the sound already followed: Gary's line, his hands, the wheels. */
  const played = useRef({ line: -1, hands: "on", gear: false, panic: 0 });
  const openRoom = useMutation(api.rooms.open);
  const [room, setRoom] = useState<Room | null>(savedRoom);
  const [crew, setCrew] = useState<Member[]>([]);
  const cast = useRef<Cast | null>(null);
  const onCast = useCallback((now: Cast | null) => {
    cast.current = now;
  }, []);
  const party = useParty(
    room && { code: room.code, key: room.hostKey },
    TOWER,
    cast,
    sound,
  );
  const names = crew.map(({ name }) => name);
  useArrivals(sound, names);
  const phaseNow = useRef<Phase>("title");
  // In the air the radio and the panel make their own noises.
  const isQuiet = useCallback(() => phaseNow.current === "flying", []);
  useTaps(sound, isQuiet);
  /** Number of this flight for the friends, or 0 on the ground. */
  const [flightId, setFlightId] = useState(0);
  const invitation = useRef<HTMLDialogElement>(null);
  const splats = useRef<SplatsHandle>(null);
  const pops = useRef<PopsHandle>(null);
  const gains = useRef<GainsHandle>(null);
  const repairs = useRef<RepairHandle>(null);
  /** What the radar saw last. In the fog that is a while ago. */
  const seen = useRef<{ plane: Plane; at: number } | null>(null);
  const waiting = useRef<Order[]>([]);
  const hangUp = useRef<(() => void) | null>(null);
  const turnHadOrder = useRef(false);
  const dials = useRef<DialsHandle>(null);
  const radar = useRef<RadarHandle>(null);
  const nose = useRef<HTMLDivElement>(null);
  const wave = useRef<HTMLDivElement>(null);
  /** What the tower shouts at Gary. */
  const shout = useRef<Shout>({ words: 0, level: null });
  const input = useRef<HTMLInputElement>(null);
  const slow = useRef(0);
  const ended = useRef(0);

  const [phase, setPhase] = useState<Phase>("title");
  const [step, setStep] = useState<CallStep>("microphone");
  const [voice, setVoice] = useState(false);
  const [problem, setProblem] = useState("");
  const [heard, setHeard] = useState({ text: "", final: true });
  const [typed, setTyped] = useState("");
  const [touchdown, setTouchdown] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [flown, setFlown] = useState<
    (Flight & Mine & { fresh: StickerKey[]; stickers: StickerKey[] }) | null
  >(null);
  /** The passport is open. `stamped` right after a flight. */
  const [passport, setPassport] = useState<null | "look" | "stamped">(null);
  const [shown, setShown] = useState(() => look(firstGame));

  const takeOff = useCallback(
    (withVoice: boolean) => {
      game.current = newGame(choice);
      if (import.meta.env.DEV)
        Object.assign(window, { game: game.current, sound });
      played.current = { line: -1, hands: "on", gear: false, panic: 0 };
      seen.current = null;
      ended.current = 0;
      slow.current = 1;
      setVoice(withVoice);
      setResult(null);
      setTouchdown(false);
      setHeard({ text: "", final: true });
      setFlightId(Date.now());
      setPhase("flying");
    },
    [choice, sound],
  );

  useEffect(() => {
    phaseNow.current = phase;
    // On a phone the keyboard would cover half of the plane.
    if (phase === "flying" && !voice && matchMedia("(pointer: fine)").matches)
      input.current?.focus();
  }, [phase, voice]);

  const friends = crew.length;
  // Runs right after a frame is drawn, so an order is timed until it shows.
  const onFrame = useCallback(
    (dt: number, moments: Moment[]) => {
      if (phaseNow.current !== "flying") return;
      const flight = game.current;
      const before = played.current;
      if (flight.hands !== before.hands) {
        if (flight.hands === "yoke_out") sound.pop();
        else if (before.hands === "yoke_out") sound.click();
        before.hands = flight.hands;
      }
      if (flight.gearDown && !before.gear) {
        before.gear = true;
        sound.gear();
      }
      if (flight.line.id !== before.line) {
        before.line = flight.line.id;
        void sound.say(flight.line, flight.panic, flight.helium);
        if (flight.line.clip.startsWith("sneeze-")) sound.sample("sneeze");
        slow.current = 1;
      }
      for (const moment of moments) {
        sound.play(moment, flight.skies);
        const { chaser } = flight;
        pops.current?.show(
          moment,
          moment === "chase" && chaser ? CHASED[chaser.key] : undefined,
        );
        if (moment === "chase" && chaser) sound.chase(chaser.key);
        const newest = flight.hazards.at(-1);
        if (moment === "hazard" && newest) sound.hazard(newest.kind);
        if (moment === "situation" && flight.situation)
          sound.trouble(flight.situation.key);
        slow.current = 1;
      }
      for (const { points } of flight.gained.splice(0))
        gains.current?.show(points);
      if (before.panic - flight.panic > 11) pops.current?.show("phew");
      before.panic = flight.panic;
      if (!flight.result)
        sound.fly(flight.plane, flight.timeLeft, {
          snoring: flight.pilot.state === "asleep",
          rain: flight.skies.includes("storm"),
          windy:
            flight.skies.includes("wind") || flight.skies.includes("storm"),
          screaming: friends > 0 && flight.panic > 85,
        });
      dials.current?.draw(flight.plane);
      const age = (seen.current?.at ?? 999) - flight.timeLeft;
      if (!flight.skies.includes("fog") || age > 2 || !seen.current)
        seen.current = { plane: { ...flight.plane }, at: flight.timeLeft };
      radar.current?.draw(
        seen.current.plane,
        flight.wind,
        flight.blind > 0,
        flight,
      );
      repairs.current?.draw(flight.repair);

      if (waiting.current.length) {
        const now = performance.now();
        const drawn = waiting.current.map(({ action, spokenAt, early }) => ({
          id: Math.random(),
          action,
          early,
          total: Math.max(0, now - spokenAt),
        }));
        waiting.current = [];
        if (SHOW_TIMING)
          setReactions((all) => [...drawn.reverse(), ...all].slice(0, 200));
        for (const { action, total, early } of drawn)
          void recordReaction({
            action: isFixing(action)
              ? "fix"
              : isPicking(action)
                ? "pick"
                : action,
            latencyMs: Math.round(total),
            early,
          });
      }

      if (flight.result) {
        if (!ended.current) {
          hangUp.current?.();
          setTouchdown(true);
          sound.land(flight.result.outcome);
          const { outcome, score, trust } = flight.result;
          const { report } = flight;
          const { mode, twist, slaps, fixed, points } = report;
          const added = addFlight(
            flight,
            flightId,
            crew.map(({ name }) => name),
          );
          setRecords(added.records);
          setFlown({
            ...report,
            tally: { ...report.tally },
            fresh: added.entry.fresh,
            stickers: added.entry.stickers,
            best: added.records.best,
            isBest: added.entry.isBest,
            endings: added.records.endings.length,
            isNew: added.isNew,
          });
          void recordLanding({
            outcome,
            score,
            trust,
            seconds: Math.round(flight.clock),
            orders: flight.orders,
            voice,
            mode,
            skies: [...flight.seen],
            twist,
            points,
            slaps,
            fixed,
          });
        }
        ended.current += dt;
        if (ended.current > SLIDE_SECONDS) {
          setResult(flight.result);
          setPhase("over");
        }
        return;
      }
      slow.current += dt;
      if (slow.current < 0.15) return;
      slow.current = 0;
      setShown(look(flight));
    },
    [crew, flightId, friends, recordLanding, recordReaction, sound, voice],
  );

  useEffect(() => {
    // After a landing the band plays the end, and then the lobby by itself.
    if (phase === "title") sound.music.play("lobby");
    else if (phase === "flying") sound.music.play("flight");
    else if (phase === "connecting") sound.music.play(null);
  }, [phase, sound]);
  const talking = !!party.call || (voice && phase === "flying");
  useEffect(() => sound.music.soften(talking), [talking, sound]);
  useEffect(() => {
    void sound.preload(CLIPS);
    return () => {
      sound.hush();
      sound.stopEngine();
      sound.music.play(null);
    };
  }, [sound]);

  const onPrank = useCallback(
    (thing: Thing, place: Place) => {
      splats.current?.show(thing, place);
      sound.prank(thing);
    },
    [sound],
  );
  const invite = async () => {
    if (room) return invitation.current?.showModal();
    const hostKey = crypto.randomUUID();
    const code = await openRoom({ hostKey }).catch(() => null);
    if (!code) return setProblem("No room for friends now. Try again soon.");
    saveRoom({ code, hostKey });
    // The invitation is only there once there is a room
    flushSync(() => setRoom({ code, hostKey }));
    invitation.current?.showModal();
  };
  const peek = useCallback(
    () => nose.current?.getBoundingClientRect() ?? null,
    [],
  );
  const mouth = useCallback(() => sound.mouth(), [sound]);
  const ding = useCallback(() => sound.play("beep"), [sound]);

  const talk = () => {
    sound.start();
    setProblem("");
    setPhase("connecting");
    hangUp.current = listen(
      async () => {
        const session = await startSession({ browserId: browserId() });
        if (!session.ok) throw new Error(PROBLEMS[session.reason]);
        return session;
      },
      {
        onStep: setStep,
        onReady: () => takeOff(true),
        isEcho: (words) => echo.find(words),
        onLevel: (peak) => {
          const level = Math.min(0.88, peak * 1.7);
          wave.current?.style.setProperty("--level", String(level));
          shout.current.level = level;
        },
        onOrder: (order) => {
          const ago = (performance.now() - order.spokenAt) / 1000;
          const used = game.current.order(
            order.action,
            order.amount,
            order.fixes,
            ago,
            order.said,
          );
          if (!used) return;
          turnHadOrder.current = true;
          waiting.current.push(order);
        },
        onVoice: () => {
          game.current.voice();
          // It may be Gary in the loudspeaker. Then wait for the words.
          if (!sound.mouth()) shout.current.words = 0.8;
        },
        onTranscript: (text, final) => {
          if (!final) shout.current.words = 0.8;
          setHeard({ text, final });
          if (!final) return;
          if (!turnHadOrder.current) game.current.mumble(text);
          turnHadOrder.current = false;
        },
        onEnd: (message) => {
          if (message && message !== BLOCKED) report("voice", message);
          hangUp.current = null;
          shout.current.level = null;
          if (phaseNow.current === "connecting") {
            setPhase("title");
            setProblem(message);
          } else if (!game.current.result) {
            // The line dropped in the middle of a flight: keep playing.
            setVoice(false);
            setHeard({
              text: message && "The radio is dead. Type to Gary!",
              final: true,
            });
          }
        },
      },
    );
  };
  useEffect(() => () => hangUp.current?.(), []);
  useEffect(() => {
    if (phase !== "connecting" || step !== "line") return;
    sound.ring();
    const ringing = setInterval(() => sound.ring(), 2200);
    return () => clearInterval(ringing);
  }, [phase, step, sound]);

  const send = (order: string) => {
    const text = order.trim();
    if (!text) return;
    const commands = parseCommands(text.split(/\s+/), true);
    const used = commands.filter(({ action, amount, said }) =>
      game.current.order(action, amount, false, 0, said),
    );
    if (!used.length) game.current.mumble(text);
    shout.current.words = Math.min(2.6, 0.7 + text.length * 0.045);
    setHeard({ text, final: true });
    setTyped("");
  };
  const choose = (next: Choice) => {
    localStorage.setItem(CHOICE, JSON.stringify(next));
    setChoice(next);
    // The sky behind the title rolls again too.
    game.current = newGame(next);
  };

  const flying = phase === "flying";
  const { call } = party;
  const onRadio = voice && flying;
  useEffect(() => {
    // Gary would take an order from a friend's voice in the loudspeaker.
    call?.deafen(onRadio);
  }, [call, onRadio]);
  const { repair, situation } = shown;
  const score = (
    <Score
      points={shown.points}
      combo={shown.combo}
      clovers={shown.clovers}
      double={shown.double}
    />
  );
  const forecast = (
    <Forecast mode={choice.mode} skies={shown.skies} twist={shown.twist} />
  );
  const written =
    voice ||
    !(HAS_BUTTON.test(shown.hint) || shown.hint === shown.controls.kind);
  return (
    <main className="relative h-full overflow-clip select-none">
      <Stage
        game={game}
        running={flying}
        onFrame={onFrame}
        mouth={mouth}
        peek={peek}
        shout={shout}
        people={crew}
        onCast={onCast}
        level={party.level}
      />

      {(phase === "title" || phase === "connecting") && crew.length > 0 && (
        <Names cast={cast} party={party} people={names} />
      )}
      {(phase === "title" || phase === "connecting") && !crew.length && (
        <Booth className="bottom-0 left-0 hidden h-72 w-80 roomy:block" />
      )}
      {(phase === "title" || phase === "connecting") && (
        <Title
          calling={phase === "connecting" ? step : null}
          problem={problem}
          choice={choice}
          records={records}
          line={firstGame.line.text}
          friends={crew.length}
          party={crew.length ? party : null}
          sound={sound}
          onPassport={() => {
            sound.start();
            setPassport("look");
          }}
          onInvite={() => void invite()}
          onChoose={choose}
          onTalk={talk}
          onType={() => {
            sound.start();
            setProblem("");
            takeOff(false);
          }}
          onCancel={() => hangUp.current?.()}
        />
      )}

      {flying && !touchdown && shown.panic > 60 && (
        <div
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_9rem_1rem_var(--color-hot)] transition-opacity"
          style={{ opacity: (shown.panic - 60) / 40 }}
        />
      )}
      {flying && <Gains ref={gains} />}
      {flying && <Pops ref={pops} />}
      {flying && <Splats ref={splats} />}
      {room && (
        <Host
          room={room}
          game={game}
          flight={flightId}
          onCrew={setCrew}
          onPrank={onPrank}
        />
      )}
      {room && <Invite ref={invitation} room={room} crew={crew} />}
      {flying && !touchdown && (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 big:p-5">
          <div className="flex min-h-0 items-start justify-between gap-2">
            <div className="flex w-46 flex-col gap-4 big:w-min big:gap-6">
              <Dials ref={dials} />
              <Bubble
                key={shown.line.id}
                from={shown.line.pilot ? "Captain" : "Gary"}
              >
                {shown.line.text}
              </Bubble>
              {SHOW_TIMING && <Timing reactions={reactions} everyone={saved} />}
            </div>
            <div className="flex flex-col items-center gap-2 big:absolute big:left-1/2 big:-translate-x-1/2 big:flex-row">
              <div className="hidden flat:block big:block">{score}</div>
              <div className="flex flex-col items-center gap-2 flat:flex-row big:flex-row">
                <Timer seconds={shown.seconds} />
                <SoundButtons sound={sound} />
              </div>
              <div className="hidden flat:block big:absolute big:top-full big:left-1/2 big:mt-2 big:block big:-translate-x-1/2">
                {forecast}
              </div>
            </div>
            <Panic value={shown.panic} />
            <div
              className={`absolute top-40 right-3 flat:top-3 flat:right-22 big:top-54 big:right-5 ${repair ? "max-big:hidden" : ""}`}
            >
              <Radar ref={radar} />
              <Care bars={shown.care} united={shown.united} />
            </div>
          </div>

          {shown.threat && (
            <div className="absolute top-81 left-3 flat:top-24 flat:left-1/2 flat:-translate-x-1/2 big:top-33 big:left-1/2 big:-translate-x-1/2">
              <NoseCam
                ref={nose}
                threat={shown.threat}
                onDodge={voice ? undefined : () => send("dodge")}
              />
            </div>
          )}
          <div className="mx-auto flex w-full max-w-4xl shrink-0 flex-col items-center gap-2">
            {shown.reels && !situation && !repair && (
              <Reels skies={shown.skies} twist={shown.twist} onStop={ding} />
            )}
            {written && (
              <p
                className={`flat:hidden flex items-center gap-1.5 rounded-full bg-paper py-1 pr-4 pl-2.5 text-lg font-bold transition-opacity big:text-xl ${shown.hint ? "" : "opacity-0"}`}
              >
                <LightbulbIcon
                  weight="fill"
                  color="#e0a100"
                  className="size-6"
                />
                “{shown.hint}”
              </p>
            )}
            {repair && (
              <div className="flex w-full justify-center flat:absolute flat:top-3 flat:right-22 flat:w-76">
                <RepairPanel
                  key={repair.kind}
                  ref={repairs}
                  repair={repair}
                  onSay={voice ? undefined : send}
                />
              </div>
            )}
            {/* On a phone there is no room for these at the top. */}
            <div className="flex items-center gap-1.5 flat:hidden big:hidden">
              {score}
              {forecast}
            </div>
            {situation && (
              <SituationCard
                key={situation.key}
                now={situation}
                onSay={voice ? undefined : send}
              />
            )}
            {!voice && (
              <Quick
                now={shown.controls}
                hint={shown.hint}
                repairing={!!repair}
                deciding={!!situation}
                onSay={send}
              />
            )}
            <div className="pointer-events-auto relative flex min-h-16 w-full items-center gap-4 rounded-3xl bg-ink px-5 py-3 text-paper big:min-h-20 big:px-8">
              {/* He stands behind the buttons, if there are any. */}
              <Booth
                className={`bottom-full -left-4 w-36 flat:h-28 flat:w-31 big:w-56 roomy:fixed roomy:bottom-0 roomy:left-0 roomy:h-72 roomy:w-80 ${voice ? "h-32 big:h-50" : "h-62 big:h-70"}`}
              />
              {voice ? (
                <>
                  <Wave ref={wave} />
                  <span className="h-10 w-0.5 rounded-full bg-paper/60" />
                  <p
                    className={`line-clamp-2 flex-1 text-xl leading-tight font-semibold big:text-3xl ${heard.final ? "" : "opacity-75"}`}
                  >
                    {heard.text || "Talk to Gary"}
                  </p>
                  <button
                    type="button"
                    onClick={() => hangUp.current?.()}
                    aria-label="Type instead"
                    title="Type instead"
                    className="press grid size-12 place-items-center rounded-2xl bg-paper/15"
                  >
                    <KeyboardIcon weight="fill" className="size-7" />
                  </button>
                </>
              ) : (
                <form
                  className="flex w-full gap-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    send(typed);
                  }}
                >
                  <input
                    ref={input}
                    value={typed}
                    onChange={(event) => setTyped(event.target.value)}
                    aria-label="Type an order"
                    placeholder={heard.text || "Turn left gently"}
                    autoComplete="off"
                    className="min-w-0 flex-1 bg-transparent text-xl font-semibold placeholder:text-paper/60 big:text-3xl"
                  />
                  <button
                    aria-label="Say it"
                    className="press grid h-12 w-16 place-items-center rounded-2xl bg-paper text-ink"
                  >
                    <PaperPlaneRightIcon weight="fill" className="size-7" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {phase === "over" && crew.length > 0 && (
        <Names cast={cast} party={party} people={names} />
      )}
      {phase === "over" && result && flown && (
        <ResultCard
          result={result}
          flight={flown}
          mine={flown}
          slaps={slaps}
          everyone={everyone}
          crew={
            room && crew.length > 0
              ? { code: room.code, flight: flightId, party, people: crew }
              : undefined
          }
          sound={sound}
          fresh={flown.fresh}
          stickers={flown.stickers}
          onPassport={() => setPassport("stamped")}
          onAgain={() => (voice ? again() : takeOff(false))}
          onHome={() => {
            sound.hush();
            game.current = newGame(choice);
            setFlightId(0);
            setPhase("title");
          }}
        />
      )}
      {passport && (
        <Passport
          sound={sound}
          stamped={passport === "stamped"}
          onClose={() => {
            setPassport(null);
            setRecords(readRecords());
          }}
        />
      )}
    </main>
  );

  function again() {
    game.current = newGame(choice);
    setFlightId(0);
    talk();
  }
}
