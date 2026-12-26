import type { ComponentChildren } from 'preact';
import { TABLET_FRAME_QUERY, useMediaQuery } from '../ui/media';
import './stage.css';

/**
 * Holds every screen of the app. On a computer with room for it, shows them inside a centred tablet.
 */
export function Stage({ children }: { children: ComponentChildren }) {
  const isFramed = useMediaQuery(TABLET_FRAME_QUERY);

  return (
    <div class="stage" data-framed={isFramed || undefined}>
      <div class="stage-content">{children}</div>
    </div>
  );
}
