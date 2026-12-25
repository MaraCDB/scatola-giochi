import type { ComponentChildren } from 'preact';
import type { BackgroundId, BoxStyle, FrameId } from '../data/model';
import { artUrl } from './art-images';
import './styles/base.css';
import './styles/tin.css';
import './styles/cardboard.css';
import './styles/print.css';

type BoxFrameProps = { boxStyle: BoxStyle; frame: FrameId; background: BackgroundId; children: ComponentChildren };

/**
 * The child's box: style, frame and background apply only inside it, so different boxes can share a page.
 */
export function BoxFrame({ boxStyle, frame, background, children }: BoxFrameProps) {
  const sceneUrl = artUrl('background', background);

  return (
    <div
      class="box"
      data-box-style={boxStyle}
      data-frame={frame}
      data-background={background}
      data-scene-image={sceneUrl ? true : undefined}
      style={sceneUrl ? { '--scene': `url("${sceneUrl}")` } : undefined}
    >
      <div class="box-inside">{children}</div>
    </div>
  );
}
