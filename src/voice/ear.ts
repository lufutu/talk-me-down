/** Blocks of silence that end one piece of talking. */
const PAUSE = 3;

/**
 * Notices the moment somebody starts to talk, from how loud the microphone is.
 * The speech service is right about the words, but it can be a second wrong
 * about when they were said, and it needs half a second to say so.
 */
export class Ear {
  private room = 0.01;
  private quiet = PAUSE;

  /** True for the first loud block after a pause. */
  hear(peak: number) {
    const loud = peak > Math.max(0.05, this.room * 3.5);
    // A room that stays loud becomes the new silence, but slowly.
    this.room += (peak - this.room) * (loud ? 0.004 : 0.08);
    const began = loud && this.quiet >= PAUSE;
    this.quiet = loud ? 0 : this.quiet + 1;
    return began;
  }
}
