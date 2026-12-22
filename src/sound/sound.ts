import type { SituationKey } from "../game/situations.ts";
import type { Plane } from "../game/plane.ts";
import type { ChaserKey, HazardKind } from "../game/hazards.ts";
import type { Outcome } from "../game/landing.ts";
import type { Moment } from "../game/game.ts";
import type { Thing } from "../game/crew.ts";
import type { Emote } from "../game/looks.ts";
import type { Weather } from "../game/modes.ts";
import { endingFor, ENDINGS, Music, TUNES, type Tune } from "./music.ts";
import {
  CHASER_SAMPLES,
  EMOTE_SAMPLES,
  END_SAMPLES,
  HAZARD_SAMPLES,
  LOOPS,
  PRANK_SAMPLES,
  SAMPLES,
  WEATHER_SAMPLES,
  type Loop,
  type Sample,
} from "./samples.ts";

type Line = { text: string; clip: string; pilot: boolean };
type Air = {
  snoring: boolean;
  rain: boolean;
  windy: boolean;
  /** Friends in the back see it all going wrong. */
  screaming: boolean;
};
const MUTED = "muted";
/** How loud each part is. Gary comes first, the rest stays under him. */
const LOUD = { gary: 1.15, engine: 0.11, wind: 0.09, rain: 0.13, effects: 0.5 };
/** Seconds of a loop. The file has a little more at both ends. */
const LOOP = { from: 0.1, to: 8.1 };

/**
 * Everything you hear. Gary (public/gary), the noises (public/sounds) and the
 * music (public/music) are recorded. The beeps of the radio and the panel are
 * made here.
 */
export class Sound {
  /** Where all sound goes, also used by tests. */
  out?: GainNode;

  private ctx?: AudioContext;
  private noise?: AudioBuffer;
  private radio?: AudioNode;
  private effects?: GainNode;
  private meter?: AnalyserNode;
  private samples = new Float32Array(256);
  private clips = new Map<string, Promise<AudioBuffer | null>>();
  private speaking?: { source: AudioBufferSourceNode; gain: GainNode };
  private speakingId = 0;
  private flight?: ReturnType<Sound["startEngine"]>;
  /** The noises that are loaded, and when each one played last. */
  private recorded = new Map<Sample | Loop, AudioBuffer>();
  private playedAt = new Map<Sample, number>();
  readonly music = new Music((clip) => this.load(clip));
  /** A noise that is a song itself plays until then. */
  private songUntil = 0;
  private beepAt = 0;
  private snoreAt = 0;
  private screamAt = 0;

  private onSpeak: (text: string, from: number, to: number) => void;

  /** `onSpeak` hears what Gary is going to say, and between which times. */
  constructor(onSpeak: (text: string, from: number, to: number) => void) {
    this.onSpeak = onSpeak;
  }

  get muted() {
    return localStorage.getItem(MUTED) === "yes";
  }
  mute(yes: boolean) {
    localStorage.setItem(MUTED, yes ? "yes" : "no");
    if (this.ctx && this.out)
      this.out.gain.setTargetAtTime(yes ? 0 : 1, this.ctx.currentTime, 0.02);
  }

  /** Browsers only allow sound after a click, so call this from one. */
  start() {
    if (this.ctx) return void this.ctx.resume();
    const ctx = (this.ctx = new AudioContext());
    const limit = new DynamicsCompressorNode(ctx, {
      threshold: -8,
      ratio: 12,
      attack: 0.002,
      release: 0.15,
    });
    this.out = new GainNode(ctx, { gain: this.muted ? 0 : 1 });
    limit.connect(this.out).connect(ctx.destination);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this.effects = new GainNode(ctx, { gain: LOUD.effects });
    this.effects.connect(limit);

    // Gary talks through a small radio: no bass, no treble, a little dirt.
    const low = new BiquadFilterNode(ctx, { type: "highpass", frequency: 320 });
    const body = new BiquadFilterNode(ctx, {
      type: "peaking",
      frequency: 1700,
      gain: 5,
      Q: 0.8,
    });
    const high = new BiquadFilterNode(ctx, {
      type: "lowpass",
      frequency: 4200,
    });
    const curve = new Float32Array(257).map(
      (_, i) => Math.tanh((i / 128 - 1) * 2.2) / Math.tanh(2.2),
    );
    const dirt = new WaveShaperNode(ctx, { curve, oversample: "2x" });
    const volume = new GainNode(ctx, { gain: LOUD.gary * 0.6 });
    this.meter = new AnalyserNode(ctx, {
      fftSize: 256,
      smoothingTimeConstant: 0,
    });
    low
      .connect(body)
      .connect(dirt)
      .connect(high)
      .connect(volume)
      .connect(limit);
    volume.connect(this.meter);
    this.radio = low;
    this.music.open(ctx, this.out);
  }

