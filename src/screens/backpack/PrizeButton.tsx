import type { ComponentChildren } from 'preact';
import { TEXT } from '../../content/text.it';
import '../../ui/level-header.css';

type PrizeButtonProps = {
  label: string;
  inUse?: boolean;
  level?: number;
  onPress(): void;
  children: ComponentChildren;
  badge?: ComponentChildren;
};

/**
 * A prize on the shelf of the backpack, shown only as its picture and named `label` for screen readers. With `level`
 * it is still to be won: it shows that level instead of `badge` and ignores presses.
 */
export function PrizeButton({ label, inUse, level, onPress, children, badge }: PrizeButtonProps) {
  const isLocked = level !== undefined;

  return (
    <button
      type="button"
      class="prize"
      aria-label={isLocked ? TEXT.lockedPrize(label, level) : label}
      aria-pressed={inUse}
      aria-disabled={isLocked || undefined}
      onClick={() => {
        if (!isLocked) onPress();
      }}
    >
      {children}
      {isLocked ? <span class="level-badge prize-level">{level}</span> : badge}
    </button>
  );
}
