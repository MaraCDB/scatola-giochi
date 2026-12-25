import { render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { ChildButton } from './ChildButton';

function renderButton(disabled = false) {
  const onPress = vi.fn();
  render(
    <ChildButton label="Indietro" onPress={onPress} disabled={disabled}>
      x
    </ChildButton>,
  );
  return { onPress, button: screen.getByRole('button', { name: 'Indietro' }) };
}

describe('ChildButton', () => {
  it('is a plain button named by its label that reports presses', () => {
    const { onPress, button } = renderButton();

    button.click();

    expect(button.getAttribute('type')).toBe('button');
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('does nothing when disabled', () => {
    const { onPress, button } = renderButton(true);

    button.click();

    expect(onPress).not.toHaveBeenCalled();
  });
});
