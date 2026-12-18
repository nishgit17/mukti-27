// Edvard Grieg, Peer Gynt Suite I, op. 46 (1888), IV.
// Condensed opening theme, octave doubling and percussion for the game.
const motif = [35, 37, 38, 40, 42, 38, 42, 0, 41, 37, 41, 0, 40, 36, 40, 0];
const rise = [35, 37, 38, 40, 42, 38, 42, 47];
const theme = [
  ...motif,
  ...rise,
  46,
  42,
  38,
  42,
  46,
  0,
  0,
  0,
  ...motif,
  ...rise,
  46,
  42,
  46,
  49,
  47,
  0,
  0,
  0,
];
export function audio() {
  let context: AudioContext | undefined,
    noise: AudioBuffer,
    loop: AudioBufferSourceNode | undefined;
  let enabled = false,
    current = 0;
  let wind: AudioBufferSourceNode | undefined;
  let air: GainNode | undefined;
  function prepare(ctx: AudioContext) {
    const rate = 24000;
    noise = ctx.createBuffer(1, rate, rate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < rate; i++) samples[i] = Math.random() * 2 - 1;
    // Bake once so the mixer needs only a single looping voice during combat.
    const tick = Math.round((rate * 30) / 144);
    const score = ctx.createBuffer(1, tick * theme.length * 2, rate);
    const data = score.getChannelData(0);
    const strikes = new Map<number, Float32Array>();
    function hit(n: number, note: number, gain: number) {
      if (!strikes.has(note)) {
        const hit = new Float32Array(tick * 3);
        const omega = 2 * Math.PI * 440 * 2 ** ((note - 69) / 12);
        for (let i = 0; i < hit.length; i++) {
          const t = i / rate,
            a = omega * t;
          hit[i] =
            Math.min(1, t * 300) *
            Math.exp(-t * 9) *
            Math.tanh(
              1.6 * Math.sin(a) +
                0.64 * Math.sin(a * 2.01) +
                0.41 * Math.sin(3 * a) +
                0.25 * Math.sin(4.99 * a),
            );
        }
        strikes.set(note, hit);
      }
      const sound = strikes.get(note)!;
      for (let i = 0; i < sound.length; i++)
        data[(n * tick + i) % data.length] += sound[i] * gain;
    }
    for (let n = 0; n < 2 * theme.length; n++) {
      const key = theme[n % theme.length],
        accent = n % 4 === 0,
        forte = n >= theme.length;
      if (key) {
        hit(n, key, 0.13);
        hit(n, key + 12, forte ? 0.105 : 0.062);
        if (forte) hit(n, key + 24, 0.038);
      }
      if (accent || (forte && n % 2 === 0)) {
        for (let i = 0; i < tick; i++) {
          const t = i / rate;
          data[n * tick + i] +=
            (accent ? 0.24 : 0.12) *
            Math.exp(-t * 19) *
            (Math.sin(2 * Math.PI * (48 * t + 2.6 * (1 - Math.exp(-t * 44)))) +
              samples[i] * 0.29 * Math.exp(-t * 37));
        }
      }
    }
    loop = ctx.createBufferSource();
    loop.buffer = score;
    loop.loop = true;
    loop.connect(ctx.destination);
    loop.start();
    wind = ctx.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 320;
    air = ctx.createGain();
    air.gain.value = 0.055;
    wind.connect(filter).connect(air).connect(ctx.destination);
    wind.start();
  }
  function visibility() {
    if (document.hidden || !enabled) void context?.suspend();
    else void context?.resume();
  }
  document.addEventListener("visibilitychange", visibility);
  return {
    phase(level: number, breeze = 0.055) {
      if (air && context && Math.abs(air.gain.value - breeze) > 0.001)
        air.gain.setTargetAtTime(breeze, context.currentTime, 0.22);
      if (!context || !loop || level === current) return;
      current = level;
      loop.playbackRate.setTargetAtTime(
        [1, 1.09, 1.2, 1.32][level],
        context.currentTime,
        0.8,
      );
    },
    toggle() {
      if (!context) {
        context = new AudioContext();
        prepare(context);
      }
      enabled = !enabled;
      visibility();
      return enabled;
    },
    effect(
      kind: "jump" | "step" | "hit" | "shot" | "land" | "pickup" | "impact",
    ) {
      if (!enabled || !context || document.hidden) return;
      const ctx = context,
        t = ctx.currentTime;
      const [start, end, length, volume] = {
        impact: [1600, 38, 1, 0.95],
        step: [480, 100, 0.095, 0.19],
        land: [220, 60, 0.21, 0.55],
        jump: [240, 3500, 0.36, 0.13],
        shot: [3400, 240, 0.14, 0.12],
        hit: [960, 65, 0.44, 0.38],
        pickup: [1200, 6200, 0.2, 0.1],
      }[kind];
      const source = ctx.createBufferSource(),
        gain = ctx.createGain(),
        filter = ctx.createBiquadFilter();
      source.buffer = noise;
      filter.type = "bandpass";
      filter.Q.value = kind === "shot" ? 6 : 1;
      filter.frequency.setValueAtTime(start, t);
      filter.frequency.exponentialRampToValueAtTime(end, t + length);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + length);
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start(t);
      source.stop(t + length);
    },
    dispose() {
      document.removeEventListener("visibilitychange", visibility);
      wind?.stop();
      loop?.stop();
      void context?.close();
    },
  };
}
