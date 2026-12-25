import type { ComponentChildren } from 'preact';
import './styles/base.css';

type ChildButtonProps = { label: string; onPress(): void; disabled?: boolean; children: ComponentChildren };

/**
 * Large button for children. `label` is its name for screen readers.
 */
export function ChildButton({ label, onPress, disabled, children }: ChildButtonProps) {
  return (
    <button type="button" class="child-button" aria-label={label} disabled={disabled} onClick={() => onPress()}>
      {children}
    </button>
  );
}
