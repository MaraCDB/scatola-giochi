import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOARD_DRAWING } from '../../src/content/farm-boards.ts';
import { GOOSE_DRAWING } from '../../src/content/goose-boards.ts';
import { BOARD_IDS, FIGURE_IDS } from '../../src/data/model.ts';
import { alphaBounds } from './keying.ts';
import { prepareBackground, prepareCutout, prepareFolder, prepareLineArt } from './prepare-art.ts';
import { readRgba } from './sharp-io.ts';

const MAGENTA = '#ff00ff';
const BOARD_FOLDER = join('src', 'assets', 'art', 'board');
const SCENE_FILE = 'farm-end.webp';
const FIGURE_FOLDER = join('src', 'assets', 'art', 'figure');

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

describe('board pictures', () => {
  it('weigh at most 150 KB and, where a path is drawn on them, have the size of the drawing', async () => {
    const files = (await readdir(BOARD_FOLDER)).filter((file) => file.endsWith('.webp'));
    expect(files.sort()).toEqual(BOARD_IDS.map((id) => `${id}.webp`).sort());
    for (const file of files) {
      const picture = await readFile(join(BOARD_FOLDER, file));
      expect(picture.length).toBeLessThanOrEqual(150_000);
      if (file === SCENE_FILE) continue;
      const { width, height } = await sharp(picture).metadata();
      const drawing = file === 'goose-farm.webp' ? GOOSE_DRAWING : BOARD_DRAWING;
      expect({ file, width, height }).toEqual({ file, ...drawing });
    }
  });
});

describe('figure pictures', () => {
  it.each(FIGURE_IDS)('has a transparent %s of at most 40 KB', async (id) => {
    const picture = await readFile(join(FIGURE_FOLDER, `${id}.webp`));
    const { rgba } = await readRgba(picture);
    expect(rgba.some((value, offset) => offset % 4 === 3 && value === 0)).toBe(true);
    expect(picture.length).toBeLessThanOrEqual(40_000);
  });
});

