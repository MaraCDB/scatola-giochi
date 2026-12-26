export const SOUND_IDS = ['die', 'step', 'flip', 'pop', 'applause', 'tada', 'open'] as const;

export type SoundId = (typeof SOUND_IDS)[number];

interface Tone {
  start: number;
  hz: number;
  amplitude: number;
  decay: number;
}

interface NoiseBurst {
  start: number;
  length: number;
  fromHz: number;
  toHz: number;
  damping: number;
  envelope(time: number): number;
}

interface WoodHit extends Tone {
  grain: number;
  smoothing: number;
}

interface BrassNote {
  start: number;
  length: number;
  release: number;
  hz: number;
  amplitude: number;
}

const FADE_MS = 3;
const TONE_ATTACK_SECONDS = 0.001;
const WOOD_GRAIN_DECAY_SECONDS = 0.006;
const BRASS_HARMONICS = 6;
const CLAP_COUNT = 80;
const DIE_HITS = [
  { start: 0, hz: 820, amplitude: 1 },
  { start: 0.13, hz: 1040, amplitude: 0.75 },
  { start: 0.235, hz: 760, amplitude: 0.6 },
  { start: 0.315, hz: 960, amplitude: 0.45 },
  { start: 0.375, hz: 880, amplitude: 0.32 },
  { start: 0.42, hz: 900, amplitude: 0.22 },
];
const TADA_NOTES: readonly BrassNote[] = [
  { start: 0, length: 0.18, release: 0.05, hz: 392, amplitude: 1 },
  { start: 0.21, length: 0.99, release: 0.35, hz: 523.25, amplitude: 0.6 },
  { start: 0.21, length: 0.99, release: 0.35, hz: 659.25, amplitude: 0.45 },
  { start: 0.21, length: 0.99, release: 0.35, hz: 783.99, amplitude: 0.4 },
];
const SPARKLE_HZ = [2093, 2637, 3136, 4186];

function createSilence(sampleRate: number, seconds: number): Float32Array {
  return new Float32Array(Math.round(seconds * sampleRate));
}

function createNoise(seed: number): () => number {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state / 0xffffffff) * 2 - 1;
  };
}

function normalizePeak(samples: Float32Array, targetPeak: number): Float32Array {
  const peak = samples.reduce((highest, sample) => Math.max(highest, Math.abs(sample)), 0);
  if (peak === 0) return samples;
  const gain = targetPeak / peak;
  return samples.map((sample) => sample * gain);
}

function applyFades(samples: Float32Array, sampleRate: number, fadeMs: number): Float32Array {
  const faded = samples.slice();
  const fadeLength = Math.min(Math.round((fadeMs * sampleRate) / 1000), Math.floor(samples.length / 2));
  for (let index = 0; index < fadeLength; index++) {
    const gain = index / fadeLength;
    faded[index] *= gain;
    faded[faded.length - 1 - index] *= gain;
  }
  return faded;
}

function synthesizePop(sampleRate: number, seconds = 0.35): Float32Array {
  const samples = createSilence(sampleRate, seconds);
  const startHz = 280;
  const endHz = 760;
  const glideSeconds = 0.16;
  const attackSeconds = 0.004;
  const decaySeconds = 0.09;
  const tailSeconds = 0.06;
  let phase = 0;
  for (let index = 0; index < samples.length; index++) {
    const time = index / sampleRate;
    const glide = Math.min(time / glideSeconds, 1);
    phase += (2 * Math.PI * (startHz + (endHz - startHz) * glide)) / sampleRate;
    const attack = Math.min(time / attackSeconds, 1);
    const tail = Math.min((seconds - time) / tailSeconds, 1);
    const envelope = attack * tail * Math.exp(-time / decaySeconds);
    samples[index] = 0.6 * envelope * (Math.sin(phase) + 0.25 * Math.sin(2 * phase));
  }
  return samples;
}

