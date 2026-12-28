import { act } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import type { Seat } from '../../data/model';
import { makeProfiles, renderWithStore, saveData } from '../../test/render-app';
import { SeatDisc } from './SeatDisc';

const [anna, bruno] = makeProfiles('anna', 'Bruno');
const seats: Seat[] = [
  { kind: 'profile', profileId: anna.id, avatar: anna.avatar, pawn: anna.pawn },
  { kind: 'profile', profileId: bruno.id, avatar: bruno.avatar, pawn: bruno.pawn },
  { kind: 'guest', avatar: 'cow', pawn: 'wood-cow' },
  { kind: 'bot', avatar: 'dragon', pawn: 'wood-dragon' },
];

function renderDiscs() {
  saveData({ profiles: [anna, bruno] });
  return renderWithStore(
    <>
      {seats.map((_, index) => (
        <SeatDisc key={index} seats={seats} index={index} />
      ))}
    </>,
  );
}

const letters = (container: Element) => [...container.querySelectorAll('.seat-disc text')];

describe('SeatDisc', () => {
  afterEach(() => localStorage.clear());

  it('draws each seat in its colour with its initial, black on the third', () => {
    const { container } = renderDiscs();
    const faces = [...container.querySelectorAll('.seat-disc circle:last-of-type')];

    expect(letters(container).map((letter) => letter.textContent)).toEqual(['A', 'B', 'O', 'R']);
    expect(faces.map((face) => face.getAttribute('fill'))).toEqual(['#e2472f', '#2b7fc4', '#ffc61a', '#3f9d4f']);
    expect(letters(container).map((letter) => letter.getAttribute('fill'))).toEqual(['#fff', '#fff', '#141414', '#fff']);
  });

  it('is decorative', () => {
    const { container } = renderDiscs();

    expect([...container.querySelectorAll('.seat-disc')].every((disc) => disc.getAttribute('aria-hidden') === 'true')).toBe(
      true,
    );
  });

  it('follows a new name of the profile', async () => {
    const { container, store } = renderDiscs();

    await act(() => {
      store.update((data) => ({ ...data, profiles: [{ ...anna, name: 'Zoe' }, bruno] }));
    });

    expect(letters(container)[0].textContent).toBe('Z');
  });
});
