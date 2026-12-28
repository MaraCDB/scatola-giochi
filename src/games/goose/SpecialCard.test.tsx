import { cleanup, fireEvent, render } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpecialCard } from './SpecialCard';

const renderCard = (onClose = vi.fn()) => render(<SpecialCard special={{ kind: 'well' }} roll={3} onClose={onClose} />);

describe('SpecialCard', () => {
  afterEach(cleanup);

  it('shows the figure with its phrase on two lines, hidden from screen readers', () => {
    const { container } = renderCard();

    expect(container.querySelector('.special-sheet')!.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('img')!.getAttribute('src')).toContain('well');
    expect([...container.querySelectorAll('p > span')].map((line) => line.textContent)).toEqual([
      'Sei nel pozzo!',
      'Riposa un turno.',
    ]);
  });

  it('closes on a tap', () => {
    const onClose = vi.fn();
    const { container } = renderCard(onClose);

    fireEvent.click(container.querySelector('.special-sheet')!);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
