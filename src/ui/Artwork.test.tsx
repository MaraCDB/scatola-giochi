import { render, screen } from '@testing-library/preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

  it.each([undefined, '/cat.webp'])('marks a silhouette with image %s', (url) => {
    artUrl.mockReturnValue(url);

    const picture = renderArtwork(<Artwork kind="item" id="cat" silhouette />);

    expect(picture.hasAttribute('data-silhouette')).toBe(true);
  });
});
