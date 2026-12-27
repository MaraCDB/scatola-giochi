import { neighboursOf } from './white-keying.ts';

const CLEAR_DISTANCE = 60;
const OPAQUE_DISTANCE = 140;
const DEFAULT_ALPHA_THRESHOLD = 16;
const MIN_UNMIX_COVERAGE = 0.5;
const SPILL_BAND_PX = 8;

export type Rgb = readonly [number, number, number];
export interface Box { left: number; top: number; width: number; height: number }

/**
 * Alpha (0-255) of a pixel keyed against the magenta (255, 0, 255) background.
 */
export function magentaAlpha(r: number, g: number, b: number): number {
  const distance = Math.hypot(255 - r, g, 255 - b);
  if (distance <= CLEAR_DISTANCE) return 0;
  if (distance >= OPAQUE_DISTANCE) return 255;
  return Math.round(((distance - CLEAR_DISTANCE) / (OPAQUE_DISTANCE - CLEAR_DISTANCE)) * 255);
}

/**
 * Median colour of the border pixels: the generated backgrounds are magenta-ish but differ from image to image.
 */
export function estimateBackground(rgba: Uint8Array, width: number, height: number): Rgb {
  const channels: number[][] = [[], [], []];
  const addPixel = (x: number, y: number) => {
    for (let channel = 0; channel < 3; channel++) channels[channel].push(rgba[(y * width + x) * 4 + channel]);
  };
  for (let x = 0; x < width; x++) {
    addPixel(x, 0);
    addPixel(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    addPixel(0, y);
    addPixel(width - 1, y);
  }
  const [r, g, b] = channels.map((values) => values.sort((a, c) => a - c)[values.length >> 1]);
  return [r, g, b];
}

/**
 * Replaces the alpha channel of an RGBA buffer with the magenta key and removes the background colour from semi-transparent pixels.
 * The background argument is the actual background colour: pixels are rescaled so that it maps exactly to (255, 0, 255) before keying.
 */
export function keyMagenta(rgba: Uint8Array, background: Rgb = [255, 0, 255]): void {
  const [backgroundRed, backgroundGreen, backgroundBlue] = background;
  for (let offset = 0; offset < rgba.length; offset += 4) {
    const alpha = magentaAlpha(
      Math.min(255, (rgba[offset] * 255) / backgroundRed),
      Math.max(0, rgba[offset + 1] - backgroundGreen),
      Math.min(255, (rgba[offset + 2] * 255) / backgroundBlue),
    );
    if (alpha > 0 && alpha < 255) {
      const coverage = alpha / 255;
      for (let channel = 0; channel < 3; channel++) {
        const mixed = rgba[offset + channel] - (1 - coverage) * background[channel];
        rgba[offset + channel] = Math.max(0, Math.min(255, Math.round(mixed / Math.max(coverage, MIN_UNMIX_COVERAGE))));
      }
    }
    rgba[offset + 3] = alpha;
  }
}

/**
 * Removes the magenta rim left on the outline by antialiasing and JPEG blur: within a narrow band along the transparent
 * area, the excess of red and blue over green is subtracted from the colour and from the alpha.
 */
export function removeMagentaSpill(rgba: Uint8Array, width: number, height: number): void {
  const reached = new Uint8Array(width * height);
  let frontier: number[] = [];
  for (let pixel = 0; pixel < width * height; pixel++) {
    if (rgba[pixel * 4 + 3] > 0) continue;
    reached[pixel] = 1;
    frontier.push(pixel);
  }
  for (let distance = 1; distance <= SPILL_BAND_PX; distance++) {
    const next: number[] = [];
    for (const pixel of frontier) {
      for (const neighbour of neighboursOf(pixel, width, height)) {
        if (reached[neighbour]) continue;
        reached[neighbour] = 1;
        next.push(neighbour);
        const offset = neighbour * 4;
        const spill = Math.min(rgba[offset], rgba[offset + 2]) - rgba[offset + 1];
        if (spill <= 0) continue;
        rgba[offset] -= spill;
        rgba[offset + 2] -= spill;
        rgba[offset + 3] = Math.min(rgba[offset + 3], 255 - spill);
      }
    }
    frontier = next;
  }
}

/**
 * Turns grey every magenta tint left anywhere on a subject that has no magenta of its own, such as bare metal: the
 * excess of red and blue over green is subtracted from the colour. The alpha stays as it is.
 */
export function removeMagentaTint(rgba: Uint8Array): void {
  for (let offset = 0; offset < rgba.length; offset += 4) {
    const tint = Math.min(rgba[offset], rgba[offset + 2]) - rgba[offset + 1];
    if (tint <= 0) continue;
    rgba[offset] -= tint;
    rgba[offset + 2] -= tint;
  }
}

/**
 * Bounding box of the pixels whose alpha is above the threshold, or null when there are none.
 */
export function alphaBounds(
  rgba: Uint8Array,
  width: number,
  height: number,
  threshold = DEFAULT_ALPHA_THRESHOLD,
): Box | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] <= threshold) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      maxY = y;
    }
  }
  return maxX < 0 ? null : { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}