describe('prepareLineArt', () => {
  it('keeps coloring lines black on a transparent page', async () => {
    const image = await readRgba(await prepareLineArt(await subjectOn('#dddddd', '#444444')));
    expect([image.width, image.height]).toEqual([1240, 1754]);
    expect([alphaAt(image, 0, 0), alphaAt(image, 1239, 877), alphaAt(image, 279, 899)]).toEqual([0, 0, 255]);
    const colours = new Set<number>();
    const alphas = new Set<number>();
    image.rgba.forEach((value, index) => (index % 4 === 3 ? alphas : colours).add(value));
    expect([...colours]).toEqual([0]);
    expect([...alphas].sort((a, b) => a - b)).toEqual([0, 255]);
  });

  it('keeps the white enclosed by the lines', async () => {
    const outlined = await sharp(await subjectOn('#ffffff', '#000000'))
      .composite([{ input: block(60, 160, '#ffffff'), left: 60, top: 80 }])
      .png()
      .toBuffer();
    const image = await readRgba(await prepareLineArt(outlined));
    const colourAt = (x: number, y: number) => [...image.rgba.subarray((y * image.width + x) * 4, (y * image.width + x) * 4 + 4)];

    expect([image.width, image.height]).toEqual([1240, 1754]);
    expect([alphaAt(image, 0, 0), alphaAt(image, 60, 908), alphaAt(image, 700, 908)]).toEqual([0, 0, 0]);
    expect(colourAt(155, 908)).toEqual([0, 0, 0, 255]);
    expect(colourAt(279, 908)).toEqual([255, 255, 255, 255]);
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

  it('writes a silver and a wooden picture', async () => {
    await mkdir(join(source, 'pawn'), { recursive: true });
    await writeFile(join(source, 'pawn', 'hen.jpeg'), await subjectOn(MAGENTA, '#b0b4b8'));

    const written = await prepareFolder(source, output);

    expect(written.map(({ file }) => file)).toEqual(
      ['silver-hen', 'wood-hen'].map((id) => join(output, 'pawn', `${id}.webp`)),
    );
    const silver = await readOutput('pawn', 'silver-hen');
    const wood = await readOutput('pawn', 'wood-hen');
    const centre = (256 * 512 + 256) * 4;
    const [red, green, blue] = wood.rgba.slice(centre, centre + 3);
    expect(red - green).toBeGreaterThan(20);
    expect(green - blue).toBeGreaterThan(20);
    expect(Math.abs(silver.rgba[centre] - silver.rgba[centre + 2])).toBeLessThan(20);
    const grain = new Set(Array.from({ length: 60 }, (_, step) => wood.rgba[centre + step * 4]));
    expect(Math.max(...grain) - Math.min(...grain)).toBeGreaterThan(5);
    expect([alphaAt(wood, 0, 0), alphaAt(wood, 256, 256)]).toEqual([0, 255]);
  });

  it('removes the magenta left inside a pawn and keeps it inside another picture', async () => {
    const metal = await sharp(await subjectOn(MAGENTA, '#808488'))
      .composite([{ input: block(20, 20, '#a02890'), left: 80, top: 150 }])
      .png()
      .toBuffer();
    for (const kind of ['pawn', 'item']) {
      await mkdir(join(source, kind), { recursive: true });
      await writeFile(join(source, kind, 'hen.png'), metal);
    }

    await prepareFolder(source, output);

    const centre = (256 * 512 + 256) * 4;
    const tintOf = async (kind: string, id: string) => {
      const [red, green, blue] = (await readOutput(kind, id)).rgba.slice(centre, centre + 3);
      return Math.min(red, blue) - green;
    };
    expect(await tintOf('pawn', 'silver-hen')).toBeLessThan(20);
    expect(await tintOf('item', 'hen')).toBeGreaterThan(80);
  });

  it.each([
    ['items', 'cat.png', 'Unknown kind "items"'],
    ['item', 'unicorn.png', 'Unknown item id "unicorn"'],
    ['pawn', 'silver-cat.png', 'Unknown pawn id "silver-cat"'],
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

  it('trims a figure and fits it in 400x400 without ever enlarging it', async () => {
    const figure = (width: number, height: number) =>
      sharp({ create: { width: width + 40, height: height + 40, channels: 4, background: '#00000000' } })
        .composite([{ input: block(width, height, '#3a2018'), left: 20, top: 20 }])
        .png()
        .toBuffer();
    await mkdir(join(source, 'figure'), { recursive: true });
    await writeFile(join(source, 'figure', 'coop.png'), await figure(600, 500));
    await writeFile(join(source, 'figure', 'well.png'), await figure(100, 120));

    await prepareFolder(source, output);

    const coop = await readOutput('figure', 'coop');
    expect([coop.width, coop.height]).toEqual([400, 333]);
    const well = await readOutput('figure', 'well');
    expect([well.width, well.height]).toEqual([100, 120]);
  });

  it('cuts a sign out of the magenta', async () => {
    await addOriginal('sign', 'backpack.png');

    await prepareFolder(source, output);

    const sign = await readOutput('sign', 'backpack');
    expect([sign.width, sign.height, alphaAt(sign, 0, 0), alphaAt(sign, 256, 256)]).toEqual([512, 512, 0, 255]);
  });

  it('keeps the colours of the other sheets', async () => {
    await addOriginal('sheet', 'recipe-1.png');

    await prepareFolder(source, output);

    const sheet = await readOutput('sheet', 'recipe-1');
    expect([sheet.width, sheet.height, alphaAt(sheet, 0, 0), alphaAt(sheet, 500, 500)]).toEqual([1000, 1000, 0, 255]);
    const bounds = alphaBounds(sheet.rgba, sheet.width, sheet.height, 0)!;
    expect([bounds.top, bounds.height]).toEqual([60, 880]);
    const centre = (500 * 1000 + 500) * 4;
    [0x3a, 0x20, 0x18].forEach((channel, index) => {
      expect(Math.abs(sheet.rgba[centre + index] - channel)).toBeLessThanOrEqual(4);
    });
  });

  it('chooses the preparation from the kind and the id', async () => {
    await addOriginal('item', 'cat.png');
    await addOriginal('item', 'rainbow.png', '#ffffff');
    await addOriginal('avatar', 'cow.png');
    await addOriginal('background', 'meadow.png');
    await addOriginal('sheet', 'coloring-1.png', '#ffffff');
    await addOriginal('board', 'farm-small.png');
    await prepareFolder(source, output);
    for (const [kind, id] of [['item', 'cat'], ['item', 'rainbow'], ['avatar', 'cow']]) {
      const cutout = await readOutput(kind, id);
      expect([cutout.width, cutout.height, alphaAt(cutout, 0, 0), alphaAt(cutout, 256, 256)]).toEqual([512, 512, 0, 255]);
    }
    const scene = await readOutput('background', 'meadow');
    expect([scene.width, scene.height, alphaAt(scene, 0, 0)]).toEqual([400, 300, 255]);
    const board = await readOutput('board', 'farm-small');
    expect([board.width, board.height, alphaAt(board, 0, 0)]).toEqual([400, 300, 255]);
    const sheet = await readOutput('sheet', 'coloring-1');
    expect([sheet.width, sheet.height, alphaAt(sheet, 0, 0)]).toEqual([1240, 1754, 0]);
  }, 30_000);
});
