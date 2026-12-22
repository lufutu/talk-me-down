/**
 * The microphone can hear Gary through the speakers. The browser removes most
 * of that, and this removes the rest: words that match the line he is saying,
 * at the moment he says it.
 */
export class Echo {
  private lines: { words: string[]; from: number; to: number }[] = [];

  /** Gary says `text` between these two times (performance.now()). */
  say(text: string, from: number, to: number) {
    // A new line cuts off the one before.
    const last = this.lines.at(-1);
    if (last) last.to = Math.min(last.to, from + 100);
    this.lines.push({ words: text.split(/\s+/).map(plain), from, to });
    if (this.lines.length > 8) this.lines.shift();
  }

  /** Which of these words are Gary's? */
  find(words: { text: string; at: number }[]): boolean[] {
    const heard = words.map(({ text }) => plain(text));
    const echo = words.map(() => false);
    const alone = new Set<number>();
    for (const line of this.lines) {
      const near = ({ at }: { at: number }) =>
        at > line.from - 150 && at < line.to + 800;
      for (let i = 0; i < heard.length; i++) {
        if (!near(words[i])) continue;
        for (let j = 0; j < line.words.length; j++) {
          let run = 0;
          while (
            heard[i + run] &&
            heard[i + run] === line.words[j + run] &&
            near(words[i + run])
          )
            run++;
          // Two words in a row are his. One word may be the player's, so it has
          // to come at the right moment and stand alone: the "it" inside "put
          // it back" stays.
          const share = (j + 1) / line.words.length;
          const expected = line.from + (line.to - line.from) * share;
          const onTime = Math.abs(words[i].at - expected) < 550;
          if (run > 1) echo.fill(true, i, i + run);
          else if (run === 1 && onTime) alone.add(i);
        }
      }
    }
    // Next to a word that he did not say, it is part of the player's order.
    const players = (i: number, next: number) =>
      !!words[next] &&
      !echo[next] &&
      !alone.has(next) &&
      Math.abs(words[i].at - words[next].at) < 600;
    const his = [...alone].filter(
      (i) => !players(i, i - 1) && !players(i, i + 1),
    );
    for (const i of his) echo[i] = true;
    return echo;
  }
}

const plain = (word: string) => word.toLowerCase().replace(/[^a-z0-9]/g, "");
