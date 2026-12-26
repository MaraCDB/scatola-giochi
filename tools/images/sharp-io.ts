import sharp from 'sharp';

export interface RawImage {
  rgba: Uint8Array;
  width: number;
  height: number;
}

/**
 * Decodes an encoded image to raw RGBA.
 */
export async function readRgba(input: Buffer): Promise<RawImage> {
  const { data, info } = await sharp(input).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { rgba: new Uint8Array(data.buffer, data.byteOffset, data.length), width: info.width, height: info.height };
}

/**
 * Wraps raw RGBA data in a sharp pipeline.
 */
export function fromRgba(image: RawImage): sharp.Sharp {
  return sharp(image.rgba, { raw: { width: image.width, height: image.height, channels: 4 } });
}
