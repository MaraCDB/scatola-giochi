import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { BACKGROUND_NAMES, FRAME_NAMES } from '../content/text.it';
import { StylePreview } from './StylePreview';

function boxes(container: Element) {
  return [...container.querySelectorAll<HTMLElement>('.box')];
}

describe('StylePreview', () => {
  it('shows one box per style with four items and two empty slots', () => {
    const { container } = render(<StylePreview />);

    expect(boxes(container).map((box) => box.dataset.boxStyle)).toEqual(['tin', 'cardboard', 'print']);
    for (const box of boxes(container)) {
      expect(box.querySelectorAll('.slot')).toHaveLength(6);
      expect(box.querySelectorAll('.slot > [data-kind="item"]')).toHaveLength(4);
    }
  });

  it('applies the chosen frame and background to every box', async () => {
    const { container } = render(<StylePreview />);

    await fireEvent.click(screen.getByRole('button', { name: FRAME_NAMES.dots }));
    await fireEvent.click(screen.getByRole('button', { name: BACKGROUND_NAMES.night }));

    await vi.waitFor(() => {
      for (const box of boxes(container)) {
        expect(box.dataset).toMatchObject({ frame: 'dots', background: 'night' });
      }
    });
  });
});
