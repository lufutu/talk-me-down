/** Turns what the player said into flying orders, without any AI model. */
import { BUTTONS, COLORS, type Button, type Color } from "../game/repairs.ts";
import { PICKS, type Pick } from "../game/situations.ts";

export type FlyAction =
  | "left"
  | "right"
  | "up"
  | "down"
  | "faster"
  | "slower"
  | "level"
  | "straight"
  | "stop";
/** Things said to Gary that are not about steering. He takes them literally. */
export type TalkAction =
  | "pull_out"
  | "put_back"
  | "let_go"
  | "hold"
  | "calm_down"
  | "comfort"
  | "gear"
  | "look_left"
  | "look_right"
  | "look_out"
  | "wake"
  | "slap"
  | "dodge";
/** Answers to the repair manual. */
export type FixAction = `cut_${Color}` | `press_${Button}` | "hit";
/** A choice in one of the situations. */
export type PickAction = `pick_${Pick}`;
export type Action = FlyAction | TalkAction | FixAction | PickAction;
export type Amount = "gentle" | "normal" | "hard";
export type Command = {
  action: Action;
  amount: Amount;
  /** Index of the word that completed the order, used to time the reaction. */
  word: number;
  /** The words that were the order, like "well done". */
  said: string;
};

/** `fixes` means it replaces the order before it, which was misheard. */
export type Heard = Command & { fixes?: boolean };

type Token = { text: string; word: number; clause: number };

const FILLER = new Set(["the", "it", "that", "your", "yoke", "wheel", "stick"]);
const JOINERS = new Set(["then", "and", "now", "but"]);
const NEGATIONS = new Set(["dont", "not", "never"]);
const GENTLE = new Set(
  "gently gentle slightly little bit slowly softly easy carefully".split(" "),
);
const HARD = new Set(
  "hard harder lot sharp sharply fast quickly max maximum way".split(" "),
);

const PHRASES: Record<string, Action> = {
  "slow down": "slower",
  "throttle down": "slower",
  "power down": "slower",
  "less power": "slower",
  "cut power": "slower",
  "speed up": "faster",
  "throttle up": "faster",
  "power up": "faster",
  "more power": "faster",
  "full power": "faster",
  "pull up": "up",
  "pull gently": "up",
  "pull slowly": "up",
  "pull harder": "up",
  "pull back": "up",
  "nose up": "up",
  "go up": "up",
  "climb up": "up",
  "go over": "up",
  "fly over": "up",
  "go under": "down",
  "fly under": "down",
  "watch out": "dodge",
  "go around": "dodge",
  "fly around": "dodge",
  "get away": "dodge",
  "push down": "down",
  "push forward": "down",
  "nose down": "down",
  "go down": "down",
  "level off": "level",
  "level out": "level",
  "level wings": "straight",
  "wings level": "straight",
  "let go": "let_go",
  "hands off": "let_go",
  "hold on": "hold",
  "hang on": "hold",
  "pull out": "pull_out",
  "pull off": "pull_out",
  "put back": "put_back",
  "back on": "put_back",
  "back in": "put_back",
  "plug in": "put_back",
  "calm down": "calm_down",
  "settle down": "calm_down",
  "dont panic": "calm_down",
  "stop panicking": "calm_down",
  "stop screaming": "calm_down",
  "stop crying": "calm_down",
  "well done": "comfort",
  "doing fine": "comfort",
  "doing well": "comfort",
  "got this": "comfort",
  "got you": "comfort",
  "deep breath": "comfort",
  "be okay": "comfort",
  "be ok": "comfort",
  "be fine": "comfort",
  "be alright": "comfort",
  "wheels down": "gear",
  "look left": "look_left",
  "look right": "look_right",
  "look out": "look_out",
  "look outside": "look_out",
  "look around": "look_out",
  "hit him": "slap",
  "hit pilot": "slap",
  "hit captain": "slap",
  "punch him": "slap",
  "punch pilot": "slap",
  "kick him": "slap",
  "kick pilot": "slap",
};

