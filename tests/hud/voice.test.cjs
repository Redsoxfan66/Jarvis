const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const code = readFileSync(require.resolve('../../src/openjarvis/server/hud/listener.js'), 'utf8');
function processors(rate) {
  const registry = {};
  class FakeProcessor {
    constructor() {
      this.messages = [];
      this.port = { postMessage: (msg) => this.messages.push(msg) };
    }
  }
  vm.runInNewContext(code, {
    sampleRate: rate,
    AudioWorkletProcessor: FakeProcessor,
    registerProcessor: (name, ctor) => (registry[name] = ctor),
  });
  return registry;
}
function noise() {
  let i = 782381;
  return () => {
    i = (i * 16807) % 2147483647;
    return (i / 2147483647 - 0.5) * 0.8;
  };
}
for (let rate of [44100, 48000]) {
  test('standby sends no audio on a clap alone or continuous speech at ' + rate, () => {
    const Listener = processors(rate)['jarvis-standby'];
    const detector = new Listener();
    const random = noise();
    function feed(seconds, f) {
      for (let offset = 0; offset < seconds * rate; offset += 128)
        detector.process([[Float32Array.from({ length: 128 }, (_, i) => f((offset + i) / rate))]]);
    }
    feed(0.5, () => 0);
    feed(0.4, (t) => 0.14 * Math.sin(2 * Math.PI * 240 * t));
    feed(0.2, () => 0);
    assert.deepEqual(detector.messages, ['ready']);
    detector.messages.length = 0;
    feed(0.018, random);
    feed(4.2, () => 0);
    assert.deepEqual(detector.messages, ['clap', 'quiet']);
    feed(2, () => 0);
    feed(0.018, random);
    feed(0.3, () => 0);
    feed(1, (t) => 0.15 * Math.sin(2 * Math.PI * 230 * t));
    feed(2, () => 0);
    assert.equal(detector.messages[2], 'clap');
    assert.ok(detector.messages[3].byteLength >= 16000 && detector.messages[3].byteLength <= 128000);
    assert.equal(detector.messages.length, 4);
  });
}
test('echo reference suppresses delayed speaker leakage and passes independent speech', () => {
  const Echo = processors(48000)['jarvis-echo'];
  const processor = new Echo();
  const random = noise();
  const audio = Float32Array.from({ length: 48000 }, random);
  let echoed = 0,
    interruption = 0;
  for (let base = 0; base <= audio.length - 128; base += 128) {
    const speaker = audio.subarray(base, base + 128);
    const mic = Float32Array.from(
      speaker,
      (_, j) => 0.32 * (audio[base + j - 3360] || 0) + (base > 24000 ? random() : 0),
    );
    const out = new Float32Array(128);
    processor.process([[mic], [speaker]], [[out]]);
    if (base > 9000 && base < 23500) echoed += out.reduce((a, x) => a + x * x, 0);
    if (base > 28000) interruption += out.reduce((a, x) => a + x * x, 0);
  }
  assert.ok(echoed < 1);
  assert.ok(interruption > 450);
});
