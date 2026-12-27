import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { TABLET_FRAME_QUERY, useMediaQuery, useRotatedPhone } from '../ui/media';
import { PauseContext } from '../ui/pause';
import { TurnUpright } from './TurnUpright';
import './stage.css';

/**
 * Holds every screen of the app. On a computer with room for it, shows them inside a centred tablet. On a phone turned
 * on its side, asks to turn it upright and holds the screen still.
 */
export function Stage({ children }: { children: ComponentChildren }) {
  const isFramed = useMediaQuery(TABLET_FRAME_QUERY);
  const isRotated = useRotatedPhone();
  const content = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!isRotated) return;
    const element = content.current!;
    const focused = document.activeElement as HTMLElement | null;
    element.toggleAttribute('inert', true);
    return () => {
      element.toggleAttribute('inert', false);
      if (focused?.isConnected) focused.focus({ preventScroll: true });
    };
  }, [isRotated]);

  return (
    <div class="stage" data-framed={isFramed || undefined}>
      <div ref={content} class="stage-content">
        <PauseContext.Provider value={isRotated}>{children}</PauseContext.Provider>
      </div>
      <div class="turn-upright-region" role="status">
        {isRotated && <TurnUpright />}
      </div>
    </div>
  );
}
