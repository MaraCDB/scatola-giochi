import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, parse, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { AVATAR_IDS, BACKGROUND_IDS, BOARD_IDS, FIGURE_IDS, ITEM_IDS, PAWN_FIGURES, SHEET_IDS, SIGN_IDS } from '../../src/data/model.ts';
import { floodFromEdges } from './holes.ts';
import { alphaBounds, estimateBackground, keyMagenta, removeMagentaSpill, removeMagentaTint } from './keying.ts';
import { fromRgba, readRgba } from './sharp-io.ts';
import { isNearWhite, keyWhite } from './white-keying.ts';

const CUTOUT_SIZE = 512;
const CUTOUT_MARGIN_SHARE = 0.06;
const SHEET_CUTOUT_SIZE = 1000;
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };
const CUTOUT_WEBP = { quality: 90, smartSubsample: true };
const BACKGROUND_MAX_BYTES = 150_000;
const BACKGROUND_MAX_SIDE = 1600;
const BACKGROUND_MIN_QUALITY = 50;
const FIGURE_SIDE = 400;
const FIGURE_MAX_BYTES = 40_000;
const FIGURE_MIN_QUALITY = 50;
const A4_WIDTH = 1240;
const A4_HEIGHT = 1754;
const LINE_THRESHOLD = 160;
const MIN_MAGENTA_EXCESS = 100;
const WOOD_STOPS = [
  { level: 0, color: [30, 8, 0] },
  { level: 70, color: [85, 43, 13] },
  { level: 150, color: [134, 84, 41] },
  { level: 255, color: [167, 126, 82] },
];
const WOOD_GRAIN_BLUR = 3;
const WOOD_BASE_LEVEL = 58;
const WOOD_CONTRAST = 0.72;
const ORIGINAL_EXTENSIONS = ['.png', '.jpg', '.jpeg'];
const UNSUPPORTED_IMAGE_EXTENSIONS = ['.webp', '.gif', '.avif', '.bmp', '.tif', '.tiff', '.heic', '.heif', '.jfif', '.svg'];
const DEFAULT_SOURCE_FOLDER = join('..', '_materiale', 'lab', 'scatola-dei-giochi', 'sorgenti');
const OUTPUT_FOLDER = join('src', 'assets', 'art');

const ART_IDS = {
  item: ITEM_IDS,
  avatar: AVATAR_IDS,
  pawn: PAWN_FIGURES,
  background: BACKGROUND_IDS,
  sheet: SHEET_IDS,
  board: BOARD_IDS,
  figure: FIGURE_IDS,
  sign: SIGN_IDS,
};

type ArtKind = keyof typeof ART_IDS;
type Original = { kind: ArtKind; id: string; file: string };

/**
 * Cuts the subject out of a plain magenta or white background and centres it in a transparent square webp of `size` pixels with a
 * 6% margin.
 * A grey subject also loses every magenta tint that the background left on it.
 */
export async function prepareCutout(
  input: Buffer,
  key: 'magenta' | 'white',
  greySubject = false,
  size = CUTOUT_SIZE,
): Promise<Buffer> {
  const image = await readRgba(input);
  const { rgba, width, height } = image;
  const backdrop = estimateBackground(rgba, width, height);
  const [red, green, blue] = backdrop;
  const isExpectedBackdrop =
    key === 'magenta' ? Math.min(red, blue) - green >= MIN_MAGENTA_EXCESS : isNearWhite(red, green, blue);
  if (!isExpectedBackdrop) throw new Error(`Expected a ${key} backdrop, measured rgb(${red}, ${green}, ${blue}).`);
  if (key === 'magenta') {
    keyMagenta(rgba, backdrop);
    removeMagentaSpill(rgba, width, height);
  } else {
    keyWhite(rgba, width, height);
  }
  if (greySubject) removeMagentaTint(rgba);
  const bounds = alphaBounds(rgba, width, height);
  if (!bounds) throw new Error('No subject found: the whole image is background.');
  const margin = Math.ceil(size * CUTOUT_MARGIN_SHARE);
  const innerSize = size - 2 * margin;
  return fromRgba(image)
    .extract(bounds)
    .resize(innerSize, innerSize, { fit: 'contain', background: TRANSPARENT })
    .extend({ top: margin, bottom: margin, left: margin, right: margin, background: TRANSPARENT })
    .webp(CUTOUT_WEBP)
    .toBuffer();
}

