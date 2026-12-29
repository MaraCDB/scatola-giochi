import { render } from '@testing-library/preact';
import { beforeEach, describe, expect, it } from 'vitest';
import { DevelopmentRibbon } from './DevelopmentRibbon';

const SENTENCE = 'Gioco in sviluppo! Se vuoi saperne di più o commissionarmene uno, vai su www.maramelchiori.it';

describe('DevelopmentRibbon', () => {
  let ribbon: Element;

  beforeEach(() => {
    ribbon = render(<DevelopmentRibbon />).container;
  });

  it('says once that the game is in development and repeats it only for the eyes', () => {
    const sentences = [...ribbon.querySelectorAll('p')];
    const read = sentences.filter((sentence) => !sentence.hasAttribute('aria-hidden'));

    expect(read).toHaveLength(1);
    expect(sentences.length).toBeGreaterThan(1);
    expect(sentences.every(({ textContent }) => textContent === SENTENCE)).toBe(true);
  });

  it('keeps the notice and the address when the invitation is left out', () => {
    ribbon.querySelectorAll('.development-invitation').forEach((invitation) => invitation.remove());

    expect(ribbon.querySelector('p')!.textContent).toBe('Gioco in sviluppo! www.maramelchiori.it');
  });

  it('offers nothing to tap, so that a child stays in the game', () => {
    expect(ribbon.querySelector('a, button, [tabindex]')).toBeNull();
  });
});