  /** Fetches the music, the noises and Gary's lines before they are needed. */
  async preload(clips: string[]) {
    const samples = Object.keys(SAMPLES) as Sample[];
    const noises = clips.length ? [...LOOPS, ...samples] : samples;
    const [lobby, ...tunes] = Object.keys(TUNES) as Tune[];
    const song = (name: string) => () => this.load(`music/${name}`);
    const left = [
      song(lobby),
      ...noises.map((name) => async () => {
        const buffer = await this.load(`sounds/${name}`);
        if (buffer) this.recorded.set(name, buffer);
      }),
      ...[...tunes, ...ENDINGS].map(song),
      ...clips.map((clip) => () => this.load(`gary/${clip}`)),
    ].values();
    const next = async () => {
      for (const fetchOne of left) await fetchOne();
    };
    await Promise.all([next(), next(), next(), next()]);
  }

  /** Plays a recording, a little higher or lower each time. */
  sample(name: Sample, wait = 0, rate = 1) {
    const { ctx, effects } = this;
    const buffer = this.recorded.get(name);
    if (!ctx || !effects || !buffer) return;
    const at = ctx.currentTime + wait;
    // Two friends who dance need only one song
    if (Math.abs(at - (this.playedAt.get(name) ?? -1)) < 0.25) return;
    this.playedAt.set(name, at);
    const source = new AudioBufferSourceNode(ctx, {
      buffer,
      playbackRate: rate * (0.96 + Math.random() * 0.08),
    });
    source.connect(new GainNode(ctx, { gain: SAMPLES[name] })).connect(effects);
    source.start(at);
  }

  emote(emote: Emote) {
    const name = EMOTE_SAMPLES[emote];
    if (name) this.sample(name);
  }
  prank(thing: Thing) {
    PRANK_SAMPLES[thing].forEach(([name, rate], i) =>
      this.sample(name, i * 0.06, rate),
    );
  }

  /** Says a line and stops the one before. Scared means faster and higher. */
  async say({ text, clip, pilot }: Line, panic: number, helium = false) {
    const id = ++this.speakingId;
    const buffer = await this.load(`gary/${clip}`);
    const { ctx, radio } = this;
    if (!buffer || !ctx || !radio || id !== this.speakingId) return;
    this.hush();
    const scared = 1 + (panic / 100) * 0.16;
    const rate = pilot ? 0.94 : helium ? scared * 1.42 : scared;
    const source = new AudioBufferSourceNode(ctx, {
      buffer,
      playbackRate: rate,
    });
    const gain = new GainNode(ctx);
    source.connect(gain).connect(radio);
    const speaking = (this.speaking = { source, gain });
    const seconds = buffer.duration / rate;
    this.hiss(0.05, 0.16);
    source.start(ctx.currentTime + 0.05);
    source.onended = () => {
      if (this.speaking !== speaking) return;
      this.speaking = undefined;
      this.hiss(0.09, 0.2);
    };
    const now = performance.now();
    if (!this.muted) this.onSpeak(text, now + 50, now + 50 + seconds * 1000);
  }

  hush() {
    const { ctx, speaking } = this;
    if (!ctx || !speaking) return;
    speaking.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    speaking.source.stop(ctx.currentTime + 0.08);
    this.speaking = undefined;
  }

  /** How far Gary's mouth is open, 0 to 1. Null when there is no voice. */
  mouth(): number | null {
    if (
      !this.meter ||
      !this.speaking ||
      this.muted ||
      this.ctx?.state !== "running"
    )
      return null;
    this.meter.getFloatTimeDomainData(this.samples);
    let sum = 0;
    for (const x of this.samples) sum += x * x;
    return Math.min(1, Math.sqrt(sum / this.samples.length) * 5);
  }

