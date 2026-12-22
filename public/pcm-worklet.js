// Sends the microphone as 50 ms blocks of 16-bit samples.
class PcmWorklet extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Int16Array(800);
    this.filled = 0;
    this.peak = 0;
  }
  process(inputs) {
    const input = inputs[0][0];
    if (!input) return true;
    for (const sample of input) {
      const clipped = Math.max(-1, Math.min(1, sample));
      this.block[this.filled++] = clipped * 32767;
      this.peak = Math.max(this.peak, Math.abs(clipped));
      if (this.filled === this.block.length) {
        this.port.postMessage({ pcm: this.block.buffer, peak: this.peak }, [
          this.block.buffer,
        ]);
        this.block = new Int16Array(800);
        this.filled = 0;
        this.peak = 0;
      }
    }
    return true;
  }
}
registerProcessor("pcm-worklet", PcmWorklet);