const SINGLE: Record<string, Action> = {
  climb: "up",
  descend: "down",
  dive: "down",
  faster: "faster",
  accelerate: "faster",
  slower: "slower",
  decelerate: "slower",
  level: "level",
  straight: "straight",
  straighten: "straight",
  stop: "stop",
  freeze: "stop",
  enough: "stop",
  hold: "hold",
  grab: "hold",
  relax: "calm_down",
  breathe: "comfort",
  good: "comfort",
  great: "comfort",
  nice: "comfort",
  perfect: "comfort",
  excellent: "comfort",
  amazing: "comfort",
  brilliant: "comfort",
  awesome: "comfort",
  gear: "gear",
  dodge: "dodge",
  avoid: "dodge",
  swerve: "dodge",
  wake: "wake",
  slap: "slap",
  smack: "slap",
  hit: "hit",
  bang: "hit",
  whack: "hit",
  kick: "hit",
  ...(Object.fromEntries(
    Object.keys(BUTTONS).map((name) => [name, `press_${name}`]),
  ) as Record<Button, Action>),
  // What the speech service writes for "duck", depending on the accent
  dock: "press_duck",
  dog: "press_duck",
  duct: "press_duck",
  ...(Object.fromEntries(PICKS.map((word) => [word, `pick_${word}`])) as Record<
    Pick,
    Action
  >),
  shoe: "pick_shoo",
  shoot: "pick_shoo",
  sun: "pick_sunshine",
  sunny: "pick_sunshine",
  lucky: "pick_luck",
  song: "pick_sing",
  boom: "pick_boo",
};

const CUTTING = new Set(["cut", "snip", "cutting"]);
/** How a color can be written down when it is said after "cut". */
const HEARD_COLOR: Record<string, Color> = {
  ...(Object.fromEntries(COLORS.map((c) => [c, c])) as Record<Color, Color>),
  read: "red",
  blew: "blue",
};
const AROUND_COLOR = new Set(["one", "wire", "cable", "please"]);

const STEER_CONTEXT = new Set(
  "dodge swerve turn turning go going bank banking steer steering roll rolling tilt lean move to hard gently slightly slowly keep more".split(
    " ",
  ),
);
// "two minutes left" is about time, and "I left my keys" is about keys.
const LEFT_OVER = new Set(
  "i we he she they who just minute minutes second seconds mile miles time fuel have has nothing anything much".split(
    " ",
  ),
);

const FLYING = new Set<Action>([
  "left",
  "right",
  "up",
  "down",
  "faster",
  "slower",
  "level",
  "straight",
  "stop",
]);
export const isFlying = (action: Action): action is FlyAction =>
  FLYING.has(action);
export const isFixing = (action: Action): action is FixAction =>
  action === "hit" || action.startsWith("cut_") || action.startsWith("press_");

export const isPicking = (action: Action): action is PickAction =>
  action.startsWith("pick_");

export function parseCommands(words: string[], final: boolean): Command[] {
  const tokens = tokenize(words);
  const found: (Command & { from: number; to: number })[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const match = matchAt(tokens, i, final);
    if (!match) continue;
    const to = i + match.length;
    const negated = [i - 1, i - 2].some(
      (j) => sameClause(tokens, i, j) && NEGATIONS.has(tokens[j].text),
    );
    if (!negated) {
      found.push({
        action: match.action,
        amount: "normal",
        word: tokens[to - 1].word,
        said: tokens
          .slice(i, to)
          .map((token) => token.text)
          .join(" "),
        from: i,
        to,
      });
    }
    // "stop turning left" is one order, not two.
    if (match.action === "stop" && tokens[to]?.text.endsWith("ing")) {
      const clause = tokens[i].clause;
      while (tokens[i + 1]?.clause === clause) i++;
    } else {
      i = to - 1;
    }
  }

  const result: Command[] = [];
  found.forEach((command, k) => {
    if (!isFlying(command.action)) {
      const { action, amount, word, said } = command;
      if (result.at(-1)?.action !== action)
        result.push({ action, amount, word, said });
      return;
    }
    const low = Math.max(found[k - 1]?.to ?? 0, command.from - 3);
    const high = Math.min(found[k + 1]?.from ?? tokens.length, command.to + 4);
    for (let j = low; j < high; j++) {
      // "Turn left. Gently!" still softens the turn before it.
      const applies =
        sameClause(tokens, command.from, j) ||
        (j >= command.to && onlyAmounts(tokens, tokens[j].clause));
      if (!applies) continue;
      if (GENTLE.has(tokens[j].text)) command.amount = "gentle";
      else if (HARD.has(tokens[j].text)) command.amount = "hard";
      else continue;
      // "left gently" is only complete once "gently" was said.
      command.word = Math.max(command.word, tokens[j].word);
    }
    const { action, amount, word, said } = command;
    // "left, left, left!" is one order said three times.
    if (result.at(-1)?.action !== action)
      result.push({ action, amount, word, said });
  });
  return result;
}