  /** Call every frame of a flight. */
  fly(plane: Plane, timeLeft: number, air: Air) {
    const { ctx } = this;
    if (!ctx) return;
    const now = ctx.currentTime;
    this.music.follow(timeLeft, !!this.speaking || now < this.songUntil);
    const flight = (this.flight ??= this.startEngine());
    if (flight) {
      const power = plane.speed / 140;
      // It works harder on the way up and winds up on the way down.
      const pitch = 0.75 + power * 0.25 - plane.pitch * 0.008;
      const { engine, wind, rain } = flight;
      const turn = (param: AudioParam, to: number, seconds = 0.3) =>
        param.setTargetAtTime(to, now, seconds);
      turn(engine.source.playbackRate, pitch);
      turn(engine.gain.gain, LOUD.engine * (0.7 + power * 0.4));
      turn(wind.source.playbackRate, 0.7 + power * 0.3 - plane.pitch * 0.015);
      turn(
        wind.gain.gain,
        LOUD.wind *
          (power * power * 0.5 +
            Math.abs(plane.pitch) * 0.03 +
            Math.abs(plane.roll) * 0.012 +
            (air.windy ? 0.9 + Math.sin(now * 0.9) * 0.6 : 0)),
      );
      turn(rain.gain.gain, air.rain ? LOUD.rain : 0, 0.8);
    }

    if (air.snoring && now > this.snoreAt) {
      this.snoreAt = now + 4.2;
      this.sample("snore");
    }
    if (air.screaming && now > this.screamAt) {
      this.screamAt = now + 20;
      this.sample("scream");
    }
    const steep = Math.abs(plane.roll) > 30 || plane.pitch < -11;
    const close = plane.altitude < 260 && plane.z > 1500;
    if ((steep || close) && now > this.beepAt) {
      this.beepAt = now + 0.85;
      this.tone(740, 0.11, 0.3, "square");
      this.tone(988, 0.13, 0.3, "square", 0.14);
    } else if (timeLeft < 10 && timeLeft > 0 && now > this.beepAt) {
      this.beepAt = now + 1;
      this.tone(1180, 0.06, 0.3, "square");
    }
  }

  stopEngine() {
    const { ctx, flight } = this;
    if (!ctx || !flight) return;
    this.flight = undefined;
    flight.all.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
    for (const name of LOOPS) flight[name].source.stop(ctx.currentTime + 3);
  }

  /** The phone at the other end: brr, brr. */
  ring() {
    for (const wait of [0, 0.45])
      for (const note of [440, 554]) this.tone(note, 0.32, 0.12, "sine", wait);
  }

