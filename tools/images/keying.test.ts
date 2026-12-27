import { describe, expect, it } from 'vitest';
import { alphaBounds, estimateBackground, keyMagenta, magentaAlpha, removeMagentaSpill, removeMagentaTint } from './keying.ts';

describe('magentaAlpha', () => {
  it('is transparent on magenta and near magenta', () => {
    expect(magentaAlpha(255, 0, 255)).toBe(0);
    expect(magentaAlpha(240, 10, 235)).toBe(0);
  });

  it('is opaque far from magenta', () => {
    expect(magentaAlpha(255, 255, 255)).toBe(255);
    expect(magentaAlpha(60, 40, 60)).toBe(255);
  });

  it('is partial halfway between the thresholds', () => {
    const alpha = magentaAlpha(155, 0, 255);
    expect(alpha).toBeGreaterThan(0);
    expect(alpha).toBeLessThan(255);
  });
});

describe('keyMagenta', () => {
  it('writes alpha and removes the background colour from semi-transparent pixels', () => {
    const rgba = new Uint8Array([180, 30, 200, 255, 255, 0, 255, 255, 10, 200, 10, 255]);
    keyMagenta(rgba);
    expect(rgba[3]).toBeGreaterThan(0);
    expect(rgba[3]).toBeLessThan(255);
    expect(rgba[0]).toBeLessThan(180);
    expect(rgba[2]).toBeLessThan(200);
    expect(rgba[7]).toBe(0);
    expect(Array.from(rgba.slice(8))).toEqual([10, 200, 10, 255]);
  });
});

describe('alphaBounds', () => {
  it('finds the opaque rectangle', () => {
    const width = 10;
    const rgba = new Uint8Array(width * 10 * 4);
    for (let y = 5; y < 7; y++) {
      for (let x = 4; x < 7; x++) rgba[(y * width + x) * 4 + 3] = 255;
    }
    expect(alphaBounds(rgba, width, 10)).toEqual({ left: 4, top: 5, width: 3, height: 2 });
  });

  it('returns null for an empty image', () => {
    expect(alphaBounds(new Uint8Array(10 * 10 * 4), 10, 10)).toBeNull();
  });
});

describe('estimateBackground', () => {
  it('returns the median colour of the border ignoring a subject touching the edge', () => {
    const width = 6;
    const rgba = new Uint8Array(width * width * 4);
    for (let pixel = 0; pixel < width * width; pixel++) rgba.set([227, 26, 194, 255], pixel * 4);
    rgba.set([10, 10, 10, 255], 0);
    rgba.set([10, 10, 10, 255], 4);
    expect(estimateBackground(rgba, width, width)).toEqual([227, 26, 194]);
  });
});

describe('keyMagenta with an estimated background', () => {
  it('keys the background transparent and keeps an orange subject opaque', () => {
    const rgba = new Uint8Array([221, 35, 180, 255, 205, 115, 55, 255]);
    keyMagenta(rgba, [221, 35, 180]);
    expect(rgba[3]).toBe(0);
    expect(rgba[7]).toBe(255);
  });
});

describe('removeMagentaSpill', () => {
  it('removes the magenta rim next to transparent pixels and softens it', () => {
    const rgba = new Uint8Array([255, 0, 255, 0, 150, 20, 140, 255, 240, 170, 160, 255]);
    removeMagentaSpill(rgba, 3, 1);
    expect(Array.from(rgba.slice(4, 8))).toEqual([30, 20, 20, 135]);
    expect(Array.from(rgba.slice(8))).toEqual([240, 170, 160, 255]);
  });

  it('leaves purple far from the transparent area untouched', () => {
    const rgba = new Uint8Array(12 * 4).fill(255);
    rgba.set([255, 0, 255, 0], 0);
    rgba.set([150, 20, 140, 255], 10 * 4);
    removeMagentaSpill(rgba, 12, 1);
    expect(Array.from(rgba.slice(40, 44))).toEqual([150, 20, 140, 255]);
  });
});

describe('removeMagentaTint', () => {
  it('turns a magenta tint grey wherever it is, without touching the alpha', () => {
    const rgba = new Uint8Array([200, 20, 180, 255, 130, 120, 125, 128]);
    removeMagentaTint(rgba);
    expect([...rgba]).toEqual([40, 20, 20, 255, 125, 120, 120, 128]);
  });

  it('leaves grey, warm and cool colours as they are', () => {
    const colours = [128, 128, 128, 255, 222, 156, 24, 255, 40, 90, 200, 255];
    const rgba = new Uint8Array(colours);
    removeMagentaTint(rgba);
    expect([...rgba]).toEqual(colours);
  });
});
