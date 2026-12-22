import type { SituationKey } from "../game/situations.ts";
import type { Plane } from "../game/plane.ts";
import type { Outcome } from "../game/landing.ts";
import type { Moment } from "../game/game.ts";

type Line = { text: string; clip: string; pilot: boolean };
type Air = { snoring: boolean; rain: boolean; windy: boolean };
const MUTED = "muted";
/** How loud each part is. Gary comes first, the rest stays under him. */
const LOUD = { gary: 1.15, engine: 0.05, wind: 0.05, effects: 0.5 };

/**
 * Everything you hear. Gary is recorded (public/gary), the rest is made here
 * from noise and oscillators, so there are no more files to load.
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
  private beepAt = 0;
  private snoreAt = 0;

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
  }

  /** Fetches recordings ahead of time, so that Gary answers at once. */
  async preload(clips: string[]) {
    const left = clips.values();
    const next = async () => {
      for (const clip of left) await this.load(clip);
    };
    await Promise.all([next(), next(), next(), next()]);
  }

  /** Says a line and stops the one before. Scared means faster and higher. */
  async say({ text, clip, pilot }: Line, panic: number, helium = false) {
    const id = ++this.speakingId;
    const buffer = await this.load(clip);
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
    const flight = (this.flight ??= this.startEngine());
    const now = ctx.currentTime;
    const power = plane.speed / 140;
    const [low, high, beat] = flight.engine;
    // It works harder on the way up and winds up on the way down.
    const pitch = 0.75 + power * 0.25 - plane.pitch * 0.008;
    low.setTargetAtTime(58 * pitch, now, 0.25);
    high.setTargetAtTime(87.6 * pitch, now, 0.25);
    beat.setTargetAtTime(11 * pitch, now, 0.25);
    flight.engineGain.gain.setTargetAtTime(
      LOUD.engine * (0.7 + power * 0.4),
      now,
      0.3,
    );
    flight.wind.gain.setTargetAtTime(
      LOUD.wind *
        (power * power * 0.5 +
          Math.abs(plane.pitch) * 0.03 +
          Math.abs(plane.roll) * 0.012 +
          (air.windy ? 0.9 + Math.sin(now * 0.9) * 0.6 : 0)),
      now,
      0.3,
    );
    flight.tone.frequency.setTargetAtTime(
      420 + plane.speed * 3 - plane.pitch * 20,
      now,
      0.3,
    );

    flight.rain.gain.setTargetAtTime(air.rain ? 0.045 : 0, now, 0.8);

    if (air.snoring && now > this.snoreAt) {
      this.snoreAt = now + 4.2;
      this.snore();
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
    for (const node of flight.running) node.stop(ctx.currentTime + 3);
  }

  /** The phone at the other end: brr, brr. */
  ring() {
    for (const wait of [0, 0.45])
      for (const note of [440, 554]) this.tone(note, 0.32, 0.12, "sine", wait);
  }

  /** The noise of one moment in the flight. */
  play(moment: Moment) {
    switch (moment) {
      case "order":
        return this.tone(880, 0.05, 0.12, "sine");
      case "slap":
        this.burst(0.05, 2100, 3);
        this.burst(0.16, 800, 1.8, 0.005);
        this.slide(210, 90, 0.12, 0.9);
        // His cheeks keep going for a moment
        return this.slide(300, 170, 0.45, 0.22, 0.06, 26);
      case "bonk":
        this.burst(0.04, 900, 1.6);
        this.slide(420, 130, 0.22, 1.1);
        return this.slide(720, 300, 0.6, 0.3, 0.08, 15);
      case "faint":
        this.slide(1300, 260, 0.75, 0.22, 0.12);
        this.burst(0.18, 180, 1.6, 0.85);
        for (let i = 0; i < 6; i++)
          this.slide(2300, 3000, 0.07, 0.12, 1.2 + i * 0.23);
        return;
      case "lightning":
        this.burst(0.12, 3200, 1.5, 0.12);
        this.burst(2.2, 130, 3, 0.2);
        return this.burst(1.5, 330, 1.2, 0.3);
      case "break":
        this.burst(0.35, 1100, 1.6);
        this.slide(500, 90, 0.4, 0.5, 0, 30, "sawtooth");
        for (let i = 0; i < 3; i++)
          this.tone(620, 0.1, 0.22, "square", i * 0.2);
        return;
      case "snip":
        this.burst(0.02, 5200, 1.6);
        return this.burst(0.03, 3400, 1.6, 0.06);
      case "zap":
        this.slide(120, 1900, 0.28, 0.45, 0, 55, "sawtooth");
        return this.burst(0.3, 4200, 0.9);
      case "beep":
        this.tone(988, 0.07, 0.32, "square");
        return this.tone(1319, 0.09, 0.32, "square", 0.08);
      case "honk":
        this.tone(233, 0.4, 0.4, "sawtooth");
        return this.tone(294, 0.4, 0.4, "sawtooth");
      case "hit":
        this.burst(0.04, 1500, 1.8);
        this.tone(523, 0.5, 0.45, "triangle");
        return this.tone(1370, 0.35, 0.25, "triangle");
      case "thumb":
        this.tone(105, 0.12, 1.2, "sine");
        return this.slide(500, 900, 0.16, 0.25, 0.1, 22);
      case "fixed":
        return [659, 784, 988, 1319].forEach((f, i) =>
          this.tone(f, i === 3 ? 0.35 : 0.1, 0.38, "triangle", i * 0.08),
        );
      case "not_fixed":
        this.burst(0.7, 260, 1.8);
        this.burst(0.2, 2600, 0.9, 0.1);
        return this.sad(0.5);
      case "good":
        return [784, 1047, 1319].forEach((f, i) =>
          this.tone(f, i === 2 ? 0.28 : 0.09, 0.34, "triangle", i * 0.07),
        );
      case "bad":
        this.slide(330, 150, 0.35, 0.4, 0, 9, "sawtooth");
        return this.slide(260, 95, 0.5, 0.4, 0.3, 9, "sawtooth");
      case "lucky":
        return [1047, 1319, 1568, 2093, 2637].forEach((f, i) =>
          this.tone(f, 0.14, 0.24, "sine", i * 0.05),
        );
      case "star":
      case "clover":
      case "fuel":
        this.tone(1175, 0.07, 0.34, "square");
        return this.tone(1568, 0.22, 0.34, "square", 0.07);
      case "gift":
        this.burst(0.12, 1800, 1.2);
        return this.slide(500, 1500, 0.2, 0.4, 0.05);
      case "close":
        return this.slide(260, 1500, 0.32, 0.45, 0, 0, "triangle");
      case "eject":
        this.burst(0.5, 500, 2.2);
        this.slide(300, 2600, 1.1, 0.5, 0.05);
        // Somewhere up there
        return this.slide(1500, 700, 1.6, 0.12, 1.4, 12);
      case "turbo":
        this.burst(1.8, 900, 1.7);
        return this.slide(90, 760, 1.5, 0.7, 0, 0, "sawtooth");
      case "disco":
        for (let i = 0; i < 28; i++) {
          this.tone(i % 2 ? 98 : 62, 0.14, 0.75, "triangle", i * 0.24);
          if (i % 2) this.burst(0.05, 6000, 0.7, i * 0.24);
          this.tone(
            [523, 659, 784, 659][i % 4],
            0.12,
            0.17,
            "square",
            i * 0.24 + 0.12,
          );
        }
        return;
      case "hic":
        return this.slide(420, 980, 0.09, 0.6);
      case "boo":
        this.burst(0.3, 300, 1.6);
        return this.slide(520, 120, 0.5, 0.5, 0, 20, "sawtooth");
      case "slip":
        return this.slide(1400, 380, 0.3, 0.4);
      case "blip":
        return this.tone(1760, 0.09, 0.1, "sine");
      case "terrain":
        for (let i = 0; i < 3; i++)
          this.slide(520, 1040, 0.3, 0.4, i * 0.45, 0, "square");
        return;
      case "weather":
        return this.slide(360, 720, 0.7, 0.16, 0, 5);
    }
  }

  /** Every kind of trouble has its own noise. */
  trouble(key: SituationKey) {
    switch (key) {
      case "goose":
        for (const wait of [0, 0.28, 0.42]) {
          this.slide(430, 310, 0.17, 0.5, wait, 45, "sawtooth");
          this.slide(860, 640, 0.17, 0.2, wait, 45, "sawtooth");
        }
        return;
      case "phone":
        for (let i = 0; i < 12; i++)
          this.tone(
            i % 2 ? 1175 : 988,
            0.06,
            0.24,
            "square",
            i * 0.07 + (i > 5 ? 0.5 : 0),
          );
        return;
      case "baby":
        for (const wait of [0, 0.7, 1.4])
          this.slide(520, 760, 0.55, 0.34, wait, 8, "sawtooth");
        return;
      case "ufo":
        this.slide(480, 940, 0.9, 0.3, 0, 7);
        return this.slide(940, 420, 1.1, 0.3, 0.9, 7);
      case "cow":
        this.slide(150, 185, 0.4, 0.8, 0, 0, "sawtooth");
        return this.slide(185, 105, 1, 0.8, 0.38, 0, "sawtooth");
      case "lamp":
        this.burst(0.9, 1200, 0.6);
        return [880, 1109, 1319, 1760, 2217].forEach((f, i) =>
          this.tone(f, 0.3, 0.18, "sine", 0.15 + i * 0.09),
        );
      case "sneeze":
        return this.slide(240, 620, 1.2, 0.3, 0, 6);
      case "button":
        for (const wait of [0, 0.3, 0.6])
          this.tone(740, 0.16, 0.26, "square", wait);
        return;
      case "meal":
        this.tone(1319, 0.5, 0.36, "sine");
        return this.tone(1047, 0.7, 0.36, "sine", 0.35);
    }
  }
  pop() {
    this.slide(180, 1100, 0.13, 0.9);
    this.slide(520, 240, 0.35, 0.5, 0.13, 18);
  }
  click() {
    this.burst(0.03, 2600, 0.9);
    this.tone(210, 0.07, 0.7, "triangle", 0.03);
  }
  gear() {
    this.slide(140, 250, 0.7, 0.35);
    this.burst(0.09, 500, 0.9, 0.72);
  }

  land(outcome: Outcome) {
    this.stopEngine();
    if (outcome === "runway") {
      this.slide(1500, 900, 0.35, 0.35, 0, 40);
      this.burst(0.3, 2400, 0.7);
      this.slide(1400, 850, 0.3, 0.25, 0.45, 40);
      this.burst(1.6, 700, 0.6, 0.3);
      [523, 659, 784, 1047].forEach((f, i) =>
        this.tone(f, i === 3 ? 0.6 : 0.16, 0.5, "triangle", 2.35 + i * 0.12),
      );
    } else if (outcome === "grass") {
      this.burst(1.9, 420, 1.1);
      for (let i = 0; i < 4; i++) this.tone(70, 0.14, 1, "sine", i * 0.32);
      this.burst(0.5, 1800, 0.9, 1.9);
      this.sad(2.6);
    } else if (outcome === "mountain") {
      this.burst(0.5, 240, 3.2, 0.45);
      this.burst(0.25, 1500, 1.8, 0.45);
      this.slide(300, 60, 0.4, 1, 0.45);
      // The wings keep humming, then stones roll down
      this.slide(190, 150, 1.4, 0.45, 0.55, 14);
      for (let i = 0; i < 7; i++)
        this.burst(0.05, 700 + (i % 3) * 400, 0.7, 1.1 + i * 0.19);
      this.sad(2.6);
    } else {
      this.burst(1.6, 900, 1.3);
      this.burst(0.8, 3200, 0.6, 0.12);
      this.tone(60, 0.3, 1.1, "sine");
      for (let i = 0; i < 5; i++)
        this.slide(260 + i * 60, 620 + i * 90, 0.09, 0.45, 1.5 + i * 0.17);
      this.sad(2.6);
    }
  }

  private sad(at: number) {
    [392, 370, 349].forEach((f, i) =>
      this.tone(f, i === 2 ? 0.7 : 0.2, 0.4, "triangle", at + i * 0.24),
    );
  }

  private load(clip: string) {
    let loading = this.clips.get(clip);
    if (!loading) {
      loading = fetch(`/gary/${clip}.mp3`)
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

  private startEngine() {
    const ctx = this.ctx!;
    const all = new GainNode(ctx, { gain: 0 });
    all.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
    all.connect(this.out!);
    const tone = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 800 });
    const engineGain = new GainNode(ctx, { gain: 0 });
    const muffle = new BiquadFilterNode(ctx, {
      type: "lowpass",
      frequency: 520,
    });
    const throb = new GainNode(ctx, { gain: 0.75 });
    const low = new OscillatorNode(ctx, { type: "sawtooth", frequency: 58 });
    const high = new OscillatorNode(ctx, { type: "sawtooth", frequency: 87.6 });
    const beat = new OscillatorNode(ctx, { frequency: 11 });
    beat.connect(new GainNode(ctx, { gain: 0.25 })).connect(throb.gain);
    low.connect(muffle);
    high.connect(muffle);
    muffle.connect(throb).connect(engineGain).connect(all);
    const air = new AudioBufferSourceNode(ctx, {
      buffer: this.noise,
      loop: true,
    });
    const wind = new GainNode(ctx, { gain: 0 });
    air.connect(tone).connect(wind).connect(all);
    const drops = new BiquadFilterNode(ctx, {
      type: "highpass",
      frequency: 1900,
    });
    const rain = new GainNode(ctx, { gain: 0 });
    air.connect(drops).connect(rain).connect(all);
    const running = [low, high, beat, air];
    for (const node of running) node.start();
    const engine = [low.frequency, high.frequency, beat.frequency];
    return { engine, engineGain, wind, rain, tone, all, running };
  }

  /** The pilot. In, and out with a whistle. */
  private snore() {
    const ctx = this.ctx!;
    const at = ctx.currentTime;
    const saw = new OscillatorNode(ctx, { type: "sawtooth", frequency: 62 });
    const flutter = new OscillatorNode(ctx, { type: "square", frequency: 23 });
    const chop = new GainNode(ctx, { gain: 0.5 });
    flutter.connect(new GainNode(ctx, { gain: 0.45 })).connect(chop.gain);
    const nose = new BiquadFilterNode(ctx, {
      type: "bandpass",
      frequency: 420,
      Q: 1.4,
    });
    const gain = new GainNode(ctx, { gain: 0 });
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.2, at + 0.7);
    gain.gain.linearRampToValueAtTime(0, at + 1.2);
    saw.connect(chop).connect(nose).connect(gain).connect(this.effects!);
    for (const node of [saw, flutter]) {
      node.start(at);
      node.stop(at + 1.25);
    }
    this.slide(1250, 820, 0.8, 0.035, 1.9);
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