function tokenize(words: string[]): Token[] {
  const tokens: Token[] = [];
  let clause = 0;
  words.forEach((raw, word) => {
    for (const part of raw.toLowerCase().split(/[\s-]+/)) {
      const text = part.replace(/[^a-z]/g, "");
      if (JOINERS.has(text)) clause++;
      if (text && !FILLER.has(text)) tokens.push({ text, word, clause });
    }
    if (/[.,;!?]$/.test(raw)) clause++;
  });
  return tokens;
}

function sameClause(tokens: Token[], a: number, b: number) {
  return tokens[b] !== undefined && tokens[a].clause === tokens[b].clause;
}

function onlyAmounts(tokens: Token[], clause: number) {
  return tokens
    .filter((token) => token.clause === clause)
    .every(({ text }) => GENTLE.has(text) || HARD.has(text));
}

function matchAt(
  tokens: Token[],
  i: number,
  final: boolean,
): { action: Action; length: number } | null {
  const { text } = tokens[i];
  if (sameClause(tokens, i, i + 1)) {
    const phrase = PHRASES[`${text} ${tokens[i + 1].text}`];
    if (phrase) return { action: phrase, length: 2 };
  }
  // "My cat is faster than you", "Hold my beer"
  const next = sameClause(tokens, i, i + 1) && tokens[i + 1].text;
  const small =
    (next === "than" && text.endsWith("er")) ||
    (next === "my" && text === "hold") ||
    // "Dodge right" says which way already
    ((next === "left" || next === "right") && SINGLE[text] === "dodge");
  if (Object.hasOwn(SINGLE, text) && !small)
    return { action: SINGLE[text], length: 1 };

  const before = [i - 1, i - 2, i - 3]
    .filter((j) => sameClause(tokens, i, j))
    .map((j) => tokens[j].text);

  // "There are two red wires, so cut the blue one": only blue is an order. A
  // color by itself counts too, once the sentence is over.
  const color = Object.hasOwn(HEARD_COLOR, text) && HEARD_COLOR[text];
  if (color) {
    const alone =
      final &&
      tokens.every((token, j) => j === i || AROUND_COLOR.has(token.text));
    if (before.some((word) => CUTTING.has(word)) || alone)
      return { action: `cut_${color}`, length: 1 };
  }

  if (text === "left" && !LEFT_OVER.has(before[0]))
    return { action: "left", length: 1 };
  if (text === "right") {
    // "right" also means "correct", so it needs a steering word before it, or
    // to be the only thing said once the sentence is over.
    const steering = before.some((word) => STEER_CONTEXT.has(word));
    const alone = final && tokens.every((token) => token.text === "right");
    if (steering || alone) return { action: "right", length: 1 };
  }
  const lastWord = i === tokens.length - 1;
  // "Pull the yoke!" without "up" or "back": Gary pulls it. Right out.
  const nothingFollows = tokens[i + 1] && !sameClause(tokens, i, i + 1);
  if (text === "pull" && ((final && lastWord) || nothingFollows))
    return { action: "pull_out", length: 1 };
  if (text === "push" && final && lastWord)
    return { action: "down", length: 1 };
  if (
    final &&
    (text === "up" || text === "down") &&
    tokens.every((token) => token.text === text)
  )
    return { action: text, length: 1 };
  return null;
}

/** The same order can move this much when its transcript is corrected, in ms. */
const SAME = 700;

/**
 * The transcript of a sentence is sent again and again while it grows, so this
 * remembers the last order that was carried out and when it was said. Counting
 * the orders is not enough: a correction can add words in front of them.
 */
export class TurnTracker {
  private turn = -1;
  private last: (Command & { at: number }) | null = null;

  /**
   * Returns only the orders that are new, or that the transcript corrected.
   * `times` says when each word ended, in ms.
   */
  read(
    turn: number,
    words: string[],
    final: boolean,
    times = words.map((_, i) => i * 300),
  ): Heard[] {
    if (turn !== this.turn) {
      this.turn = turn;
      this.last = null;
    }
    const commands = parseCommands(words, final).map((command) => ({
      ...command,
      at: times[command.word],
    }));
    const { last } = this;
    if (!last) {
      this.last = commands.at(-1) ?? null;
      return commands;
    }
    const away = ({ at }: { at: number }) => Math.abs(at - last.at);
    const near = commands
      .filter((command) => away(command) < SAME)
      .sort(
        (a, b) =>
          Number(b.action === last.action) - Number(a.action === last.action) ||
          away(a) - away(b),
      )[0];
    const fresh: Heard[] = commands.filter(
      (command) => command.at > (near ?? last).at,
    );
    if (near && (near.action !== last.action || near.amount !== last.amount))
      fresh.unshift({ ...near, fixes: true });
    if (near || fresh.length) this.last = commands.at(-1)!;
    return fresh;
  }
}
