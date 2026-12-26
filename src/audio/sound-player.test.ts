import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_VOLUME } from '../data/model';
import { makeFakeAudio } from '../test/fake-audio';
import { createSoundPlayer } from './sound-player';
import { SOUND_IDS } from './synth';

describe('createSoundPlayer', () => {
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, 'audioSession');
  });

  it('stays silent before the first touch', () => {
    const audio = makeFakeAudio();
    const player = createSoundPlayer(audio.createContext);

    player.play('die');
    expect(audio.createContext).not.toHaveBeenCalled();

    player.unlock();
    expect(audio.played).toHaveLength(0);
  });

  it('overlaps two sounds', () => {
    const audio = makeFakeAudio();
    const player = createSoundPlayer(audio.createContext);
    player.unlock();

    player.play('die');
    player.play('step');

    expect(audio.played).toHaveLength(2);
    expect(audio.played[0].length).toBeGreaterThan(audio.played[1].length);
  });

  it('renders each sound once, the long ones after the first touch', () => {
    vi.useFakeTimers();
    const audio = makeFakeAudio();
    const player = createSoundPlayer(audio.createContext);

    player.unlock();
    player.unlock();
    expect(audio.createBuffer).toHaveBeenCalledTimes(SOUND_IDS.length - 2);

    player.play('tada');
    vi.runAllTimers();
    player.play('applause');

    expect(audio.createContext).toHaveBeenCalledTimes(1);
    expect(audio.createBuffer).toHaveBeenCalledTimes(SOUND_IDS.length);
    expect(audio.played).toHaveLength(2);
  });

  it('plays nothing while muted', () => {
    const audio = makeFakeAudio();
    const player = createSoundPlayer(audio.createContext);
    player.setMuted(true);
    player.unlock();

    player.play('pop');
    expect(audio.played).toHaveLength(0);
    expect(audio.gain.value).toBe(0);

    player.setMuted(false);
    player.play('pop');
    expect(audio.played).toHaveLength(1);
    expect(audio.gain.value).toBe(DEFAULT_VOLUME);
  });

  it('follows the volume', () => {
    const audio = makeFakeAudio();
    const player = createSoundPlayer(audio.createContext);
    player.setVolume(0.2);
    player.unlock();
    expect(audio.gain.value).toBe(0.2);

    player.setVolume(0.9);
    expect(audio.gain.value).toBe(0.9);
  });

  it('keeps working when audio is not available', () => {
    const createContext = vi.fn((): AudioContext => {
      throw new Error('no audio');
    });
    const player = createSoundPlayer(createContext);

    expect(() => {
      player.unlock();
      player.unlock();
      player.play('open');
      player.setMuted(true);
      player.setVolume(1);
    }).not.toThrow();
    expect(createContext).toHaveBeenCalledTimes(1);
  });

  it('resumes a suspended or interrupted context and ignores a refusal', () => {
    for (const state of ['suspended', 'interrupted']) {
      const audio = makeFakeAudio(state);
      audio.resume.mockImplementation(() => Promise.reject(new Error('refused')));
      const player = createSoundPlayer(audio.createContext);

      player.unlock();
      player.unlock();

      expect(audio.resume, state).toHaveBeenCalledTimes(2);
    }
    const running = makeFakeAudio('running');
    createSoundPlayer(running.createContext).unlock();
    expect(running.resume).not.toHaveBeenCalled();
  });

  it('asks the iPhone for a playback audio session', () => {
    const audioSession = { type: 'auto' };
    Object.defineProperty(navigator, 'audioSession', { value: audioSession, configurable: true });

    createSoundPlayer(makeFakeAudio().createContext).unlock();

    expect(audioSession.type).toBe('playback');
  });
});
