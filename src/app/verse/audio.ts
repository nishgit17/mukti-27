// J.S. Bach, Prelude in C, BWV 846, bars 1–7. Bach-Gesellschaft
// Ausgabe XIV (1866). A slow, looping synth rendering of the printed figuration.
const prelude = [
  [60, 64, 67, 72, 76],
  [60, 62, 69, 74, 77],
  [59, 62, 67, 74, 77],
  [60, 64, 67, 72, 76],
  [60, 64, 69, 76, 81],
  [60, 62, 66, 69, 74],
  [59, 62, 67, 74, 79],
];
const figure = [0, 1, 2, 3, 4, 2, 3, 4];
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
    const beat = rate / 4;
    const score = ctx.createBuffer(1, beat * 16 * prelude.length, rate);
    const data = score.getChannelData(0);
    const notes = new Map<number, Float32Array>();
    prelude.forEach((bar, k) => {
      for (let j = 0; j < 16; j++) {
        const key = bar[figure[j % 8]],
          freq = 440 * 2 ** ((key - 69) / 12);
        if (!notes.has(key)) {
          const wave = new Float32Array(rate * 3);
          for (let i = 0; i < wave.length; i++) {
            const t = i / rate,
              angle = 2 * Math.PI * freq * t;
            wave[i] =
              0.053 *
              Math.min(1, t * 24) *
              Math.exp(-t * 2.2) *
              (Math.sin(angle) + 0.22 * Math.sin(2.001 * angle));
          }
          notes.set(key, wave);
        }
        const wave = notes.get(key)!;
        for (let i = 0; i < wave.length; i++)
          data[((16 * k + j) * beat + i) % data.length] += wave[i];
      }
    });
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
        [1, 1.18, 1.34, 1.5][level],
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
