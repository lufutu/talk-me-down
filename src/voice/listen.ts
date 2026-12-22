import { TurnTracker, type Heard } from "./commands.ts";
import { Ear } from "./ear.ts";

const SAMPLE_RATE = 16_000;
const MODEL = "assemblyai-stt-3-7-realtime-agent";
/** Tells the speech service what to expect. It helps most with accents. */
const ABOUT =
  "A player on a radio shouts short orders in English to Gary, who flies a plane: hit it, turn left, turn right, pull up, push down, slap him, cut the red wire, press the duck.";

export type Order = Heard & {
  /** performance.now() when the word that completed the order ended. */
  spokenAt: number;
  /** performance.now() when the transcript with that word arrived. */
  heardAt: number;
  /** True when the sentence was still going on. */
  early: boolean;
};

/** What a call is waiting for. */
export type CallStep = "microphone" | "line";
/** Milliseconds before a line that does not open is given up. */
const PATIENCE = 15_000;
/** The answer "no" of a player, which is not an error. */
export const BLOCKED =
  "The microphone is blocked. Allow it in your browser, or type instead.";

export type Session = { token: string; maxSeconds: number };

type Handlers = {
  onStep: (step: CallStep) => void;
  onReady: (maxSeconds: number) => void;
  onLevel: (peak: number) => void;
  /** Somebody started to talk. Comes long before the words. */
  onVoice?: () => void;
  onTranscript: (text: string, final: boolean) => void;
  onOrder: (order: Order) => void;
  /** Finds the words that came from the game's own speaker. */
  isEcho?: (words: { text: string; at: number }[]) => boolean[];
  /** Called once, whoever ended it. `problem` is empty on a normal end. */
  onEnd: (problem: string) => void;
};

type Word = { text: string; end: number };
type Message =
  | { type: "Begin"; configuration?: { model?: string } }
  | {
      type: "Turn";
      turn_order: number;
      end_of_turn: boolean;
      transcript: string;
      words: Word[];
    }
  | { type: "Error"; error?: string }
  | { type: "SpeechStarted" | "Termination" | "Heartbeat" };

/** Opens the microphone and streams it until `stop` is called. */
export function listen(
  startSession: () => Promise<Session>,
  handlers: Handlers,
) {
  let ended = false;
  let stream: MediaStream | undefined;
  let audio: AudioContext | undefined;
  let socket: WebSocket | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const end = (problem = "") => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    window.removeEventListener("pagehide", stop);
    stream?.getTracks().forEach((track) => track.stop());
    void audio?.close();
    // The session is billed until it is closed, so always say goodbye.
    if (socket?.readyState === WebSocket.OPEN)
      socket.send(JSON.stringify({ type: "Terminate" }));
    socket?.close();
    handlers.onEnd(problem);
  };
  const stop = () => end();
  window.addEventListener("pagehide", stop);

  const start = async () => {
    handlers.onStep("microphone");
    // Ask for the microphone first: a refused one must not use up a session.
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    if (ended) return stream.getTracks().forEach((track) => track.stop());
    handlers.onStep("line");
    timer = setTimeout(
      () => end("Gary did not pick up. Try again, or type instead."),
      PATIENCE,
    );
    audio = new AudioContext({ sampleRate: SAMPLE_RATE });
    await audio.audioWorklet.addModule("/pcm-worklet.js");
    if (ended) return;
    const session = await startSession();
    if (ended) return;

    const query = new URLSearchParams({
      token: session.token,
      speech_model: MODEL,
      sample_rate: String(SAMPLE_RATE),
      mode: "min_latency",
      language_codes: JSON.stringify(["en"]),
      prompt: ABOUT,
    });
    socket = new WebSocket(`wss://streaming.assemblyai.com/v3/ws?${query}`);
    socket.binaryType = "arraybuffer";

    // Word times count from the first sample sent, so note when it was spoken.
    let audioStart = 0;
    const tracker = new TurnTracker();
    const ear = new Ear();

    socket.onmessage = ({ data }) => {
      const now = performance.now();
      const message = JSON.parse(data as string) as Message;
      if (message.type === "Begin") {
        const model = message.configuration?.model;
        if (model && model !== MODEL)
          console.warn(`Asked for ${MODEL}, got ${model}`);
        clearTimeout(timer);
        handlers.onReady(session.maxSeconds);
        timer = setTimeout(stop, session.maxSeconds * 1000);
      } else if (message.type === "Turn") {
        const { words, end_of_turn: final } = message;
        const timed = words.map(({ text, end }) => ({
          text,
          at: audioStart + end,
        }));
        const echo = handlers.isEcho?.(timed) ?? [];
        // A dropped word leaves a full stop, so that word numbers stay the same
        // and the words around it do not join up.
        const texts = words.map(({ text }, i) => (echo[i] ? "." : text));
        const orders = tracker.read(
          message.turn_order,
          texts,
          final,
          words.map((word) => word.end),
        );
        for (const command of orders) {
          handlers.onOrder({
            ...command,
            spokenAt: audioStart + words[command.word].end,
            heardAt: now,
            early: !final,
          });
        }
        const said = echo.includes(true)
          ? texts.filter((_, i) => !echo[i]).join(" ")
          : message.transcript;
        if (said) handlers.onTranscript(said, final);
      } else if (message.type === "Error") {
        end(message.error ?? "The speech service reported an error.");
      }
    };
    socket.onclose = ({ code, reason }) =>
      end(
        code === 1000 || code === 3008
          ? ""
          : reason || `The speech service closed the line (${code}).`,
      );

    const source = audio.createMediaStreamSource(stream);
    const worklet = new AudioWorkletNode(audio, "pcm-worklet", {
      numberOfOutputs: 0,
    });
    worklet.port.onmessage = ({ data }) => {
      const { pcm, peak } = data as { pcm: ArrayBuffer; peak: number };
      handlers.onLevel(peak);
      if (ear.hear(peak)) handlers.onVoice?.();
      if (socket?.readyState !== WebSocket.OPEN) return;
      if (!audioStart) {
        const blockMs = (pcm.byteLength / 2 / SAMPLE_RATE) * 1000;
        audioStart = performance.now() - blockMs;
      }
      socket.send(pcm);
    };
    source.connect(worklet);
    await audio.resume();
  };

  start().catch((error: unknown) => {
    const refused =
      error instanceof DOMException && error.name === "NotAllowedError";
    end(
      refused
        ? BLOCKED
        : error instanceof Error
          ? error.message
          : String(error),
    );
  });

  return stop;
}