function addTone(samples: Float32Array, sampleRate: number, { start, hz, amplitude, decay }: Tone): void {
  const first = Math.round(start * sampleRate);
  const end = Math.min(samples.length, first + Math.round(7 * decay * sampleRate));
  for (let index = first; index < end; index++) {
    const time = (index - first) / sampleRate;
    const envelope = Math.min(time / TONE_ATTACK_SECONDS, 1) * Math.exp(-time / decay);
    samples[index] += amplitude * envelope * Math.sin(2 * Math.PI * hz * time);
  }
}

function addWoodHit(samples: Float32Array, sampleRate: number, nextNoise: () => number, hit: WoodHit): void {
  const first = Math.round(hit.start * sampleRate);
  const end = Math.min(samples.length, first + Math.round(7 * WOOD_GRAIN_DECAY_SECONDS * sampleRate));
  let filtered = 0;
  for (let index = first; index < end; index++) {
    const time = (index - first) / sampleRate;
    filtered += hit.smoothing * (nextNoise() - filtered);
    const envelope = Math.min(time / TONE_ATTACK_SECONDS, 1) * Math.exp(-time / WOOD_GRAIN_DECAY_SECONDS);
    samples[index] += hit.amplitude * hit.grain * envelope * filtered;
  }
  addTone(samples, sampleRate, hit);
}

function addNoiseBurst(samples: Float32Array, sampleRate: number, nextNoise: () => number, burst: NoiseBurst): void {
  const first = Math.round(burst.start * sampleRate);
  const count = Math.min(samples.length - first, Math.round(burst.length * sampleRate));
  const highestHz = 0.45 * sampleRate;
  let firstState = 0;
  let secondState = 0;
  for (let index = 0; index < count; index++) {
    const hz = Math.min(burst.fromHz + ((burst.toHz - burst.fromHz) * index) / count, highestHz);
    const tune = Math.tan((Math.PI * hz) / sampleRate);
    const scale = 1 / (1 + tune * (tune + burst.damping));
    const difference = nextNoise() - secondState;
    const band = scale * (firstState + tune * difference);
    const low = secondState + tune * band;
    firstState = 2 * band - firstState;
    secondState = 2 * low - secondState;
    samples[first + index] += burst.envelope(index / sampleRate) * band;
  }
}

function addBrassNote(samples: Float32Array, sampleRate: number, note: BrassNote): void {
  const first = Math.round(note.start * sampleRate);
  const count = Math.min(samples.length - first, Math.round(note.length * sampleRate));
  let phase = 0;
  for (let index = 0; index < count; index++) {
    const time = index / sampleRate;
    const vibrato = time > 0.25 ? 0.004 * Math.sin(2 * Math.PI * 5.5 * time) : 0;
    phase += (2 * Math.PI * note.hz * (1 + vibrato)) / sampleRate;
    const brightness = 0.3 + 0.4 * Math.min(time / 0.07, 1);
    const twiceCosine = 2 * Math.cos(phase);
    let previous = 0;
    let current = Math.sin(phase);
    let gain = 1;
    let sum = 0;
    for (let harmonic = 1; harmonic <= BRASS_HARMONICS; harmonic++) {
      sum += (gain * current) / harmonic;
      const next = twiceCosine * current - previous;
      previous = current;
      current = next;
      gain *= brightness;
    }
    const attack = Math.min(time / 0.025, 1);
    const release = Math.min((note.length - time) / note.release, 1);
    const sustain = 0.7 + 0.3 * Math.exp(-time / 0.25);
    samples[first + index] += note.amplitude * attack * release * sustain * sum;
  }
}

function synthesizeDie(sampleRate: number): Float32Array {
  const samples = createSilence(sampleRate, 0.52);
  const nextNoise = createNoise(12345);
  for (const hit of DIE_HITS) {
    addWoodHit(samples, sampleRate, nextNoise, { ...hit, decay: 0.012, grain: 1.6, smoothing: 0.5 });
  }
  return samples;
}