  /** The noise of one moment in the flight. */
  play(moment: Moment, skies: readonly Weather[] = []) {
    switch (moment) {
      case "order":
        return this.tone(880, 0.05, 0.12, "sine");
      case "slap":
        this.sample("slap");
        // His cheeks keep going for a moment
        return this.slide(300, 170, 0.45, 0.22, 0.06, 26);
      case "bonk":
        this.sample("bonk");
        return this.slide(720, 300, 0.6, 0.2, 0.08, 15);
      case "faint":
        this.sample("faint");
        this.burst(0.18, 180, 1.6, 1.1);
        for (let i = 0; i < 6; i++)
          this.slide(2300, 3000, 0.07, 0.12, 1.4 + i * 0.23);
        return;
      case "lightning":
        return this.sample("thunder");
      case "break":
        this.sample("break");
        for (let i = 0; i < 3; i++)
          this.tone(620, 0.1, 0.22, "square", 0.4 + i * 0.2);
        return;
      case "snip":
        return this.sample("snip");
      case "zap":
        return this.sample("zap");
      case "beep":
        this.tone(988, 0.07, 0.32, "square");
        return this.tone(1319, 0.09, 0.32, "square", 0.08);
      case "honk":
        return this.sample("honk");
      case "hit":
        this.burst(0.04, 1500, 1.8);
        this.tone(523, 0.5, 0.45, "triangle");
        return this.tone(1370, 0.35, 0.25, "triangle");
      case "thumb":
        this.tone(105, 0.12, 1.2, "sine");
        return this.slide(500, 900, 0.16, 0.25, 0.1, 22);
      case "fixed":
        return this.sample("fanfare");
      case "not_fixed":
        this.sample("backfire");
        return this.sample("trombone", 0.6);
      case "good":
        return [784, 1047, 1319].forEach((f, i) =>
          this.tone(f, i === 2 ? 0.28 : 0.09, 0.34, "triangle", i * 0.07),
        );
      case "bad":
        this.slide(330, 150, 0.35, 0.4, 0, 9, "sawtooth");
        return this.slide(260, 95, 0.5, 0.4, 0.3, 9, "sawtooth");
      case "splat":
        return; // Every thing has its own noise, see prank()
      case "lucky":
        return this.sample("sparkle");
      case "star":
      case "clover":
      case "fuel":
        if (moment === "fuel") this.sample("glug", 0.15);
        this.tone(1175, 0.07, 0.34, "square");
        return this.tone(1568, 0.22, 0.34, "square", 0.07);
      case "gift":
        this.burst(0.12, 1800, 1.2);
        return this.slide(500, 1500, 0.2, 0.4, 0.05);
      case "close":
        return this.slide(260, 1500, 0.32, 0.45, 0, 0, "triangle");
      case "eject":
        this.sample("eject");
        // Somewhere up there
        return this.sample("falling", 1.2);
      case "turbo":
        return this.sample("turbo");
      case "disco":
        this.songUntil =
          (this.ctx?.currentTime ?? 0) +
          (this.recorded.get("disco")?.duration ?? 0);
        return this.sample("disco");
      case "hic":
        return this.sample("hiccup");
      case "boo":
        this.burst(0.3, 300, 1.6);
        return this.slide(520, 120, 0.5, 0.5, 0, 20, "sawtooth");
      case "slip":
        return this.sample("slip");
      case "blip":
        return this.tone(1760, 0.09, 0.1, "sine");
      case "terrain":
        for (let i = 0; i < 3; i++)
          this.slide(520, 1040, 0.3, 0.4, i * 0.45, 0, "square");
        return;
      case "bump":
        this.sample("bonk", 0, 0.8);
        return this.slide(300, 620, 0.3, 0.4, 0.08, 16);
      case "bite":
        this.sample("clunk", 0, 0.7);
        this.sample("break", 0.05, 0.8);
        return this.tone(90, 0.18, 0.9, "sine");
      case "escape":
        this.sample("falling", 0, 1.2);
        return [659, 784, 1047].forEach((f, i) =>
          this.tone(f, 0.1, 0.34, "triangle", 0.2 + i * 0.08),
        );
      case "hazard":
      case "chase":
        return; // Everybody out there has their own noise
      case "weather":
        return skies.forEach((sky, i) => {
          const name = WEATHER_SAMPLES[sky];
          if (name) this.sample(name, i * 0.7);
        });
    }
  }

  /** Something is in the way. */
  hazard(kind: HazardKind) {
    for (let i = 0; i < 2; i++) {
      this.tone(932, 0.11, 0.3, "square", i * 0.3);
      this.tone(698, 0.13, 0.3, "square", i * 0.3 + 0.13);
    }
    HAZARD_SAMPLES[kind].forEach(([name, rate], i) =>
      this.sample(name, 0.65 + i * 0.5, rate),
    );
  }
  /** Somebody is behind the plane. */
  chase(key: ChaserKey) {
    // Two low notes, faster and faster
    if (key === "shark" || key === "kraken")
      [0, 0.45, 0.85, 1.2, 1.5, 1.75, 1.95, 2.1].forEach((wait, i) =>
        this.tone(i % 2 ? 87 : 82, 0.2, 0.9, "sawtooth", wait),
      );
    CHASER_SAMPLES[key].forEach(([name, rate], i) =>
      this.sample(name, i * 0.5, rate),
    );
  }

  /** Every kind of trouble has its own noise. */
  trouble(key: SituationKey) {
    switch (key) {
      case "goose":
        this.sample("goose");
        return this.sample("goose", 0.8, 1.12);
      case "sneeze":
        // Not yet. The real one comes when he loses.
        return this.slide(240, 620, 1.2, 0.3, 0, 6);
      case "button":
        for (const wait of [0, 0.3, 0.6])
          this.tone(740, 0.16, 0.26, "square", wait);
        return;
      case "meal":
        return this.sample("chime");
      default:
        return this.sample(key);
    }
  }
  pop() {
    this.sample("pop");
    this.slide(520, 240, 0.35, 0.3, 0.13, 18);
  }
  click() {
    this.sample("clunk");
  }
  gear() {
    this.sample("gear");
    this.sample("clunk", 1.7, 0.8);
  }

