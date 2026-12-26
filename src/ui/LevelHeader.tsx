import { TEXT } from '../content/text.it';
import { starProgress } from '../progress/levels';
import { Icon } from './Icon';
import './level-header.css';

const MAX_STARS_IN_ONE_ROW = 4;

/**
 * Level of a profile inside a shield and the stars of that level, filled when earned.
 */
export function LevelHeader({ stars }: { stars: number }) {
  const { level, earned, needed } = starProgress(stars);
  const rows = needed > MAX_STARS_IN_ONE_ROW ? 2 : 1;

  return (
    <div class="level-header" role="img" aria-label={TEXT.levelStatus(level, earned, needed)}>
      <span class="level-badge">{level}</span>
      <span class="level-stars" style={{ '--columns': needed / rows, '--rows': rows }}>
        {Array.from({ length: needed }, (_, index) => (
          <span key={index} class="level-star" data-filled={index < earned ? true : undefined}>
            <Icon name="star" />
          </span>
        ))}
      </span>
    </div>
  );
}
