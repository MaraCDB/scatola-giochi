import { describe, expect, it, vi } from 'vitest';
import { requestFullscreen } from './device';

function createDocument(request?: () => Promise<void>): Document {
  return { documentElement: { requestFullscreen: request } } as unknown as Document;
}

describe('requestFullscreen', () => {
  it('requests fullscreen synchronously, before any await', () => {
    const request = vi.fn(() => Promise.resolve());

    void requestFullscreen(createDocument(request));

    expect(request).toHaveBeenCalledTimes(1);
  });

  it('resolves when the API is missing', async () => {
    await expect(requestFullscreen(createDocument())).resolves.toBeUndefined();
  });

  it('resolves when fullscreen is rejected', async () => {
    const request = () => Promise.reject(new Error('denied'));

    await expect(requestFullscreen(createDocument(request))).resolves.toBeUndefined();
  });

  it('resolves when fullscreen throws synchronously', async () => {
    const request = () => {
      throw new Error('boom');
    };

    await expect(requestFullscreen(createDocument(request))).resolves.toBeUndefined();
  });
});
