import { useMutation, useQuery } from "convex/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { api } from "../../convex/_generated/api";
import { EMOTES, type Emote } from "../game/looks.ts";
import { report } from "../report.ts";
import type { Cast } from "../scene/friends.ts";
import type { Sound } from "../sound/sound.ts";
import { Call } from "./call.ts";

/** What the player is called. Friends sit in the plane, the player does not. */
export const TOWER = "tower";
/** Milliseconds that a bubble stays over a head. */
const BUBBLE = 6500;
const NOTHING = { code: "", key: "" };

/** Everything that people do while they wait: talk, type and dance. */
export function useParty(
  who: { code: string; key: string } | null,
  name: string,
  cast: RefObject<Cast | null>,
  sound: Sound,
) {
  const { code, key } = who ?? NOTHING;
  const lines = useQuery(api.lobby.recent, who ? { code, key } : "skip");
  const calls = useQuery(api.lobby.calls, who ? { code, key } : "skip");
  const sendText = useMutation(api.lobby.say);
  const sendEmote = useMutation(api.lobby.emote);
  const sendSignal = useMutation(api.lobby.signal);
  const tellCall = useMutation(api.lobby.call);
  const tellHangUp = useMutation(api.lobby.hangUp);

  /** Lines that nobody has to hear any more. */
  const [old, setOld] = useState<Set<string> | null>(null);
  // What was said before we came is old news.
  if (lines && !old) setOld(new Set(lines.map(({ id }) => id)));
  const heard = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!lines) return;
    heard.current ??= new Set(lines.map(({ id }) => id));
    for (const { id, from, text, emote } of lines) {
      if (heard.current.has(id)) continue;
      heard.current.add(id);
      if (emote) {
        cast.current?.act(emote, from === TOWER ? undefined : from);
        sound.emote(emote);
      }
      if (!text) continue;
      cast.current?.talk(from, Math.min(3, 0.5 + text.length * 0.05));
      setTimeout(() => setOld((all) => new Set(all).add(id)), BUBBLE);
    }
  }, [lines, cast, sound]);
  /** The last thing that each person said, for a few seconds. */
  const bubbles = new Map<string, { id: string; text: string }>();
  for (const { id, from, text } of lines ?? [])
    if (text && old && !old.has(id)) bubbles.set(from, { id, text });

  const [call, setCall] = useState<Call | null>(null);
  const [muted, setMuted] = useState(false);
  const [problem, setProblem] = useState("");
  const inbox = useQuery(
    api.lobby.inbox,
    call && who ? { code, key, session: call.session } : "skip",
  );
  useEffect(() => {
    if (call && calls) call.meet(calls.map(({ session }) => session));
  }, [call, calls]);
  const read = useRef(new Set<string>());
  useEffect(() => {
    for (const signal of inbox ?? []) {
      if (read.current.has(signal.id)) continue;
      read.current.add(signal.id);
      void call
        ?.receive(signal)
        .catch((error: unknown) => report("call", error));
    }
  }, [call, inbox]);
  useEffect(() => {
    if (!call) return;
    const { session } = call;
    const bye = () => void tellHangUp({ code, key, session });
    window.addEventListener("pagehide", bye);
    return () => {
      window.removeEventListener("pagehide", bye);
      bye();
      call.end();
    };
  }, [call, tellHangUp, code, key]);

  const join = async () => {
    setProblem("");
    try {
      const next = await Call.start(
        (to, kind, sdp) => void sendSignal({ code, key, to, kind, sdp }),
      );
      setMuted(false);
      setCall(next);
      await tellCall({ code, key, session: next.session, muted: false });
    } catch (error) {
      // No microphone, or "no" to it, is an answer and not an error.
      if (!(error instanceof DOMException)) report("call", error);
      setProblem(
        error instanceof DOMException && error.name === "NotFoundError"
          ? "There is no microphone."
          : "The microphone is blocked. Allow it in your browser.",
      );
      setTimeout(() => setProblem(""), 5000);
    }
  };

  const listening = useRef({ call, calls, name });
  useEffect(() => {
    listening.current = { call, calls, name };
  });
  const level = useCallback((of: string) => {
    const { call, calls, name } = listening.current;
    if (!call) return 0;
    if (of === name) return call.level(call.session);
    const session = calls?.find((one) => one.name === of)?.session;
    return session ? call.level(session) : 0;
  }, []);

  return {
    name,
    lines: lines ?? [],
    bubbles,
    /** Who has the microphone on, and whether it is muted. */
    voices: new Map(calls?.map(({ name, muted }) => [name, muted])),
    call,
    muted,
    problem,
    level,
    say: (text: string) => sendText({ code, key, text }).catch(() => false),
    move: (emote: Emote) => {
      void sendEmote({ code, key, emote }).catch(() => false);
    },
    join: () => void join(),
    leave: () => setCall(null),
    mute: () => {
      if (!call) return;
      call.mute(!muted);
      setMuted(!muted);
      void tellCall({ code, key, session: call.session, muted: !muted });
    },
  };
}
export type Party = ReturnType<typeof useParty>;

/** "Waffle dances", for people who look at the list and not at the plane. */
const DEEDS: Record<Emote, string> = {
  wave: "waves",
  dance: "dances",
  jump: "jumps",
  spin: "spins",
  laugh: "laughs",
  faint: "faints",
};
export const deed = (emote: Emote, from: string) =>
  from === TOWER
    ? `wants everybody to ${EMOTES[emote].name.toLowerCase()}`
    : DEEDS[emote];
export const called = (name: string) => (name === TOWER ? "Tower" : name);