  land(outcome: Outcome) {
    this.stopEngine();
    if (outcome === "runway") {
      this.sample("tires");
      this.sample("cheer", 1.1);
    } else if (outcome === "grass") {
      this.sample("grass");
      this.sample("grass", 0.8, 0.85);
      for (let i = 0; i < 4; i++) this.tone(70, 0.14, 1, "sine", i * 0.32);
    } else if (outcome === "mountain") {
      this.sample("crash", 0.4);
      // Stones roll down
      for (let i = 0; i < 7; i++)
        this.burst(0.05, 700 + (i % 3) * 400, 0.7, 1.3 + i * 0.17);
    } else if (outcome in END_SAMPLES) {
      END_SAMPLES[outcome]?.forEach(([name, rate], i) =>
        this.sample(name, 0.1 + i * 0.7, rate),
      );
    } else {
      this.sample("splash");
      for (let i = 0; i < 5; i++)
        this.slide(260 + i * 60, 620 + i * 90, 0.09, 0.45, 1.5 + i * 0.17);
    }
    void this.music.end(endingFor(outcome), 1.6);
  }

  private load(clip: string) {
    let loading = this.clips.get(clip);
    if (!loading) {
      loading = fetch(`/${clip}.mp3`)
        .then((response) => {
          if (!response.ok) throw new Error(String(response.status));
          return response.arrayBuffer();
        })
        .then((data) =>
          (this.ctx ?? new OfflineAudioContext(1, 1, 44100)).decodeAudioData(
            data,
          ),
        )
        .catch(() => {
          // The bubble still shows the words. Try again next time.
          this.clips.delete(clip);
          return null;
        });
      this.clips.set(clip, loading);
    }
    return loading;
  }

  /** Undefined until the recordings are here. */
  private startEngine() {
    const { ctx, out, recorded } = this;
    if (!ctx || !out) return;
    const [engine, wind, rain] = LOOPS.map((name) => recorded.get(name));
    if (!engine || !wind || !rain) return;
    const all = new GainNode(ctx, { gain: 0 });
    all.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
    all.connect(out);
    const loop = (buffer: AudioBuffer) => {
      const source = new AudioBufferSourceNode(ctx, {
        buffer,
        loop: true,
        loopStart: LOOP.from,
        loopEnd: LOOP.to,
      });
      const gain = new GainNode(ctx, { gain: 0 });
      source.connect(gain).connect(all);
      source.start(0, LOOP.from + Math.random() * 7);
      return { source, gain };
    };
    return { engine: loop(engine), wind: loop(wind), rain: loop(rain), all };
  }

  private hiss(seconds: number, loud: number) {
    this.burst(seconds, 2600, loud);
  }

  private burst(seconds: number, frequency: number, loud: number, wait = 0) {
    const { ctx, noise, effects } = this;
    if (!ctx || !noise || !effects) return;
    const at = ctx.currentTime + wait;
    const source = new AudioBufferSourceNode(ctx, {
      buffer: noise,
      loop: true,
    });
    const filter = new BiquadFilterNode(ctx, {
      type: "bandpass",
      frequency,
      Q: 0.7,
    });
    const gain = this.envelope(at, seconds, loud);
    source.connect(filter).connect(gain).connect(effects);
    source.start(at, Math.random());
    source.stop(at + seconds + 0.05);
  }

  private tone(
    frequency: number,
    seconds: number,
    loud: number,
    type: OscillatorType,
    wait = 0,
  ) {
    this.slide(frequency, frequency, seconds, loud, wait, 0, type);
  }

  private slide(
    from: number,
    to: number,
    seconds: number,
    loud: number,
    wait = 0,
    wobble = 0,
    type: OscillatorType = "sine",
  ) {
    const { ctx, effects } = this;
    if (!ctx || !effects) return;
    const at = ctx.currentTime + wait;
    const source = new OscillatorNode(ctx, { type, frequency: from });
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + seconds);
    if (wobble) {
      const shake = new OscillatorNode(ctx, { frequency: wobble });
      shake
        .connect(new GainNode(ctx, { gain: from * 0.12 }))
        .connect(source.frequency);
      shake.start(at);
      shake.stop(at + seconds + 0.05);
    }
    source.connect(this.envelope(at, seconds, loud)).connect(effects);
    source.start(at);
    source.stop(at + seconds + 0.05);
  }

  private envelope(at: number, seconds: number, loud: number) {
    const gain = new GainNode(this.ctx!, { gain: 0 });
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + Math.min(0.012, seconds / 4));
    gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    return gain;
  }
}
