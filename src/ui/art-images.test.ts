import { describe, expect, it } from 'vitest';
import { AVATAR_IDS, BACKGROUND_IDS, BOARD_IDS, FIGURE_IDS, ITEM_IDS, PAWN_IDS } from '../data/model';
import { artUrl } from './art-images';

describe('artUrl', () => {
  it.each(ITEM_IDS)('has a picture for the item %s', (id) => {
    expect(artUrl('item', id)).toBeTruthy();
  });

  it.each(AVATAR_IDS)('has a picture for the avatar %s', (id) => {
    expect(artUrl('avatar', id)).toBeTruthy();
  });

  it.each(BACKGROUND_IDS.filter((id) => id !== 'plain'))('has a picture for the background %s', (id) => {
    expect(artUrl('background', id)).toBeTruthy();
  });

  it.each(PAWN_IDS)('has a picture for the pawn %s', (id) => {
    expect(artUrl('pawn', id)).toBeTruthy();
  });

  it.each(BOARD_IDS)('has a picture for the board %s', (id) => {
    expect(artUrl('board', id)).toBeTruthy();
  });

  it.each(FIGURE_IDS)('has a picture for the figure %s', (id) => {
    expect(artUrl('figure', id)).toBeTruthy();
  });

  it('has no picture for an unknown id', () => {
    expect(artUrl('item', 'unknown')).toBeUndefined();
  });
});