function woodAt(level: number): number[] {
  const upper = WOOD_STOPS.findIndex((stop, index) => index > 0 && level <= stop.level);
  const from = WOOD_STOPS[upper - 1];
  const to = WOOD_STOPS[upper];
  const share = (level - from.level) / (to.level - from.level);
  return from.color.map((channel, index) => Math.round(channel + share * (to.color[index] - channel)));
}

const lightness = (rgba: Uint8Array, offset: number) =>
  0.2126 * rgba[offset] + 0.7152 * rgba[offset + 1] + 0.0722 * rgba[offset + 2];

function woodGrain(x: number, y: number): number {
  const bend = x + 14 * Math.sin(y / 70 + x / 160) + 5 * Math.sin(y / 23);
  return 11 * Math.sin(bend / 5.2) * Math.sin(bend / 17 + y / 190) + 6 * Math.sin(bend / 2.3 + y / 60);
}

async function prepareWoodPawn(silver: Buffer): Promise<Buffer> {
  const image = await readRgba(silver);
  const { rgba, width } = image;
  const soft = await sharp(silver).ensureAlpha().blur(WOOD_GRAIN_BLUR).raw().toBuffer();
  for (let offset = 0; offset < rgba.length; offset += 4) {
    const pixel = offset / 4;
    const shade = 0.45 * lightness(rgba, offset) + 0.55 * lightness(soft, offset);
    const level = WOOD_BASE_LEVEL + shade * WOOD_CONTRAST + woodGrain(pixel % width, Math.floor(pixel / width));
    rgba.set(woodAt(Math.min(255, Math.max(0, level))), offset);
  }
  return fromRgba(image).webp(CUTOUT_WEBP).toBuffer();
}

/**
 * Converts a scene to a webp of at most 150 KB, lowering the quality first and then the size.
 */
