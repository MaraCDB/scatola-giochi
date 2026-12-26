import { describe, expect, it } from 'vitest';
import { emptyAppData } from '../data/model';
import { makeProfiles } from '../test/render-app';
import { withDevStars } from './dev-stars';

const [anna] = makeProfiles('Anna');
const data = { ...emptyAppData(), profiles: [anna] };

describe('withDevStars', () => {
  it.each([
    ['?stars=0', 0],
    ['?stars=100', 100],
  ])('sets the stars of %s', (search, stars) => {
    expect(withDevStars(data, anna.id, search).profiles[0].stars).toBe(stars);
  });

  it.each(['', '?stars=', '?stars=-1', '?stars=2.5', '?stars=1e3', '?stars=abc', '?stars=99999999999999999999'])(
    'ignores "%s"',
    (search) => {
      expect(withDevStars(data, anna.id, search)).toBe(data);
    },
  );
});
