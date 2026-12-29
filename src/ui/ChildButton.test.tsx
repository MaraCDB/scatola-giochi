import { render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { ChildButton } from './ChildButton';

function renderButton() {
  const onPress = vi.fn();
  render(
    <ChildButton label="Indietro" onPress={onPress}>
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
});