export async function prepareBackground(input: Buffer): Promise<Buffer> {
  let side = BACKGROUND_MAX_SIDE;
  let quality = 80;
  for (;;) {
    const output = await sharp(input)
      .resize(side, side, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
    if (output.length <= BACKGROUND_MAX_BYTES) return output;
    if (quality > BACKGROUND_MIN_QUALITY) quality -= 10;
    else side = Math.round(side * 0.8);
  }
}

/**
 * Trims the empty border of an already transparent drawing and fits it in 400x400, keeping its proportions and never
 * enlarging it, as a transparent webp of at most 40 KB.
 */
export async function prepareFigure(input: Buffer): Promise<Buffer> {
  const image = await readRgba(input);
  const bounds = alphaBounds(image.rgba, image.width, image.height);
  if (!bounds) throw new Error('No subject found: the whole image is transparent.');
  const trimmed = await fromRgba(image)
    .extract(bounds)
    .resize(FIGURE_SIDE, FIGURE_SIDE, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();
  for (let quality = CUTOUT_WEBP.quality; ; quality -= 10) {
    const output = await sharp(trimmed).webp({ ...CUTOUT_WEBP, quality }).toBuffer();
    if (output.length <= FIGURE_MAX_BYTES || quality <= FIGURE_MIN_QUALITY) return output;
  }
}

/**
 * Converts a drawing to pure black lines on an A4 portrait page. The white around the drawing becomes transparent, the
 * white enclosed by its lines stays opaque, so that its silhouette is a solid shape.
 */
export async function prepareLineArt(input: Buffer): Promise<Buffer> {
  const drawing = await sharp(input)
    .flatten({ background: '#ffffff' })
    .resize(A4_WIDTH, A4_HEIGHT, { fit: 'contain', background: '#ffffff' })
    .threshold(LINE_THRESHOLD)
    .png()
    .toBuffer();
  const page = await readRgba(drawing);
  const { rgba, width, height } = page;
  const outside = floodFromEdges(width, height, (pixel) => rgba[pixel * 4] === 255);
  outside.forEach((isOutside, pixel) => {
    if (isOutside) rgba.fill(0, pixel * 4, pixel * 4 + 4);
  });
  return fromRgba(page).webp({ lossless: true }).toBuffer();
}

function isArtKind(name: string): name is ArtKind {
  return Object.hasOwn(ART_IDS, name);
}

async function findOriginals(sourceFolder: string): Promise<Original[]> {
  const originals: Original[] = [];
  for (const entry of await readdir(sourceFolder, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const kind = entry.name;
    if (!isArtKind(kind)) {
      throw new Error(`Unknown kind "${kind}" in ${sourceFolder}. Expected: ${Object.keys(ART_IDS).join(', ')}.`);
    }
    const knownIds: readonly string[] = ART_IDS[kind];
    const foundIds = new Set<string>();
    for (const fileName of await readdir(join(sourceFolder, kind))) {
      const { name: id, ext } = parse(fileName);
      const extension = ext.toLowerCase();
      if (!ORIGINAL_EXTENSIONS.includes(extension)) {
        if (UNSUPPORTED_IMAGE_EXTENSIONS.includes(extension)) {
          console.warn(`Skipped ${join(sourceFolder, kind, fileName)}: save it as ${ORIGINAL_EXTENSIONS.join(', ')}.`);
        }
        continue;
      }
      if (!knownIds.includes(id)) throw new Error(`Unknown ${kind} id "${id}" (${fileName}). Expected: ${knownIds.join(', ')}.`);
      if (foundIds.has(id)) throw new Error(`Two originals for ${kind} "${id}": keep only one.`);
      foundIds.add(id);
      originals.push({ kind, id, file: join(sourceFolder, kind, fileName) });
    }
  }
  return originals;
}

async function prepareOriginal({ kind, id }: Original, input: Buffer): Promise<{ name: string; output: Buffer }[]> {
  if (kind !== 'pawn') return [{ name: id, output: await preparePicture(kind, id, input) }];
  const silver = await prepareCutout(input, 'magenta', true);
  return [
    { name: `silver-${id}`, output: silver },
    { name: `wood-${id}`, output: await prepareWoodPawn(silver) },
  ];
}

function preparePicture(kind: ArtKind, id: string, input: Buffer): Promise<Buffer> {
  if (kind === 'background' || kind === 'board') return prepareBackground(input);
  if (kind === 'sheet') {
    return id.startsWith('coloring-') ? prepareLineArt(input) : prepareCutout(input, 'magenta', false, SHEET_CUTOUT_SIZE);
  }
  if (kind === 'figure') return prepareFigure(input);
  return prepareCutout(input, id === 'rainbow' ? 'white' : 'magenta');
}

/**
 * Prepares every original found in `<sourceFolder>/<kind>/<id>.(png|jpg|jpeg)` and writes it to
 * `<outputFolder>/<kind>/<id>.webp`. A pawn gives two files, `silver-<id>.webp` and the wooden `wood-<id>.webp` made
 * from it. Nothing is written when a kind or an id is unknown, or when any original cannot be prepared.
 */
export async function prepareFolder(sourceFolder: string, outputFolder: string): Promise<{ file: string; bytes: number }[]> {
  const prepared: { file: string; output: Buffer }[] = [];
  for (const original of await findOriginals(sourceFolder)) {
    try {
      for (const { name, output } of await prepareOriginal(original, await readFile(original.file))) {
        prepared.push({ file: join(outputFolder, original.kind, `${name}.webp`), output });
      }
    } catch (cause) {
      throw new Error(`${original.file}: ${(cause as Error).message}`, { cause });
    }
  }
  for (const { file, output } of prepared) {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, output);
  }
  return prepared.map(({ file, output }) => ({ file, bytes: output.length }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const sourceFolder = resolve(process.argv[2] ?? DEFAULT_SOURCE_FOLDER);
  const written = await prepareFolder(sourceFolder, resolve(OUTPUT_FOLDER));
  for (const { file, bytes } of written) console.log(`Wrote ${file} (${(bytes / 1024).toFixed(1)} KB)`);
  if (!written.length) console.log(`No originals found in ${sourceFolder}`);
}
