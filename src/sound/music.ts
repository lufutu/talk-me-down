import type { Outcome } from "../game/landing.ts";

/** Tunes that go round and round, and how many seconds one round takes. */
export const TUNES = { lobby: 17.2014, flight: 22.8646 } as const;
export type Tune = keyof typeof TUNES;
/** Short tunes for the end of a flight. */
export const ENDINGS = ["win", "soso", "lose"] as const;
export type Ending = (typeof ENDINGS)[number];

/** The files have a little more at both ends, so that the loop has no gap. */
const EXTRA = 0.1;
const LOUD = { lobby: 0.5, flight: 0.45, ending: 0.8 };
/** How much is left of the music while Gary talks. */
const DUCKED = 0.6;
const OFF = "music-off";

/** Not a landing, but nobody minds. */
const HAPPY = new Set<Outcome>(["grass", "flock", "balloon", "blimp"]);
HAPPY.add("whale").add("space").add("kraken");
export const endingFor = (outcome: Outcome): Ending =>
  outcome === "runway" ? "win" : HAPPY.has(outcome) ? "soso" : "lose";

/** The band. It plays one tune at a time, and one short tune at the end. */
export class Music {
  private ctx?: AudioContext;
  private all?: GainNode;
  private wanted: Tune | null = null;
  private loud = 1;
  private soft = false;
  private playing?: {
    tune: Tune;
    source: AudioBufferSourceNode;
    gain: GainNode;
  };
  private last?: { source: AudioBufferSourceNode; gain: GainNode };
  private load: (clip: string) => Promise<AudioBuffer | null>;

  constructor(load: (clip: string) => Promise<AudioBuffer | null>) {
    this.load = load;
  }

  get off() {
    return localStorage.getItem(OFF) === "yes";
  }
  turn(off: boolean) {
    localStorage.setItem(OFF, off ? "yes" : "no");
    this.level();
  }
  /** Softer while people talk into a microphone. */
  soften(yes: boolean) {
    this.soft = yes;
    this.level();
  }
  private get volume() {
    return this.off ? 0 : this.soft ? 0.6 : 1;
  }
  private level() {
    if (this.ctx)
      this.all?.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
  }

  /** The first click opens the sound, and the band starts what it was asked. */
  open(ctx: AudioContext, out: AudioNode) {
    this.ctx = ctx;
    this.all = new GainNode(ctx, { gain: this.volume });
    this.all.connect(out);
    void this.change();
  }

  /** Goes on with this tune until it is asked for another one, or for none. */
  play(tune: Tune | null, loud = 1) {
    this.wanted = tune;
    this.loud = loud;
    this.fade(this.last, 0.15);
    this.last = undefined;
    void this.change();
  }

  /** The tune for the end, after `wait` seconds. Then the lobby comes back. */
  async end(ending: Ending, wait: number) {
    this.play(null);
    const asked = performance.now();
    const buffer = await this.load(`music/${ending}`);
    const { ctx, all } = this;
    if (!ctx || !all || !buffer || this.wanted) return;
    const gain = new GainNode(ctx, { gain: LOUD.ending });
    const source = new AudioBufferSourceNode(ctx, { buffer });
    source.connect(gain).connect(all);
    const late = (performance.now() - asked) / 1000;
    source.start(ctx.currentTime + Math.max(0, wait - late));
    const last = (this.last = { source, gain });
    source.onended = () => {
      if (this.last === last) this.play("lobby", 0.6);
    };
  }

  /** Call every frame of a flight. The band gets nervous near the end. */
  follow(timeLeft: number, talking: boolean) {
    const { ctx, playing } = this;
    if (!ctx || playing?.tune !== "flight") return;
    const now = ctx.currentTime;
    const rate = timeLeft < 20 ? 1.18 : timeLeft < 45 ? 1.08 : 1;
    playing.source.playbackRate.setTargetAtTime(rate, now, 0.4);
    playing.gain.gain.setTargetAtTime(
      LOUD.flight * this.loud * (talking ? DUCKED : 1),
      now,
      talking ? 0.05 : 0.35,
    );
  }

  private async change() {
    const { ctx, all, wanted } = this;
    if (!ctx || !all) return;
    if (this.playing?.tune !== wanted) {
      this.fade(this.playing, 0.25);
      this.playing = undefined;
    }
    if (!wanted) return;
    const buffer = await this.load(`music/${wanted}`);
    if (!buffer || this.wanted !== wanted) return;
    if (!this.playing) {
      const source = new AudioBufferSourceNode(ctx, {
        buffer,
        loop: true,
        loopStart: EXTRA,
        loopEnd: EXTRA + TUNES[wanted],
      });
      const gain = new GainNode(ctx, { gain: 0 });
      source.connect(gain).connect(all);
      source.start(0, EXTRA);
      this.playing = { tune: wanted, source, gain };
    }
    this.playing.gain.gain.setTargetAtTime(
      LOUD[wanted] * this.loud,
      ctx.currentTime,
      0.2,
    );
  }

  private fade(
    old: { source: AudioBufferSourceNode; gain: GainNode } | undefined,
    seconds: number,
  ) {
    if (!old || !this.ctx) return;
    old.gain.gain.setTargetAtTime(0, this.ctx.currentTime, seconds);
    old.source.stop(this.ctx.currentTime + seconds * 6);
  }
}
