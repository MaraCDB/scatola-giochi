import { cleanup, fireEvent, render } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SpecialCard } from './SpecialCard';

const renderCard = (onClose = vi.fn()) => render(<SpecialCard special={{ kind: 'well' }} roll={3} onClose={onClose} />);

let time = 0;

describe('SpecialCard', () => {
  beforeEach(() => {
    time = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => time);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows the figure with its phrase on two lines, hidden from screen readers', () => {
    const { container } = renderCard();

    expect(container.querySelector('.special-sheet')!.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('img')!.getAttribute('src')).toContain('well');
    expect([...container.querySelectorAll('p > span')].map((line) => line.textContent)).toEqual([
      'Sei nel pozzo!',
      'Riposa un turno.',
    ]);
  });

  it('closes on a tap, but not on one made as it appears', () => {
    const onClose = vi.fn();
    const { container } = renderCard(onClose);
    const sheet = container.querySelector('.special-sheet')!;

    time += 200;
    fireEvent.click(sheet);
    expect(onClose).not.toHaveBeenCalled();
    time += 200;
    fireEvent.click(sheet);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
