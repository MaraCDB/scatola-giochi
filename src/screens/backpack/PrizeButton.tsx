import type { ComponentChildren } from 'preact';
import { TEXT } from '../../content/text.it';
import '../../ui/level-header.css';

type PrizeButtonProps = {
  label: string;
  pressed?: boolean;
  waiting?: boolean;
  level?: number;
  onPress(): void;
  children: ComponentChildren;
  badge?: ComponentChildren;
};

/**
 * A prize in the backpack or in the drawer, shown only as its picture and named `label` for screen readers. With
 * `level` it is still to be won: it shows that level instead of `badge` and ignores presses.
 */
export function PrizeButton({ label, pressed, waiting, level, onPress, children, badge }: PrizeButtonProps) {
  const isLocked = level !== undefined;

  return (
    <button
      type="button"
      class="prize"
      aria-label={isLocked ? TEXT.lockedPrize(label, level) : label}
      aria-pressed={pressed}
      data-waiting={waiting || undefined}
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
