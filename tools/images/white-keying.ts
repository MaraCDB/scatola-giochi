import { floodFromEdges } from './holes.ts';

const WHITE_MIN_CHANNEL = 228;
const WHITE_MAX_CHROMA = 24;
const EDGE_BAND_PX = 2;
const CLEAR_DARKNESS = 24;
const OPAQUE_DARKNESS = 110;
const MIN_UNMIX_COVERAGE = 0.5;
const WHITE = 255;

/**
 * Indexes of the pixels sharing a side with `pixel`.
 */
export const neighboursOf = (pixel: number, width: number, height: number): number[] => {
  const x = pixel % width;
  const neighbours: number[] = [];
  if (x > 0) neighbours.push(pixel - 1);
  if (x < width - 1) neighbours.push(pixel + 1);
  if (pixel >= width) neighbours.push(pixel - width);
  if (pixel < width * (height - 1)) neighbours.push(pixel + width);
  return neighbours;
};

/**
 * Alpha (0-255) of an edge pixel from its darkness, 255 minus its lowest channel.
 */
export function whiteEdgeAlpha(r: number, g: number, b: number): number {
  const darkness = WHITE - Math.min(r, g, b);
  if (darkness <= CLEAR_DARKNESS) return 0;
  if (darkness >= OPAQUE_DARKNESS) return 255;
  return Math.round(((darkness - CLEAR_DARKNESS) / (OPAQUE_DARKNESS - CLEAR_DARKNESS)) * 255);
}

/**
 * Whether a colour is light and unsaturated enough to belong to a white background.
 */
export function isNearWhite(red: number, green: number, blue: number): boolean {
  const lowest = Math.min(red, green, blue);
  return lowest >= WHITE_MIN_CHANNEL && Math.max(red, green, blue) - lowest <= WHITE_MAX_CHROMA;
}

/**
 * Makes the white background of an RGBA buffer transparent: floods from the image border through near-white,
 * low-saturation pixels, then gives the pixels within a narrow band of the flood a soft alpha with the white removed.
 * The band stops at the first fully opaque pixel, so white areas enclosed by an outline stay opaque.
 */
export function keyWhite(rgba: Uint8Array, width: number, height: number): void {
  const background = floodFromEdges(width, height, (pixel) =>
    isNearWhite(rgba[pixel * 4], rgba[pixel * 4 + 1], rgba[pixel * 4 + 2]),
  );
  const edgeAlpha = new Int16Array(width * height).fill(-1);
  let frontier: number[] = [];
  background.forEach((isBackground, pixel) => {
    if (isBackground) frontier.push(pixel);
  });
  for (let distance = 1; distance <= EDGE_BAND_PX; distance++) {
    const next: number[] = [];
    for (const pixel of frontier) {
      for (const neighbour of neighboursOf(pixel, width, height)) {
        if (background[neighbour] || edgeAlpha[neighbour] >= 0) continue;
        const offset = neighbour * 4;
        edgeAlpha[neighbour] = whiteEdgeAlpha(rgba[offset], rgba[offset + 1], rgba[offset + 2]);
        if (edgeAlpha[neighbour] < 255) next.push(neighbour);
      }
    }
    frontier = next;
  }
  for (let pixel = 0; pixel < width * height; pixel++) {
    const offset = pixel * 4;
    if (background[pixel]) {
      rgba[offset + 3] = 0;
      continue;
    }
    const alpha = edgeAlpha[pixel] < 0 ? 255 : edgeAlpha[pixel];
    if (alpha > 0 && alpha < 255) {
      const coverage = Math.max(alpha / 255, MIN_UNMIX_COVERAGE);
      for (let channel = 0; channel < 3; channel++) {
        const unmixed = (rgba[offset + channel] - (1 - coverage) * WHITE) / coverage;
        rgba[offset + channel] = Math.max(0, Math.min(255, Math.round(unmixed)));
      }
    }
    rgba[offset + 3] = alpha;
  }
}
