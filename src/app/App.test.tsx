import { render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { TEXT } from '../content/text.it';
import { App } from './App';

describe('App', () => {
  it('renders the app title', () => {
    render(<App />);

    expect(TEXT.appName).toBe('La scatola dei giochi');
    expect(screen.getByRole('heading', { name: TEXT.appName })).toBeDefined();
  });
});
