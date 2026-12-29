import type { ComponentChildren } from 'preact';
import './styles/base.css';

type ChildButtonProps = {
  label: string;
  onPress(): void;
  unavailable?: boolean;
  pressed?: boolean;
  class?: string;
  children: ComponentChildren;
};

/**
 * Large button for children. `label` is its name for screen readers.
 * `unavailable` dims it and ignores presses, but it keeps the keyboard focus.
 */
export function ChildButton({ label, onPress, unavailable, pressed, class: extraClass, children }: ChildButtonProps) {
  return (
    <button
      type="button"
      class={extraClass ? `child-button ${extraClass}` : 'child-button'}
      aria-label={label}
      aria-pressed={pressed}
      aria-disabled={unavailable || undefined}
      onClick={() => {
        if (!unavailable) onPress();
      }}
    >
      {children}
    </button>
  );
}
