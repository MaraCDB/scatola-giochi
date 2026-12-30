import type { Reward } from '../../content/rewards';
import {
  AVATAR_NAMES,
  BACKGROUND_NAMES,
  FRAME_NAMES,
  ITEM_NAMES,
  pawnName,
  STYLE_NAMES,
  TEXT,
} from '../../content/text.it';
import { BOX_STYLES, type BoxStyle, type Profile } from '../../data/model';
import { GAMES } from '../../games/registry';
import { Artwork } from '../../ui/Artwork';
import { SheetPaper } from '../../ui/SheetPaper';
import { ToyBox } from '../../ui/ToyBox';
import { BackgroundSample, FrameSample, ProfilePawn } from '../backpack/PrizeShelf';

const offeredStyles = ({ startStyle, secondStyle }: Profile, prize: 'second' | 'third'): BoxStyle[] =>
  BOX_STYLES.filter((style) => style !== startStyle && (prize === 'second' || style !== secondStyle));

/**
 * Name of a prize for screen readers. A box prize is named after the boxes it offers.
 */
export function rewardName(profile: Profile, reward: Reward): string {
  switch (reward.kind) {
    case 'item':
      return ITEM_NAMES[reward.id];
    case 'avatar':
      return AVATAR_NAMES[reward.id];
    case 'pawn':
      return pawnName(reward.id);
    case 'frame':
      return TEXT.wonFrame(FRAME_NAMES[reward.id]);
    case 'background':
      return TEXT.wonBackground(BACKGROUND_NAMES[reward.id]);
    case 'size':
      return `${GAMES[reward.game].title}, ${GAMES[reward.game].sizeLabels[reward.id]}`;
    case 'boxStyle':
      return TEXT.eitherPrize(offeredStyles(profile, reward.id).map((style) => STYLE_NAMES[style]));
    case 'sheet':
      return TEXT.printableSheet;
  }
}

/**
 * Picture of a prize, filling its place. The prize of the second box shows `chosenStyle` once given, instead of the
 * boxes it offers. Decorative.
 */
export function RewardPicture({
  profile,
  reward,
  chosenStyle = null,
}: {
  profile: Profile;
  reward: Reward;
  chosenStyle?: BoxStyle | null;
}) {
  switch (reward.kind) {
    case 'item':
      return <Artwork kind="item" id={reward.id} />;
    case 'sheet':
      return <SheetPaper id={reward.id} />;
    case 'avatar':
      return (
        <span class="party-avatar">
          <Artwork kind="avatar" id={reward.id} />
        </span>
      );
    case 'pawn':
      return <ProfilePawn profile={profile} pawn={reward.id} />;
    case 'frame':
      return <FrameSample boxStyle={profile.boxStyle} frame={reward.id} />;
    case 'background':
      return <BackgroundSample background={reward.id} />;
    case 'size':
      return <span class="party-board">{GAMES[reward.game].sizePicture(reward.id)}</span>;
    case 'boxStyle': {
      const styles = reward.id === 'second' && chosenStyle ? [chosenStyle] : offeredStyles(profile, reward.id);
      return (
        <span class="party-boxes">
          {styles.map((style) => (
            <ToyBox key={style} boxStyle={style} />
          ))}
        </span>
      );
    }
  }
}
