import type { ComponentChildren } from 'preact';
import type { BackgroundId, BoxStyle, FrameId } from '../data/model';
import { artUrl } from './art-images';
import './styles/base.css';
import './styles/tin.css';
import './styles/cardboard.css';
import './styles/print.css';

/**
 * Attributes that give the slots inside an element the background of a box.
 */
export function backgroundAttributes(background: BackgroundId) {
  const sceneUrl = artUrl('background', background);

  return {
    'data-background': background,
    'data-scene-image': sceneUrl ? true : undefined,
    style: sceneUrl ? { '--scene': `url("${sceneUrl}")` } : undefined,
  };
}

type BoxFrameProps = { boxStyle: BoxStyle; frame: FrameId; background: BackgroundId; children: ComponentChildren };

/**
 * The child's box: style, frame and background apply only inside it, so different boxes can share a page.
 */
export function BoxFrame({ boxStyle, frame, background, children }: BoxFrameProps) {
  return (
    <div class="box" data-box-style={boxStyle} data-frame={frame} {...backgroundAttributes(background)}>
      <div class="box-inside">{children}</div>
    </div>
  );
}
