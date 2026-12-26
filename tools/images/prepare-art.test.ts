import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { alphaBounds } from './keying.ts';
import { prepareBackground, prepareCutout, prepareFolder, prepareLineArt } from './prepare-art.ts';
import { readRgba } from './sharp-io.ts';

const MAGENTA = '#ff00ff';

function block(width: number, height: number, background: string) {
  return { create: { width, height, channels: 3 as const, background } };
}

function subjectOn(backdrop: string, colour = '#3a2018'): Promise<Buffer> {
  return sharp(block(400, 300, backdrop))
    .composite([{ input: block(100, 200, colour), left: 40, top: 60 }])
    .png()
    .toBuffer();
}

const alphaAt = (image: { rgba: Uint8Array; width: number }, x: number, y: number) =>
  image.rgba[(y * image.width + x) * 4 + 3];

describe('prepareCutout', () => {
  it('removes the magenta background', async () => {
    const image = await readRgba(await prepareCutout(await subjectOn(MAGENTA), 'magenta'));
    expect([image.width, image.height]).toEqual([512, 512]);
    expect(alphaAt(image, 0, 0)).toBe(0);
    expect(alphaAt(image, 100, 256)).toBe(0);
    expect(alphaAt(image, 256, 256)).toBe(255);
  });

  it('keeps the subject inside the margin', async () => {
    const { rgba, width, height } = await readRgba(await prepareCutout(await subjectOn(MAGENTA), 'magenta'));
    const bounds = alphaBounds(rgba, width, height, 0)!;
    expect(bounds.top).toBe(31);
    expect(bounds.height).toBe(450);
    expect(bounds.left).toBeGreaterThanOrEqual(31);
    expect(bounds.left + bounds.width).toBeLessThanOrEqual(481);
    expect(Math.abs(bounds.left + bounds.width / 2 - 256)).toBeLessThanOrEqual(2);
  });

  it('removes a white background with the white key', async () => {
    const image = await readRgba(await prepareCutout(await subjectOn('#ffffff'), 'white'));
    expect(alphaAt(image, 100, 256)).toBe(0);
    expect(alphaAt(image, 256, 256)).toBe(255);
  });

  it('rejects an image with no subject', async () => {
    const empty = await sharp(block(64, 64, MAGENTA)).png().toBuffer();
    await expect(prepareCutout(empty, 'magenta')).rejects.toThrow('No subject found');
  });
});

describe('prepareBackground', () => {
  it('keeps backgrounds under 150 KB', async () => {
    const noise = await sharp(randomBytes(1200 * 900 * 3), { raw: { width: 1200, height: 900, channels: 3 } })
      .png()
      .toBuffer();
    const output = await prepareBackground(noise);
    expect(output.length).toBeLessThanOrEqual(150_000);
    expect((await sharp(output).metadata()).format).toBe('webp');
  }, 30_000);
});

describe('prepareLineArt', () => {
  it('turns a drawing into black and white on an A4 page', async () => {
    const image = await readRgba(await prepareLineArt(await subjectOn('#dddddd', '#444444')));
    expect([image.width, image.height]).toEqual([1240, 1754]);
    const reds = new Set<number>();
    for (let offset = 0; offset < image.rgba.length; offset += 4) reds.add(image.rgba[offset]);
    expect([...reds].sort((a, b) => a - b)).toEqual([0, 255]);
  });
});

describe('prepareFolder', () => {
  let root: string;
  let source: string;
  let output: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'prepare-art-'));
    source = join(root, 'source');
    output = join(root, 'output');
  });

  afterEach(() => rm(root, { recursive: true, force: true }));

  async function addOriginal(kind: string, fileName: string) {
    await mkdir(join(source, kind), { recursive: true });
    await writeFile(join(source, kind, fileName), await subjectOn(MAGENTA));
  }

  it('prepares only the originals that are present and reports their size', async () => {
    await addOriginal('item', 'cat.jpeg');
    await writeFile(join(source, 'item', 'notes.txt'), 'ignored');
    const written = await prepareFolder(source, output);
    expect(written.map(({ file }) => file)).toEqual([join(output, 'item', 'cat.webp')]);
    expect(written[0].bytes).toBeGreaterThan(0);
    expect(await readdir(join(output, 'item'))).toEqual(['cat.webp']);
  });

  it.each([
    ['items', 'cat.png', 'Unknown kind "items"'],
    ['item', 'unicorn.png', 'Unknown item id "unicorn"'],
  ])('fails on %s/%s without writing anything', async (kind, fileName, message) => {
    await addOriginal('avatar', 'cat.png');
    await addOriginal(kind, fileName);
    await expect(prepareFolder(source, output)).rejects.toThrow(message);
    await expect(readdir(output)).rejects.toThrow();
  });

  it('fails when the same id has two originals', async () => {
    await addOriginal('item', 'cat.png');
    await addOriginal('item', 'cat.jpg');
    await expect(prepareFolder(source, output)).rejects.toThrow('Two originals');
  });
});
