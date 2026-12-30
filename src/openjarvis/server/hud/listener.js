// Microphone processing in the audio thread. Neither mode routes input to speakers.
class ClapDetector {
  constructor(rate) {
    this.rate = rate;
    this.size = Math.round(rate * 0.01);
    this.samples = 0;
    this.energy = 0;
    this.peak = 0;
    this.change = 0;
    this.last = 0;
    this.noise = 0.006;
    this.frame = 0;
    this.candidate = 0;
    this.cooldown = 0;
  }
  push(sample) {
    this.energy += sample * sample;
    this.peak = Math.max(this.peak, Math.abs(sample));
    const dx = sample - this.last;
    this.last = sample;
    this.change += dx * dx;
    if (++this.samples < this.size) return;
    this.frame++;
    const rms = Math.sqrt(this.energy / this.size),
      sharp = this.change / (this.energy + 1e-10),
      peak = this.peak;
    this.energy = this.change = this.samples = this.peak = 0;
    if (this.cooldown > 0) {
      this.cooldown--;
      return;
    }
    if (this.candidate) {
      const age = this.frame - this.candidate;
      if (age <= 3) this.loud = Math.max(this.loud, rms);
      if (age >= 4 && rms < Math.max(this.noise * 2, this.loud * 0.25)) {
        this.candidate = 0;
        this.cooldown = 150;
        return true;
      }
      if (age >= 12) {
        this.candidate = 0;
        this.cooldown = 16;
      }
      return;
    }
    if (this.frame > 25 && peak > 0.075 && rms > Math.max(0.018, this.noise * 5) && sharp > 0.085) {
      this.candidate = this.frame;
      this.loud = rms;
    } else this.noise = Math.max(0.001, 0.94 * this.noise + 0.06 * Math.min(rms, this.noise * 3));
  }
}

class Standby extends AudioWorkletProcessor {
  constructor() {
    super();
    this.detector = new ClapDetector(sampleRate);
    this.port.onmessage = () => {
      this.waiting = false;
      this.detector.cooldown = 8;
    };
  }
  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input || this.waiting) return true;
    if (!this.ready && this.detector.frame >= 25) {
      this.ready = true;
      this.port.postMessage('ready');
    }
    if (!this.clip) {
      for (const sample of input)
        if (this.detector.push(sample)) {
          this.port.postMessage('clap');
          this.clip = new Int16Array(64000);
          this.count = 0;
          this.phase = 0;
          this.power = 0;
          this.voiced = 0;
          this.silence = 0;
          this.avg = 0;
          this.n = 0;
          break;
        }
      return true;
    }
    // Only the short window following the transient can leave the worklet.
    for (const v of input) {
      this.avg += v;
      this.n++;
      this.phase += 16000;
      if (this.phase < sampleRate) continue;
      this.phase -= sampleRate;
      const s = Math.min(1, Math.max(-1, this.avg / this.n));
      this.avg = this.n = 0;
      this.clip[this.count++] = Math.round(32767 * s);
      this.power += s * s;
      if (this.count % 320 !== 0) continue;
      const loud =
        Math.sqrt(this.power / 320) > Math.max(0.003, Math.min(0.022, this.detector.noise * 1.85));
      this.power = 0;
      if (loud) {
        this.voiced++;
        this.silence = 0;
      } else this.silence++;
      if (this.count === 64000 || (this.count >= 19200 && this.voiced >= 9 && this.silence >= 35)) {
        if (this.voiced >= 9) {
          const data = this.clip.slice(0, this.count).buffer;
          this.waiting = true;
          this.port.postMessage(data, [data]);
        } else {
          this.detector.cooldown = 8;
          this.port.postMessage('quiet');
        }
        this.clip = null;
        break;
      }
    }
    return true;
  }
}

// Additional echo check after the browser's native WebRTC echo cancellation.
// Compare the actual remote waveform with the residual mic signal, allowing
// speaker delay. Only suppress strongly correlated frames. Loudness by itself
// must never close the mic during double talk.
class EchoGuard extends AudioWorkletProcessor {
  constructor() {
    super();
    this.factor = Math.max(1, Math.round(sampleRate / 4000));
    this.buf = new Float32Array(2048);
    this.ref = new Float32Array(2048);
    this.pos = 0;
    this.i = 0;
    this.far = 0;
    this.near = 0;
    this.suppress = false;
    this.recent = 0;
  }
  compare() {
    const size = 128,
      mask = 2047,
      p = this.pos - size;
    let a = 0;
    for (let j = 0; j < size; j++) {
      const x = this.buf[(p + j) & mask];
      a += x * x;
    }
    if (a < 0.00001) return false;
    for (let lag = 0; lag <= 1024; lag++) {
      let dot = 0,
        b = 0;
      for (let j = 0; j < size; j++) {
        const y = this.ref[(p + j - lag) & mask];
        dot += y * this.buf[(p + j) & mask];
        b += y * y;
      }
      if (b > 0.00005 && dot * dot > 0.52 * a * b) return true;
    }
    return false;
  }
  process(inputs, outputs) {
    const mic = inputs[0]?.[0],
      speaker = inputs[1]?.[0],
      out = outputs[0][0];
    if (!mic) return true;
    for (let j = 0; j < mic.length; j++) {
      const y = speaker?.[j] || 0;
      this.near += mic[j];
      this.far += y;
      if (Math.abs(y) > 0.003) this.recent = 1300;
      if (++this.i >= this.factor) {
        this.buf[this.pos & 2047] = this.near / this.factor;
        this.ref[this.pos & 2047] = this.far / this.factor;
        this.near = this.far = this.i = 0;
        this.pos++;
        if (this.recent > 0) this.recent--;
        if (this.pos % 64 === 0) this.suppress = this.recent > 0 && this.compare();
      }
      out[j] = this.suppress ? 0 : mic[j];
    }
    return true;
  }
}
registerProcessor('jarvis-standby', Standby);
registerProcessor('jarvis-echo', EchoGuard);