function synthesizeStep(sampleRate: number): Float32Array {
  const samples = createSilence(sampleRate, 0.1);
  const hit = { start: 0, hz: 440, amplitude: 1, decay: 0.016, grain: 0.5, smoothing: 0.25 };
  addWoodHit(samples, sampleRate, createNoise(2468), hit);
  return samples;
}

function synthesizeFlip(sampleRate: number): Float32Array {
  const samples = createSilence(sampleRate, 0.2);
  const nextNoise = createNoise(1357);
  const swishSeconds = 0.17;
  addNoiseBurst(samples, sampleRate, nextNoise, {
    start: 0,
    length: swishSeconds,
    fromHz: 1500,
    toHz: 4500,
    damping: 1.1,
    envelope: (time) => Math.sin((Math.PI * time) / swishSeconds) ** 2,
  });
  addNoiseBurst(samples, sampleRate, nextNoise, {
    start: 0.15,
    length: 0.045,
    fromHz: 2200,
    toHz: 2200,
    damping: 0.8,
    envelope: (time) => 0.7 * Math.min(time / TONE_ATTACK_SECONDS, 1) * Math.exp(-time / 0.007),
  });
  return samples;
}

function synthesizeApplause(sampleRate: number): Float32Array {
  const samples = createSilence(sampleRate, 2.4);
  const nextNoise = createNoise(97531);
  const nextShare = () => (nextNoise() + 1) / 2;
  for (let clap = 0; clap < CLAP_COUNT; clap++) {
    const progress = (clap + 0.9 * nextShare()) / CLAP_COUNT;
    const start = 2.25 * (0.35 * progress + 0.65 * progress ** 3);
    const amplitude = (0.45 + 0.55 * nextShare()) * (1 - 0.45 * progress);
    const hz = 900 + 1500 * nextShare();
    const decay = 0.004 + 0.006 * nextShare();
    addNoiseBurst(samples, sampleRate, nextNoise, {
      start,
      length: 7 * decay,
      fromHz: hz,
      toHz: hz,
      damping: 0.6,
      envelope: (time) => amplitude * Math.min(time / TONE_ATTACK_SECONDS, 1) * Math.exp(-time / decay),
    });
  }
  return samples;
}

function synthesizeTada(sampleRate: number): Float32Array {
  const samples = createSilence(sampleRate, 1.2);
  for (const note of TADA_NOTES) addBrassNote(samples, sampleRate, note);
  return samples;
}

function synthesizeOpen(sampleRate: number): Float32Array {
  const samples = createSilence(sampleRate, 0.7);
  samples.set(synthesizePop(sampleRate, 0.15));
  addTone(samples, sampleRate, { start: 0, hz: 1180, amplitude: 0.16, decay: 0.06 });
  addTone(samples, sampleRate, { start: 0, hz: 1930, amplitude: 0.1, decay: 0.05 });
  addTone(samples, sampleRate, { start: 0, hz: 2750, amplitude: 0.06, decay: 0.04 });
  SPARKLE_HZ.forEach((hz, order) =>
    addTone(samples, sampleRate, { start: 0.17 + 0.065 * order, hz, amplitude: 0.13, decay: 0.07 }),
  );
  return samples;
}

const SOUNDS: Readonly<Record<SoundId, { synthesize(sampleRate: number): Float32Array; peak: number }>> = {
  die: { synthesize: synthesizeDie, peak: 0.6 },
  step: { synthesize: synthesizeStep, peak: 0.35 },
  flip: { synthesize: synthesizeFlip, peak: 0.3 },
  pop: { synthesize: synthesizePop, peak: 0.5 },
  applause: { synthesize: synthesizeApplause, peak: 0.48 },
  tada: { synthesize: synthesizeTada, peak: 0.5 },
  open: { synthesize: synthesizeOpen, peak: 0.5 },
};

/**
 * Renders a sound of the game as mono samples at the given rate. The same sound always gives the same samples.
 */
export function renderSound(id: SoundId, sampleRate: number): Float32Array {
  const { synthesize, peak } = SOUNDS[id];
  return normalizePeak(applyFades(synthesize(sampleRate), sampleRate, FADE_MS), peak);
}
