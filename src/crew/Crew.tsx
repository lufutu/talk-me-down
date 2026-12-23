import { usePlayback } from "@convex-dev/batched-replay/react";
import usePresence from "@convex-dev/presence/react";
import { MaskHappyIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { useMutation, useQuery } from "convex/react";
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { api } from "../../convex/_generated/api";
import { ALL_JOBS, JOBS, LOW, prankText, type Job } from "../game/crew.ts";
import { isEnding } from "../game/endings.ts";
import { isPilotLine, LINES, type LineKey } from "../game/lines.ts";
import { saveSelf, savedSelf, SEATS } from "../game/looks.ts";
import { newPlane } from "../game/plane.ts";
import {
  GREEN_HALF,
  needle,
  RULES,
  type Color,
  type Repair,
} from "../game/repairs.ts";
import { SITUATIONS } from "../game/situations.ts";
import { drawn } from "../loading.ts";
import { report } from "../report.ts";
import type { Cast } from "../scene/friends.ts";
import { useArrivals, useTaps } from "../sound/hooks.ts";
import { Sound } from "../sound/sound.ts";
import { Booth } from "../ui/Booth.tsx";
import { Bubble, SoundButtons, Panic, Timer } from "../ui/Hud.tsx";
import { Passport, PassportButton } from "../ui/Passport.tsx";
import { Radar, type RadarHandle } from "../ui/Radar.tsx";
import { addRide, isSticker, readRecords } from "../ui/records.ts";
import { RepairPanel, type RepairHandle } from "../ui/RepairPanel.tsx";
import { ResultCard } from "../ui/ResultCard.tsx";
import { JOB_SIGNS, THING_SIGNS } from "../ui/signs.ts";
import { Mischief } from "./Mischief.tsx";
import { TOWER, useParty, type Party } from "./party.ts";
import {
  crewKey,
  hasEnded,
  type Board,
  type Ended,
  type Member,
  type Motion,
} from "./room.ts";
import { Emotes, Log, Names, TalkBar, VoiceButton } from "./Talk.tsx";
import { Work } from "./Tasks.tsx";
import { Wardrobe } from "./Wardrobe.tsx";

/** What Gary says, from the name of its recording. */
function words(clip: string) {
  const [, key, i] = /^(.+)-(\d+)$/.exec(clip) ?? [];
  return LINES[key as LineKey]?.[Number(i)] ?? "…";
}

/** Counts down between two pieces of news. */
function useCountdown(seconds: number, news: unknown) {
  const [now, setNow] = useState(seconds);
  useEffect(() => {
    const start = performance.now();
    const tick = () =>
      setNow(Math.max(0, seconds - (performance.now() - start) / 1000));
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [seconds, news]);
  return now;
}

/** The plane and Gary's face, live and a second or two late. */
function Live({
  code,
  board,
  children,
}: {
  code: string;
  board: Board;
  /** Stands above the thermometer, which has Gary's face. */
  children: ReactNode;
}) {
  const radar = useRef<RadarHandle>(null);
  const { values } = usePlayback<Motion>(api.motion, {
    room: code,
    interpolate: true,
  });
  const now = values.get("plane");
  useEffect(() => {
    if (!now) return;
    const { panic: _, ...rest } = now;
    const target = { roll: rest.roll, pitch: rest.pitch, speed: rest.speed };
    const plane = { ...newPlane(() => 0.5), ...rest, target };
    radar.current?.draw(plane, 0, false, {
      finds: board.finds.map((find) => ({ ...find, age: 9, taken: false })),
      cells: board.cells.map((cell) => ({
        ...cell,
        age: 9,
        closest: 1,
        passed: false,
      })),
      hazards: (board.hazards ?? []).map((hazard) => ({
        ...hazard,
        age: 9,
        passed: false,
      })),
      chaser: board.chaser ?? null,
    });
  });
  return (
    <div className="flex items-stretch gap-2.5">
      <div className="[&_canvas]:w-36">
        <Radar ref={radar} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-end justify-between gap-3 [&>div]:max-w-full">
        {children}
        <Panic value={now?.panic ?? 30} />
      </div>
    </div>
  );
}

/** The jobs, how well each one is looked after, and which one is yours. */
function Jobs({
  mine,
  crew,
  care,
  onPick,
}: {
  mine: Job | undefined;
  crew: Member[];
  /** How well each job is done, or null when there is nothing to do. */
  care: Board["care"] | null;
  onPick: (job: Job) => void;
}) {
  return (
    <div className="grid w-full grid-cols-4 gap-1.5">
      {ALL_JOBS.map((job) => {
        const Sign = JOB_SIGNS[job];
        const value = care?.find((bar) => bar.job === job)?.value;
        const low = value !== undefined && value < LOW;
        const who = crew.filter((x) => x.job === job).length;
        return (
          <button
            key={job}
            type="button"
            aria-pressed={job === mine}
            aria-label={`${JOBS[job].name}, ${who} here`}
            onClick={() => onPick(job)}
            className={`press relative grid place-items-center gap-1 rounded-2xl p-2 ${job === mine ? "bg-pop text-ink" : "bg-ink text-paper"}`}
          >
            <Sign weight="fill" className={`size-8 ${low ? "tremble" : ""}`} />
            {care && (
              <span
                className={`h-2 w-full overflow-clip rounded-full ${job === mine ? "bg-ink/20" : "bg-paper/25"}`}
              >
                <span
                  className={`block h-full origin-left rounded-full transition-transform duration-500 ${low ? "bg-hot" : "bg-go"}`}
                  style={{ transform: `scaleX(${(value ?? 0) / 100})` }}
                />
              </span>
            )}
            {who > 0 && (
              <span className="absolute -top-1.5 -right-1 grid size-5 place-items-center rounded-full bg-paper text-xs font-bold text-ink">
                {who}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** The manual again, for the friend who looks after the engine. */
function Fix({
  now,
  onFix,
}: {
  now: NonNullable<Board["repair"]>;
  onFix: (part: string) => void;
}) {
  const panel = useRef<RepairHandle>(null);
  const [start] = useState(() => performance.now());
  const left = useCountdown(now.left, now);
  const repair: Repair =
    now.kind === "gauge"
      ? { ...now, clock: 0, held: 0 }
      : now.kind === "buttons"
        ? now
        : {
            ...now,
            rule: RULES[now.rule]?.text ?? "",
            // Only the game knows. This one is never read.
            answer: now.wires[0],
          };
  const clock = () => (performance.now() - start) / 1000;
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      panel.current?.draw(
        repair.kind === "gauge"
          ? { ...repair, left, clock: clock() }
          : { ...repair, left },
      );
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  });
  return (
    <RepairPanel
      ref={panel}
      repair={repair}
      onSay={(text) => {
        const part = /(?:Cut|Press) the (\w+)/.exec(text)?.[1];
        if (part) return onFix(part);
        if (repair.kind !== "gauge") return;
        if (Math.abs(needle(clock()) - repair.green) <= GREEN_HALF)
          onFix("hit");
      }}
    />
  );
}

/** What Gary does when the tower says nothing. */
function Vote({
  code,
  now,
  onVote,
}: {
  code: string;
  now: NonNullable<Board["situation"]>;
  onVote: (pick: string) => void;
}) {
  const votes = useQuery(api.crew.votes, { code, round: now.round }) ?? [];
  const [mine, setMine] = useState("");
  const { title, choices } = SITUATIONS[now.key];
  return (
    <section
      aria-label="Vote"
      className="pop-in w-full rounded-3xl bg-paper p-3 text-center"
    >
      <h2 className="text-lg leading-tight font-bold">{title}</h2>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {choices.map(({ say, pick }) => (
          <button
            key={pick}
            type="button"
            aria-pressed={mine === pick}
            onClick={() => {
              setMine(pick);
              onVote(pick);
            }}
            className={`press min-h-12 rounded-2xl px-2 py-1.5 leading-tight font-bold ${mine === pick ? "bg-ink text-paper" : "bg-pop"}`}
          >
            {say}
            <span className="ml-1.5 tabular-nums">
              {votes.filter((vote) => vote === pick).length || ""}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/** Without 3D there is still a flight to help with, or to ruin. */
class Safe extends Component<{ names: string[]; children: ReactNode }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch(error: unknown) {
    report("scene", error);
    drawn();
  }
  render() {
    const { names, children } = this.props;
    if (!this.state.broken) return children;
    return (
      <p className="absolute inset-x-4 top-1/4 text-center text-2xl font-bold">
        {names.join(", ")}
      </p>
    );
  }
}
const Cabin = lazy(() => import("./Cabin.tsx"));

/** Who is here now. Only somebody with a name can ask. */
type Here = { names: string[]; tower: boolean };
function Presence({
  code,
  name,
  onHere,
}: {
  code: string;
  name: string;
  onHere: (here: Here) => void;
}) {
  const present = usePresence(api.presence, code, name);
  const news =
    present &&
    JSON.stringify({
      names: present
        .filter(({ online }) => online)
        .map(({ userId }) => userId)
        .sort(),
      tower: present.find(({ userId }) => userId === TOWER)?.online !== false,
    });
  useEffect(() => {
    if (news) onHere(JSON.parse(news) as Here);
  }, [news, onHere]);
  return null;
}

/** A friend's page: who to be, a place to wait, and then a job to do. */
export default function Crew({ code }: { code: string }) {
  const [key] = useState(() => crewKey(code));
  const [self, setSelf] = useState(savedSelf);
  const [dressing, setDressing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [here, setHere] = useState<Here | null>(null);
  const cast = useRef<Cast | null>(null);
  const onCast = useCallback((now: Cast | null) => {
    cast.current = now;
  }, []);
  const join = useMutation(api.crew.join);
  const me = useQuery(api.crew.me, { code, key });
  const view = useQuery(api.rooms.view, { code });
  const members = useQuery(api.crew.list, { code });
  const name = me?.open ? me.name : "";
  const [sound] = useState(() => new Sound(() => {}));
  const party = useParty(name ? { code, key } : null, name, cast, sound);
  useTaps(sound);
  useEffect(() => {
    void sound.preload([]);
  }, [sound]);

  const board = view?.now ?? null;
  const flying = board?.phase === "flying" && here?.tower !== false;
  const over = !!me && !me.open;
  /** The flight whose ending was closed, and the one that has stopped sliding. */
  const [closed, setClosed] = useState(0);
  const [still, setStill] = useState(0);
  const ended = hasEnded(board) && board.flight !== closed ? board : null;
  const outcome = board?.ending?.outcome;
  const flight = board?.flight;
  const clip = board?.clip ?? "";
  useEffect(() => {
    if (flying) sound.music.play("flight", 0.8);
    else if (outcome && flight) {
      sound.land(outcome);
      // Gary's last words are on every screen, so everybody hears them.
      const line = { id: flight, text: words(clip), clip, pilot: false };
      if (clip.startsWith(outcome)) void sound.say(line, 50);
    } else sound.music.play("lobby");
  }, [flying, outcome, flight, clip, sound]);
  const mouth = useCallback(() => sound.mouth(), [sound]);
  useEffect(() => () => sound.music.play(null), [sound]);
  const talking = !!party.call;
  useEffect(() => sound.music.soften(talking), [talking, sound]);
  const choosing = dressing || !name;
  const inCabin = !over && (choosing || !flying);
  /** Nobody dresses in the middle of the last scene. */
  const scene = choosing ? null : ended;
  const loaded = me !== undefined && view !== undefined;
  useEffect(() => {
    // Nothing in 3D is on its way, so the shade can go up.
    if (loaded && !inCabin) drawn();
  }, [loaded, inCabin]);

  const crew = useMemo(
    () =>
      (members ?? []).filter(
        (one) => one.name === name || !here || here.names.includes(one.name),
      ),
    [members, name, here],
  );
  const people = useMemo(
    () => (choosing ? crew.filter((one) => one.name !== name) : crew),
    [crew, choosing, name],
  );

  useArrivals(
    sound,
    people.map((one) => one.name),
  );

  if (!loaded) return null;
  if (over)
    return (
      <main className="grid h-full place-content-center justify-items-center gap-4 p-5 text-center">
        <p className="text-3xl font-bold">This flight is over.</p>
        <a href="/" className="button press flex items-center bg-pop">
          Fly your own plane
        </a>
      </main>
    );
  const getOnBoard = () => {
    setBusy(true);
    setProblem("");
    join({ code, key, ...self })
      .then(
        (answer) => {
          if (!answer.ok)
            return setProblem(
              answer.reason === "full"
                ? "Every seat is taken."
                : "This flight is over.",
            );
          saveSelf(self);
          setDressing(false);
        },
        () => setProblem("The plane did not answer. Try again."),
      )
      .finally(() => setBusy(false));
  };
  return (
    <div className="relative h-full overflow-clip bg-[#7fd3ff] select-none">
      {name && <Presence code={code} name={name} onHere={setHere} />}
      {inCabin && (
        <Safe names={people.map((one) => one.name)}>
          <Suspense>
            <Cabin
              people={people}
              draft={choosing ? self.look : null}
              ended={scene}
              mouth={mouth}
              onStill={() => setStill(board?.flight ?? 0)}
              onCast={onCast}
              level={party.level}
            />
          </Suspense>
        </Safe>
      )}
      {choosing ? (
        <main className="absolute inset-x-0 bottom-0 flex justify-center p-3 flat:inset-y-0 flat:right-0 flat:left-auto flat:w-1/2 flat:items-center big:inset-y-0 big:right-[4vw] big:left-auto big:w-[26rem] big:items-center">
          <Wardrobe
            self={self}
            busy={busy}
            problem={problem}
            known={!!name}
            onChange={setSelf}
            onDone={getOnBoard}
          />
        </main>
      ) : flying ? (
        <Flight
          code={code}
          secret={key}
          name={name}
          board={board}
          crew={crew}
          party={party}
          sound={sound}
        />
      ) : scene ? (
        <Ending
          key={scene.flight}
          code={code}
          board={scene}
          still={still === scene.flight}
          name={name}
          crew={crew}
          tower={here?.tower !== false}
          party={party}
          sound={sound}
          cast={cast}
          onClose={() => {
            sound.hush();
            sound.music.play("lobby");
            setClosed(scene.flight);
          }}
        />
      ) : (
        <Lobby
          code={code}
          secret={key}
          name={name}
          crew={crew}
          tower={here?.tower !== false}
          party={party}
          sound={sound}
          cast={cast}
          onDress={() => {
            if (me?.open) setSelf({ name: me.name, look: me.look });
            setDressing(true);
          }}
        />
      )}
    </div>
  );
}

type Seat = {
  code: string;
  secret: string;
  name: string;
  crew: Member[];
  party: Party;
  sound: Sound;
};

/** The last scene of the flight, the same one that the player sees. */
function Ending({
  code,
  board,
  still,
  name,
  crew,
  tower,
  party,
  sound,
  cast,
  onClose,
}: {
  code: string;
  board: Ended;
  /** The plane has stopped, so the result can come. */
  still: boolean;
  name: string;
  crew: Member[];
  tower: boolean;
  party: Party;
  sound: Sound;
  cast: RefObject<Cast | null>;
  onClose: () => void;
}) {
  const { flight, mode, twist, points, ending } = board;
  const { outcome, grade, show } = ending;
  // Friends get the stamp and the stickers too. A second time changes nothing.
  const [mine] = useState(() => {
    const how = show.ending ?? "";
    if (!isEnding(how)) return null;
    const { trust, combo, slaps, fixed } = show;
    return addRide({
      ...{ flight, ending: how, grade, points, mode, skies: board.skies },
      ...{ trust, combo, slaps, fixed },
      crew: crew.flatMap((one) => (one.name === name ? [] : one.name)),
      stickers: (show.stickers ?? []).filter(isSticker),
    }).entry;
  });
  const [open, setOpen] = useState(false);
  if (!still) return null;
  return (
    <main className="absolute inset-0">
      <Names cast={cast} party={party} people={crew.map(({ name }) => name)} />
      <ResultCard
        result={{ ...show, outcome, grade }}
        flight={{ ...show, mode, twist, points }}
        crew={{ code, flight, party, people: crew }}
        sound={sound}
        waiting={tower ? "Waiting for the tower" : "The tower went quiet"}
        fresh={mine?.fresh}
        stickers={mine?.stickers}
        onPassport={() => setOpen(true)}
        onHome={onClose}
      />
      {open && (
        <Passport sound={sound} stamped onClose={() => setOpen(false)} />
      )}
    </main>
  );
}

/** The cockpit before and after a flight, with everybody in it. */
function Lobby({
  code,
  secret: key,
  name,
  crew,
  tower,
  party,
  sound,
  cast,
  onDress,
}: Seat & {
  tower: boolean;
  cast: RefObject<Cast | null>;
  onDress: () => void;
}) {
  const takeJob = useMutation(api.crew.takeJob);
  const mine = crew.find((member) => member.name === name)?.job;
  const [records, setRecords] = useState(readRecords);
  const [open, setOpen] = useState(false);
  return (
    <main className="absolute inset-0">
      {open && (
        <Passport
          sound={sound}
          onClose={() => {
            setOpen(false);
            setRecords(readRecords());
          }}
        />
      )}
      <Names
        cast={cast}
        party={party}
        people={crew.map((member) => member.name)}
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col gap-2 p-3 *:pointer-events-auto big:p-5">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={onDress}
            aria-label="Change your name and look"
            className="press flex items-center gap-2 rounded-2xl bg-ink py-1.5 pr-3 pl-3.5 text-left leading-tight font-bold text-paper big:text-xl"
          >
            {name}
            <PencilSimpleIcon weight="fill" className="size-5 text-pop" />
          </button>
          <p
            role="status"
            className="flex min-h-9 items-center gap-2 rounded-2xl bg-paper px-3 leading-tight font-bold big:text-xl"
          >
            {tower ? "Waiting for the tower" : "The tower went quiet"}
            <span className="tabular-nums">
              {crew.length}/{SEATS}
            </span>
          </p>
          <SoundButtons sound={sound} />
        </div>
        {records.stamps > 0 && (
          <div className="mt-3 flex">
            <PassportButton
              records={records}
              onOpen={() => {
                sound.start();
                setOpen(true);
              }}
            />
          </div>
        )}
        <div className="mt-auto grid grid-cols-1 items-end gap-2 flat:grid-cols-2 big:grid-cols-[minmax(0,24rem)_minmax(0,24rem)] big:justify-between">
          <div className="relative grid min-w-0 grid-cols-1 gap-2">
            <Booth className="bottom-[calc(100%-0.75rem)] left-0 h-28 w-31 big:h-46 big:w-51" />
            <Log
              party={party}
              className="max-h-19 transition-[max-height] big:max-h-26 big:hover:max-h-80 big:focus:max-h-80"
            />
            <TalkBar party={party} />
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-2">
            <Emotes party={party} />
            <Jobs
              mine={mine}
              crew={crew}
              care={null}
              onPick={(job) => void takeJob({ code, key, job })}
            />
          </div>
        </div>
      </div>
    </main>
  );
}

/** In the air: a job to do, and a chance to do something else. */
function Flight({
  code,
  secret: key,
  name,
  board,
  crew,
  party,
  sound,
}: Seat & { board: Board }) {
  const act = useMutation(api.crew.act);
  const vote = useMutation(api.crew.vote);
  const takeJob = useMutation(api.crew.takeJob);
  const mischief = useRef<HTMLDialogElement>(null);
  const [readyAt, setReadyAt] = useState(0);
  const [clock, setClock] = useState(() => performance.now());
  useEffect(() => {
    const timer = setInterval(() => setClock(performance.now()), 250);
    return () => clearInterval(timer);
  }, []);
  const seconds = useCountdown(board.seconds, board);
  const pranks = useQuery(api.crew.pranks, { code, flight: board.flight });
  const mine = crew.find((member) => member.name === name)?.job;
  const wait = Math.ceil((readyAt - clock) / 1000);
  const { closed } = board;
  useEffect(() => {
    if (closed) mischief.current?.close();
  }, [closed]);
  const last = pranks?.[0];
  const heard = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!pranks) return;
    // What happened before we came is quiet.
    if (last && heard.current !== undefined && heard.current !== last.id)
      sound.prank(last.thing);
    heard.current = last?.id ?? "";
  }, [pranks, last, sound]);
  const Last = last && THING_SIGNS[last.thing];

  return (
    <main className="mx-auto flex h-full max-w-md flex-col gap-2.5 overflow-y-auto p-3 flat:max-w-3xl flat:flex-row flat:gap-4">
      <div className="flex shrink-0 flex-col gap-2.5 flat:min-w-0 flat:flex-1">
        <div className="flex shrink-0 items-start justify-between gap-2">
          <p className="rounded-2xl bg-ink px-3 py-1 leading-tight font-bold text-paper">
            {name}
            <span className="block text-sm font-medium text-paper/85">
              {mine && JOBS[mine].name}
            </span>
          </p>
          <div className="flex items-center gap-2">
            <SoundButtons sound={sound} />
            <VoiceButton party={party} small />
            <Timer seconds={seconds} />
          </div>
        </div>
        <Live code={code} board={board}>
          <Bubble
            key={board.clip}
            from={isPilotLine(board.clip) ? "Captain" : "Gary"}
          >
            {words(board.clip)}
          </Bubble>
        </Live>

        {last && Last && (
          <p
            key={last.id}
            role="status"
            className="pop-in mx-auto flex shrink-0 items-center gap-2 rounded-full bg-ink py-1 pr-4 pl-3 leading-tight font-bold text-paper"
          >
            <Last.icon weight="fill" color={Last.color} className="size-6" />
            {prankText(last.thing, last.place)}
          </p>
        )}
      </div>
      <div className="mt-auto grid shrink-0 gap-2.5 flat:min-w-0 flat:flex-1">
        {board.situation && (
          <Vote
            key={board.situation.round}
            code={code}
            now={board.situation}
            onVote={(pick) =>
              void vote({ code, key, round: board.situation!.round, pick })
            }
          />
        )}
        {mine === "engine" && board.repair ? (
          <div className="flex justify-center">
            <Fix
              key={board.repair.kind}
              now={board.repair}
              onFix={(part) =>
                void act({
                  code,
                  key,
                  doing: { do: "fix", part: part as Color },
                })
              }
            />
          </div>
        ) : (
          mine && (
            <section
              aria-label={JOBS[mine].name}
              className={`rounded-3xl bg-paper p-3 ${board.situation ? "[@media(height<44rem)]:hidden" : ""}`}
            >
              <h2 className="mb-2 text-center text-lg leading-none font-bold">
                {JOBS[mine].about}
              </h2>
              <Work
                job={mine}
                onDone={(good) =>
                  void act({ code, key, doing: { do: "work", good } })
                }
              />
            </section>
          )
        )}
        <Jobs
          mine={mine}
          crew={crew}
          care={board.care}
          onPick={(job) => void takeJob({ code, key, job })}
        />
        <button
          type="button"
          disabled={closed || wait > 0}
          onClick={() => mischief.current?.showModal()}
          className="button press flex w-full items-center justify-center gap-2 bg-hot disabled:bg-hot/50"
        >
          <MaskHappyIcon weight="fill" className="size-7" />
          {closed ? "Too late for mischief" : wait > 0 ? wait : "Mischief"}
        </button>
      </div>
      <Mischief
        ref={mischief}
        onThrow={(thing, place) => {
          setReadyAt(performance.now() + 9000);
          void act({ code, key, doing: { do: "prank", thing, place } }).then(
            ({ ok, wait }) =>
              setReadyAt(performance.now() + (ok || wait ? wait : 0)),
            () => setReadyAt(0),
          );
        }}
      />
    </main>
  );
}
