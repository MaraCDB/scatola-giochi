import { screen } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { PREVIEW_TEXT, TEXT } from '../content/text.it';
import { renderApp } from '../test/render-app';

describe('App', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
    localStorage.clear();
  });

  it('renders the app title', () => {
    renderApp();

    expect(TEXT.appName).toBe('La scatola dei giochi');
    expect(screen.getByRole('heading', { name: TEXT.appName })).toBeDefined();
  });

  it('shows the style preview in development', async () => {
    window.history.replaceState(null, '', '/?preview=styles');

    renderApp();

    expect(await screen.findByRole('heading', { name: PREVIEW_TEXT.title }, { timeout: 5000 })).toBeDefined();
  });
});
