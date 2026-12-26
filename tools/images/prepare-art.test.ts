import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

  it.each([
    ['magenta', '#ffffff', 'rgb(255, 255, 255)'],
    ['magenta', '#000000', 'rgb(0, 0, 0)'],
    ['magenta', '#f0a0b4', 'rgb(240, 160, 180)'],
    ['white', MAGENTA, 'rgb(255, 0, 255)'],
  ] as const)('refuses for the %s key a %s backdrop', async (key, backdrop, measured) => {
    await expect(prepareCutout(await subjectOn(backdrop), key)).rejects.toThrow(
      `Expected a ${key} backdrop, measured ${measured}.`,
    );
  });

  it('accepts a magenta as far from pure as generators produce', async () => {
    const image = await readRgba(await prepareCutout(await subjectOn('#dd23b4'), 'magenta'));
    expect(alphaAt(image, 100, 256)).toBe(0);
    expect(alphaAt(image, 256, 256)).toBe(255);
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

  async function addOriginal(kind: string, fileName: string, backdrop = MAGENTA) {
    await mkdir(join(source, kind), { recursive: true });
    await writeFile(join(source, kind, fileName), await subjectOn(backdrop));
  }

  const readOutput = async (kind: string, id: string) =>
    readRgba(await readFile(join(output, kind, `${id}.webp`)));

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

  it('names the original that cannot be prepared and writes nothing', async () => {
    await addOriginal('avatar', 'cat.png');
    await addOriginal('item', 'die.png', '#ffffff');
    await expect(prepareFolder(source, output)).rejects.toThrow(
      `${join(source, 'item', 'die.png')}: Expected a magenta backdrop, measured rgb(255, 255, 255).`,
    );
    await expect(readdir(output)).rejects.toThrow();
  });

  it('warns about images with an unsupported extension', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await addOriginal('item', 'die.webp');
    await writeFile(join(source, 'item', 'notes.txt'), 'ignored');
    expect(await prepareFolder(source, output)).toEqual([]);
    expect(warn.mock.calls).toEqual([[expect.stringContaining(join(source, 'item', 'die.webp'))]]);
    warn.mockRestore();
  });

  it('chooses the preparation from the kind and the id', async () => {
    await addOriginal('item', 'cat.png');
    await addOriginal('item', 'rainbow.png', '#ffffff');
    await addOriginal('avatar', 'cow.png');
    await addOriginal('background', 'meadow.png');
    await addOriginal('sheet', 'coloring-1.png', '#ffffff');
    await prepareFolder(source, output);
    for (const [kind, id] of [['item', 'cat'], ['item', 'rainbow'], ['avatar', 'cow']]) {
      const cutout = await readOutput(kind, id);
      expect([cutout.width, cutout.height, alphaAt(cutout, 0, 0), alphaAt(cutout, 256, 256)]).toEqual([512, 512, 0, 255]);
    }
    const scene = await readOutput('background', 'meadow');
    expect([scene.width, scene.height, alphaAt(scene, 0, 0)]).toEqual([400, 300, 255]);
    const sheet = await readOutput('sheet', 'coloring-1');
    expect([sheet.width, sheet.height]).toEqual([1240, 1754]);
  });
});
