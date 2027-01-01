// Emit 40 ms, mono, signed PCM frames. Average over each 16 kHz output interval.
class CadenceMic extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frame = new Int16Array(640);
    this.pos = this.phase = this.sum = this.count = 0;
  }
  process(inputs) {
    const channel = inputs[0]?.[0];
    if (channel)
      for (const sample of channel) {
        this.phase += 16000;
        this.sum += sample;
        this.count++;
        if (this.phase >= sampleRate) {
          this.phase -= sampleRate;
          this.frame[this.pos++] = Math.round(
            Math.max(-1, Math.min(1, this.sum / this.count)) * 32767,
          );
          this.sum = this.count = 0;
          if (this.pos === 640) {
            this.port.postMessage(this.frame, [this.frame.buffer]);
            this.frame = new Int16Array(640);
            this.pos = 0;
          }
        }
      }
    return true;
  }
}
registerProcessor("cadence-mic", CadenceMic);
