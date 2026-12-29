import { useState } from 'preact/hooks';
import { STYLE_NAMES, TEXT } from '../../content/text.it';
import { BOX_STYLES, type BoxStyle, type Profile } from '../../data/model';
import { boxStyleLevel, chooseBoxStyle } from '../../progress/unlocks';
import { ToyBox } from '../../ui/ToyBox';
import { useTapSettle } from '../../ui/useTapSettle';
import { PartyNext } from './PartyNext';

/**
 * The two boxes that can become the second one. Touching one marks it and shows on the other the level that will win
 * it; `onChoose` is called only by the play button.
 */
export function BoxChoice({ profile, onChoose }: { profile: Profile; onChoose(style: BoxStyle): void }) {
  const [chosen, setChosen] = useState<BoxStyle | null>(null);
  const isLeftoverTap = useTapSettle('box');
  const preview = chosen && chooseBoxStyle(profile, chosen);

  return (
    <>
      <div class="choose" role="group" aria-label={TEXT.chooseStyle}>
        {BOX_STYLES.filter((style) => style !== profile.startStyle).map((style) => {
          const level = preview && style !== chosen ? boxStyleLevel(preview, style) : undefined;
          return (
            <button
              key={style}
              type="button"
              class="choose-box"
              aria-pressed={chosen === style}
              aria-label={level === undefined ? STYLE_NAMES[style] : TEXT.lockedPrize(STYLE_NAMES[style], level)}
              onClick={() => {
                if (!isLeftoverTap()) setChosen(style);
              }}
            >
              <ToyBox boxStyle={style} />
              {level !== undefined && <span class="level-badge">{level}</span>}
            </button>
          );
        })}
      </div>
      <PartyNext
        onPress={
          chosen
            ? () => {
                if (!isLeftoverTap()) onChoose(chosen);
              }
            : undefined
        }
      />
    </>
  );
}
