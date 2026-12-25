import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { TEXT } from '../content/text.it';

function DevStylePreview() {
  const [Preview, setPreview] = useState<ComponentType | null>(null);

  useEffect(() => {
    void import('../screens/StylePreview').then((module) => setPreview(() => module.StylePreview));
  }, []);

  return Preview && <Preview />;
}

/**
 * Root component of the application. In development, `?preview=styles` shows the style preview.
 */
export function App() {
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('preview') === 'styles') {
    return <DevStylePreview />;
  }
  return <h1>{TEXT.appName}</h1>;
}
