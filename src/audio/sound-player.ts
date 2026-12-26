import { DEFAULT_VOLUME } from '../data/model';
import { renderSound, SOUND_IDS, type SoundId } from './synth';

export interface SoundPlayer {
  unlock(): void;
  play(id: SoundId): void;
  setMuted(muted: boolean): void;
  setVolume(volume: number): void;
}

interface AudioOutput {
  context: AudioContext;
  master: GainNode;
  bufferOf(id: SoundId): AudioBuffer;
}

const LONG_SOUNDS: readonly SoundId[] = ['applause', 'tada'];

function preferPlaybackSession(): void {
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
  if (audioSession) audioSession.type = 'playback';
}

function createBuffer(context: AudioContext, id: SoundId): AudioBuffer {
  const samples = renderSound(id, context.sampleRate);
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.getChannelData(0).set(samples);
  return buffer;
}

function createOutput(createContext: () => AudioContext): AudioOutput {
  preferPlaybackSession();
  const context = createContext();
  const master = context.createGain();
  master.connect(context.destination);
  const buffers = new Map<SoundId, AudioBuffer>();
  const bufferOf = (id: SoundId) => {
    const buffer = buffers.get(id) ?? createBuffer(context, id);
    buffers.set(id, buffer);
    return buffer;
  };
  SOUND_IDS.filter((id) => !LONG_SOUNDS.includes(id)).forEach(bufferOf);
  LONG_SOUNDS.forEach((id) => setTimeout(() => bufferOf(id)));
  return { context, master, bufferOf };
}

/**
 * Creates the player of the app sounds. It is silent until the first `unlock`, which must come from a touch, click or
 * key, and it stays silent when audio is not available. Sounds can overlap.
 */
export function createSoundPlayer(createContext: () => AudioContext): SoundPlayer {
  let output: AudioOutput | null | undefined;
  let isMuted = false;
  let volume = DEFAULT_VOLUME;

  function applyGain(): void {
    if (output) output.master.gain.value = isMuted ? 0 : volume;
  }

  function openOutput(): void {
    try {
      output = createOutput(createContext);
      applyGain();
    } catch {
      output = null;
    }
  }

  return {
    unlock() {
      if (output === undefined) openOutput();
      const context = output?.context;
      if (context && context.state !== 'running' && context.state !== 'closed') {
        void context.resume().catch(() => undefined);
      }
    },
    play(id) {
      if (!output || isMuted) return;
      const source = output.context.createBufferSource();
      source.buffer = output.bufferOf(id);
      source.connect(output.master);
      source.start();
    },
    setMuted(muted) {
      isMuted = muted;
      applyGain();
    },
    setVolume(nextVolume) {
      volume = nextVolume;
      applyGain();
    },
  };
}
