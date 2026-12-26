import { describe, expect, it } from 'vitest';
import { renderSound, SOUND_IDS, type SoundId } from './synth';

const peakOf = (samples: Float32Array) => samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0);

const loudnessOf = (id: SoundId) => {
  const samples = renderSound(id, 44100);
  return Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
};

describe('renderSound', () => {
  it('renders every sound between 0.05 and 3 seconds without clipping', () => {
    for (const sampleRate of [8000, 44100, 48000]) {
      for (const id of SOUND_IDS) {
        const samples = renderSound(id, sampleRate);

        expect(samples.length / sampleRate, id).toBeGreaterThanOrEqual(0.05);
        expect(samples.length / sampleRate, id).toBeLessThanOrEqual(3);
        expect(samples.some(Number.isNaN), id).toBe(false);
        expect(peakOf(samples), id).toBeLessThanOrEqual(1);
        expect(peakOf(samples), id).toBeGreaterThan(0.1);
      }
    }
  });

  it('renders the same samples every time', () => {
    for (const id of SOUND_IDS) expect(renderSound(id, 8000), id).toEqual(renderSound(id, 8000));
  });

  it('keeps the step short and the applause softer than the tada', () => {
    expect(renderSound('step', 44100).length / 44100).toBeLessThan(0.12);
    expect(loudnessOf('applause')).toBeLessThan(loudnessOf('tada'));
  });
});
