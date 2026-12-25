import { render } from '@testing-library/preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BoxFrame } from './BoxFrame';

const artUrl = vi.hoisted(() => vi.fn<(kind: string, id: string) => string | undefined>());
vi.mock('./art-images', () => ({ artUrl }));

function renderBox() {
  return render(
    <BoxFrame boxStyle="cardboard" frame="rope" background="night">
      <p>content</p>
    </BoxFrame>,
  ).container.firstElementChild as HTMLElement;
}

describe('BoxFrame', () => {
  beforeEach(() => artUrl.mockReset());

  it('sets style, frame and background on the box', () => {
    const box = renderBox();

    expect(box.dataset).toMatchObject({ boxStyle: 'cardboard', frame: 'rope', background: 'night' });
    expect(box.hasAttribute('data-scene-image')).toBe(false);
    expect(box.textContent).toBe('content');
  });

  it('uses the background image when present', () => {
    artUrl.mockReturnValue('/night.webp');

    const box = renderBox();

    expect(artUrl).toHaveBeenCalledWith('background', 'night');
    expect(box.hasAttribute('data-scene-image')).toBe(true);
    expect(box.style.getPropertyValue('--scene')).toBe('url("/night.webp")');
  });
});
