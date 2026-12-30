import { render, screen } from '@testing-library/preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SHEET_IDS } from '../data/model';
import { Artwork } from './Artwork';

const artUrl = vi.hoisted(() => vi.fn<(kind: string, id: string) => string | undefined>());
vi.mock('./art-images', () => ({ artUrl }));

function renderArtwork(element: preact.JSX.Element) {
  return render(element).container.firstElementChild!;
}

describe('Artwork', () => {
  beforeEach(() => artUrl.mockReset());

  it('falls back to the draft drawing', () => {
    const drawing = renderArtwork(<Artwork kind="item" id="cat" />);

    expect(drawing.tagName).toBe('svg');
    expect(drawing.getAttribute('data-source')).toBe('draft');
  });

  it('falls back to a placeholder without a drawing', () => {
    const drawing = renderArtwork(<Artwork kind="item" id="hen" />);

    expect(drawing.getAttribute('data-source')).toBe('placeholder');
    expect(drawing.childElementCount).toBeGreaterThan(0);
  });

  it.each([...SHEET_IDS.map((id) => ['sheet', id] as const), ['sign', 'drawer'] as const])('has a draft drawing for the %s %s', (kind, id) => {
    const drawing = renderArtwork(<Artwork kind={kind} id={id} />);

    expect(drawing.getAttribute('data-source')).toBe('draft');
  });

  it('draws a background without an image', () => {
    const scene = renderArtwork(<Artwork kind="background" id="meadow" />);

    expect(scene.getAttribute('data-scene')).toBe('meadow');
  });

  it('is hidden from screen readers without a label', () => {
    const drawing = renderArtwork(<Artwork kind="item" id="cat" />);

    expect(drawing.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('is an image named by its label', () => {
    render(<Artwork kind="item" id="cat" label="Gatto" />);

    expect(screen.getByRole('img', { name: 'Gatto' }).getAttribute('aria-hidden')).toBeNull();
  });

  it('shows the image file when present', () => {
    artUrl.mockReturnValue('/cat.webp');

    render(<Artwork kind="item" id="cat" label="Gatto" />);

    expect(artUrl).toHaveBeenCalledWith('item', 'cat');
    expect(screen.getByRole('img', { name: 'Gatto' }).getAttribute('src')).toBe('/cat.webp');
  });

  it.each([
    { id: 'wood-cat', material: 'wood', figureKind: 'item', figure: 'cat' },
    { id: 'silver-rabbit', material: 'silver', figureKind: 'avatar', figure: 'rabbit' },
  ])('tints the picture of the figure for the pawn $id without a file', ({ id, material, figureKind, figure }) => {
    const pawn = renderArtwork(<Artwork kind="pawn" id={id} />);

    expect([pawn.getAttribute('data-kind'), pawn.getAttribute('data-material')]).toEqual(['pawn', material]);
    expect(pawn.firstElementChild!.getAttribute('data-kind')).toBe(figureKind);
    expect(artUrl).toHaveBeenLastCalledWith(figureKind, figure);
  });

  it('keeps the label and the silhouette of a pawn on its outer element', () => {
    render(<Artwork kind="pawn" id="wood-cow" label="Mucca" silhouette />);
    const pawn = screen.getByRole('img', { name: 'Mucca' });

    expect(pawn.hasAttribute('data-silhouette')).toBe(true);
    expect(pawn.firstElementChild!.hasAttribute('data-silhouette')).toBe(false);
    expect(pawn.firstElementChild!.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows a pawn file as it is, without tint', () => {
    artUrl.mockReturnValue('/silver-hen.webp');

    const pawn = renderArtwork(<Artwork kind="pawn" id="silver-hen" />);

    expect([pawn.tagName, pawn.getAttribute('data-kind'), pawn.getAttribute('data-material')]).toEqual(['IMG', 'pawn', null]);
  });

  it.each([undefined, '/cat.webp'])('marks a silhouette with image %s', (url) => {
    artUrl.mockReturnValue(url);

    const picture = renderArtwork(<Artwork kind="item" id="cat" silhouette />);

    expect(picture.hasAttribute('data-silhouette')).toBe(true);
  });
});
