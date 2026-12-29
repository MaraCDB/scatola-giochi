import { useState } from 'preact/hooks';
import { BACKGROUND_NAMES, FRAME_NAMES, PREVIEW_TEXT } from '../content/text.it';
import {
  BACKGROUND_IDS,
  BOX_STYLES,
  FRAME_IDS,
  type AvatarId,
  type BackgroundId,
  type BoxStyle,
  type FrameId,
  type ItemId,
} from '../data/model';
import { Artwork } from '../ui/Artwork';
import { BoxFrame } from '../ui/BoxFrame';
import { ChildButton } from '../ui/ChildButton';
import { Icon } from '../ui/Icon';
import './style-preview.css';

const AVATARS: Record<BoxStyle, AvatarId> = { tin: 'cat', cardboard: 'cow', print: 'dragon' };
const SLOTS: (Extract<ItemId, keyof typeof PREVIEW_TEXT.items> | null)[] = ['cat', 'cow', 'yarn', 'die', null, null];

type ChoicesProps<Id extends string> = {
  legend: string;
  ids: readonly Id[];
  names: Record<Id, string>;
  selected: Id;
  onSelect(id: NoInfer<Id>): void;
};

function Choices<Id extends string>({ legend, ids, names, selected, onSelect }: ChoicesProps<Id>) {
  return (
    <div class="style-preview-choices" role="group" aria-label={legend}>
      <strong>{legend}</strong>
      {ids.map((id) => (
        <ChildButton
          key={id}
          label={id === selected ? `${names[id]}, ${PREVIEW_TEXT.selected}` : names[id]}
          onPress={() => onSelect(id)}
        >
          {id === selected && <Icon name="check" />}
          {names[id]}
        </ChildButton>
      ))}
    </div>
  );
}

/**
 * Development page that compares the three box styles with every frame and background.
 */
export function StylePreview() {
  const [frame, setFrame] = useState<FrameId>('plain');
  const [background, setBackground] = useState<BackgroundId>('plain');

  return (
    <main class="style-preview">
      <h1>{PREVIEW_TEXT.title}</h1>
      <Choices legend={PREVIEW_TEXT.frame} ids={FRAME_IDS} names={FRAME_NAMES} selected={frame} onSelect={setFrame} />
      <Choices
        legend={PREVIEW_TEXT.background}
        ids={BACKGROUND_IDS}
        names={BACKGROUND_NAMES}
        selected={background}
        onSelect={setBackground}
      />
      <div class="style-preview-boxes">
        {BOX_STYLES.map((boxStyle) => (
          <section key={boxStyle} class="style-preview-table" data-box-style={boxStyle}>
            <BoxFrame boxStyle={boxStyle} frame={frame} background={background}>
              <header class="box-header">
                <span class="avatar">
                  <Artwork kind="avatar" id={AVATARS[boxStyle]} />
                </span>
                <h2 class="box-title">{PREVIEW_TEXT.styles[boxStyle]}</h2>
              </header>
              <div class="style-preview-slots">
                {SLOTS.map((itemId, index) =>
                  itemId ? (
                    <div key={index} class="slot">
                      <Artwork kind="item" id={itemId} label={PREVIEW_TEXT.items[itemId]} />
                    </div>
                  ) : (
                    <div key={index} class="slot" role="img" aria-label={PREVIEW_TEXT.emptySlot}>
                      <Icon name="plus" />
                    </div>
                  ),
                )}
              </div>
            </BoxFrame>
          </section>
        ))}
      </div>
    </main>
  );
}
