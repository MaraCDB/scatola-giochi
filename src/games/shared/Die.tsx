import { TEXT } from '../../content/text.it';
import './die.css';

const PIPS = [
  [[50, 50]],
  [[28, 28], [72, 72]],
  [[28, 28], [50, 50], [72, 72]],
  [[28, 28], [72, 28], [28, 72], [72, 72]],
  [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
];

type DieProps = { face: number; isUsable: boolean; isRolling: boolean; onRoll(): void };

/**
 * The die to tap. While it cannot be used it looks quiet and keeps the keyboard focus.
 */
export function Die({ face, isUsable, isRolling, onRoll }: DieProps) {
  return (
    <button
      type="button"
      class="die"
      aria-label={TEXT.rollDie}
      aria-disabled={!isUsable || undefined}
      data-face={face}
      data-rolling={isRolling ? true : undefined}
      onClick={() => onRoll()}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {PIPS[face - 1].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="10" />
        ))}
      </svg>
    </button>
  );
}
