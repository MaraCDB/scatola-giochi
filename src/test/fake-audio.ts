import { vi } from 'vitest';

export function makeFakeAudio(initialState = 'suspended') {
  const played: AudioBuffer[] = [];
  const gain = { value: 1 };
  const resume = vi.fn(() => Promise.resolve());
  const createBuffer = vi.fn((_channels: number, length: number) => {
    const data = new Float32Array(length);
    return { length, getChannelData: () => data };
  });
  const context = {
    state: initialState,
    sampleRate: 8000,
    destination: {},
    resume,
    createBuffer,
    createGain: () => ({ gain, connect: vi.fn() }),
    createBufferSource: () => {
      const source = { buffer: null as AudioBuffer | null, connect: vi.fn(), start: () => played.push(source.buffer!) };
      return source;
    },
  };
  const createContext = vi.fn(() => context as unknown as AudioContext);
  return { createContext, context, played, gain, resume, createBuffer };
}
