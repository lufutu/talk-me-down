import { report } from "../report.ts";
/** Finds a way between two homes. It never hears what they say. */
const HELP: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }],
};
/** Milliseconds to look for ways to reach this browser. */
const SEARCH = 2500;
/** How often a broken line is called again. */
const AGAIN = 2;

type Kind = "offer" | "answer";
export type Signal = { from: string; kind: Kind; sdp: string };
type Peer = {
  line: RTCPeerConnection;
  audio: HTMLAudioElement;
  meter: () => number;
  tries: number;
};

/** Everything that is needed to know how to reach this browser. */
function searched(line: RTCPeerConnection) {
  return new Promise<void>((resolve) => {
    if (line.iceGatheringState === "complete") return resolve();
    const timer = setTimeout(resolve, SEARCH);
    line.addEventListener("icegatheringstatechange", () => {
      if (line.iceGatheringState !== "complete") return;
      clearTimeout(timer);
      resolve();
    });
  });
}

/** A group call. The voices go from browser to browser, not over a server. */
export class Call {
  readonly session = crypto.randomUUID();
  readonly #stream: MediaStream;
  readonly #send: (to: string, kind: Kind, sdp: string) => void;
  readonly #sound = new AudioContext();
  readonly #peers = new Map<string, Peer>();
  readonly #mine: () => number;
  #deaf = false;
  #over = false;

  private constructor(
    stream: MediaStream,
    send: (to: string, kind: Kind, sdp: string) => void,
  ) {
    this.#stream = stream;
    this.#send = send;
    this.#mine = this.#meter(stream);
  }

  /** Asks for the microphone. Fails when the answer is no. */
  static async start(send: (to: string, kind: Kind, sdp: string) => void) {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    return new Call(stream, send);
  }

  /** Measures how loud somebody is, 0 to 1. */
  #meter(stream: MediaStream) {
    const analyser = this.#sound.createAnalyser();
    analyser.fftSize = 512;
    this.#sound.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    return () => {
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) sum += sample * sample;
      const loud = Math.sqrt(sum / samples.length);
      return loud < 0.008 ? 0 : Math.min(1, loud * 7);
    };
  }

  #open(other: string, tries: number) {
    this.#close(other);
    const line = new RTCPeerConnection(HELP);
    for (const track of this.#stream.getTracks())
      line.addTrack(track, this.#stream);
    const audio = new Audio();
    audio.autoplay = true;
    audio.muted = this.#deaf;
    const peer: Peer = { line, audio, meter: () => 0, tries };
    this.#peers.set(other, peer);
    line.addEventListener("track", ({ streams: [stream] }) => {
      audio.srcObject = stream;
      // It plays by itself, because the microphone is on.
      audio.play().catch(() => {});
      peer.meter = this.#meter(stream);
    });
    line.addEventListener("connectionstatechange", () => {
      if (line.connectionState !== "failed") return;
      if (this.#peers.get(other)?.line !== line) return;
      if (this.#calls(other) && tries < AGAIN)
        void this.#ring(other, tries + 1);
      else report("call", "Two friends could not hear each other.");
    });
    return line;
  }
  #close(other: string) {
    const peer = this.#peers.get(other);
    if (!peer) return;
    peer.line.close();
    peer.audio.srcObject = null;
    this.#peers.delete(other);
  }
  /** One of the two has to call, and it is always the same one. */
  #calls(other: string) {
    return this.session < other;
  }
  async #ring(other: string, tries = 0) {
    const line = this.#open(other, tries);
    await line.setLocalDescription();
    await searched(line);
    if (this.#peers.get(other)?.line === line && line.localDescription)
      this.#send(other, "offer", line.localDescription.sdp);
  }

  /** Calls everybody who is new, and forgets everybody who left. */
  meet(others: string[]) {
    if (this.#over) return;
    for (const known of [...this.#peers.keys()])
      if (!others.includes(known)) this.#close(known);
    for (const other of others)
      if (other !== this.session && !this.#peers.has(other))
        if (this.#calls(other))
          void this.#ring(other).catch((error) => report("call", error));
  }

  async receive({ from, kind, sdp }: Signal) {
    if (this.#over) return;
    if (kind === "answer") {
      const line = this.#peers.get(from)?.line;
      if (line?.signalingState === "have-local-offer")
        await line.setRemoteDescription({ type: "answer", sdp });
      return;
    }
    const line = this.#open(from, 0);
    await line.setRemoteDescription({ type: "offer", sdp });
    await line.setLocalDescription();
    await searched(line);
    if (this.#peers.get(from)?.line === line && line.localDescription)
      this.#send(from, "answer", line.localDescription.sdp);
  }

  mute(muted: boolean) {
    for (const track of this.#stream.getTracks()) track.enabled = !muted;
  }
  /** Hears nobody, so that no friend gives Gary an order by loudspeaker. */
  deafen(deaf: boolean) {
    this.#deaf = deaf;
    for (const { audio } of this.#peers.values()) audio.muted = deaf;
  }
  level(session: string) {
    return session === this.session
      ? this.#mine()
      : (this.#peers.get(session)?.meter() ?? 0);
  }
  /** How many others can be heard. */
  get joined() {
    return [...this.#peers.values()].filter(
      ({ line }) => line.connectionState === "connected",
    ).length;
  }
  end() {
    this.#over = true;
    for (const other of [...this.#peers.keys()]) this.#close(other);
    for (const track of this.#stream.getTracks()) track.stop();
    void this.#sound.close();
  }
}
