import {
  KeyboardIcon,
  LightbulbIcon,
  PaperPlaneRightIcon,
} from "@phosphor-icons/react";
import { useAction, useMutation, useQuery } from "convex/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { kindness, nextOrder } from "./game/coach";
import { Game, type Moment } from "./game/game";
import type { Result } from "./game/landing";
import { CLIPS } from "./game/lines";
import { MODES } from "./game/modes";
import type { Plane } from "./game/plane";
import { SLIDE_SECONDS, Stage } from "./scene/Stage";
import { Sound } from "./sound/sound";
import { Pops, type PopsHandle } from "./ui/Effects";
import { Forecast } from "./ui/Forecast";
import {
  Bubble,
  Dials,
  Mute,
  Panic,
  Timer,
  Wave,
  type DialsHandle,
} from "./ui/Hud";
import { Quick, type Controls } from "./ui/Quick";
import { Radar, type RadarHandle } from "./ui/Radar";
import { addFlight, readRecords } from "./ui/records";
import { Reels } from "./ui/Reels";
import { RepairPanel, type RepairHandle } from "./ui/RepairPanel";
import { ResultCard, type Flight } from "./ui/ResultCard";
import { Gains, Score, type GainsHandle } from "./ui/Score";
import { SituationCard } from "./ui/SituationCard";
import { Timing, type Reaction } from "./ui/Timing";
import { Title, type Choice } from "./ui/Title";
import { isFixing, isPicking, parseCommands } from "./voice/commands";
import { Echo } from "./voice/echo";
import { listen, type CallStep, type Order } from "./voice/listen";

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
const newGame = ({ mode }: Choice) => new Game(Math.random, { mode });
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
    situation: situation && { ...situation },
    repair: repair && { ...repair },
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
  const [muted, setMuted] = useState(sound.muted);
  /** What the sound already followed: Gary's line, his hands, the wheels. */
  const played = useRef({ line: -1, hands: "on", gear: false, panic: 0 });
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
  const wave = useRef<HTMLDivElement>(null);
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
  const [flown, setFlown] = useState<Flight | null>(null);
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
      setPhase("flying");
    },
    [choice, sound],
  );

  const phaseNow = useRef(phase);
  useEffect(() => {
    phaseNow.current = phase;
    // On a phone the keyboard would cover half of the plane.
    if (phase === "flying" && !voice && matchMedia("(pointer: fine)").matches)
      input.current?.focus();
  }, [phase, voice]);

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
        slow.current = 1;
      }
      for (const moment of moments) {
        sound.play(moment);
        pops.current?.show(moment);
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
          const { mode, twist, slaps, fixed, failed, points, tally } = flight;
          const added = addFlight(flight);
          setRecords(added.records);
          const broken = fixed + failed + (flight.repair ? 1 : 0);
          setFlown({
            mode,
            twist,
            points,
            tally: { ...tally },
            combo: flight.bestCombo,
            slaps,
            fixed,
            broken,
            fresh: added.fresh,
            best: added.records.best,
            isBest: added.isBest,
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
    [recordLanding, recordReaction, sound, voice],
  );

  useEffect(() => {
    void sound.preload(CLIPS);
    return () => {
      sound.hush();
      sound.stopEngine();
    };
  }, [sound]);

  const mouth = useCallback(() => sound.mouth(), [sound]);
  const ding = useCallback(() => sound.play("beep"), [sound]);
  const toggleSound = () => {
    sound.mute(!muted);
    setMuted(!muted);
  };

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
        onLevel: (peak) =>
          wave.current?.style.setProperty(
            "--level",
            String(Math.min(0.88, peak * 1.7)),
          ),
        onOrder: (order) => {
          turnHadOrder.current = true;
          const ago = (performance.now() - order.spokenAt) / 1000;
          game.current.order(
            order.action,
            order.amount,
            order.fixes,
            ago,
            order.said,
          );
          waiting.current.push(order);
        },
        onTranscript: (text, final) => {
          setHeard({ text, final });
          if (!final) return;
          if (!turnHadOrder.current && text.split(" ").length > 1)
            game.current.confused();
          turnHadOrder.current = false;
        },
        onEnd: (message) => {
          hangUp.current = null;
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
    for (const { action, amount, said } of commands)
      game.current.order(action, amount, false, 0, said);
    if (!commands.length) game.current.confused();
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
      <Stage game={game} running={flying} onFrame={onFrame} mouth={mouth} />

      {(phase === "title" || phase === "connecting") && (
        <Title
          calling={phase === "connecting" ? step : null}
          problem={problem}
          choice={choice}
          records={records}
          line={firstGame.line.text}
          muted={muted}
          onMute={toggleSound}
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
                <Mute muted={muted} onToggle={toggleSound} />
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
            </div>
          </div>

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
            <div className="pointer-events-auto flex min-h-16 w-full items-center gap-4 rounded-3xl bg-ink px-5 py-3 text-paper big:min-h-20 big:px-8">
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

      {phase === "over" && result && flown && (
        <ResultCard
          result={result}
          flight={flown}
          slaps={slaps}
          everyone={everyone}
          onAgain={() => (voice ? again() : takeOff(false))}
          onHome={() => {
            sound.hush();
            game.current = newGame(choice);
            setPhase("title");
          }}
        />
      )}
    </main>
  );

  function again() {
    game.current = newGame(choice);
    talk();
  }
}
