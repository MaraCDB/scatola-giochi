import type { ComponentChildren, Ref } from 'preact';
import './styles/base.css';

type ChildButtonProps = {
  label: string;
  onPress(): void;
  disabled?: boolean;
  unavailable?: boolean;
  pressed?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
  class?: string;
  children: ComponentChildren;
};

/**
 * Large button for children. `label` is its name for screen readers.
 * `unavailable` dims it and ignores presses like `disabled`, but it keeps the keyboard focus.
 */
export function ChildButton({
  label,
  onPress,
  disabled,
  unavailable,
  pressed,
  buttonRef,
  class: extraClass,
  children,
}: ChildButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      class={extraClass ? `child-button ${extraClass}` : 'child-button'}
      aria-label={label}
      aria-pressed={pressed}
      aria-disabled={unavailable || undefined}
      disabled={disabled}
      onClick={() => {
        if (!unavailable) onPress();
      }}
    >
      {children}
    </button>
  );
}
