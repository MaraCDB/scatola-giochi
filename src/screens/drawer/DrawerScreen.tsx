import { useRef } from 'preact/hooks';
import { SHEETS } from '../../content/sheets';
import { TEXT } from '../../content/text.it';
import { SHEET_IDS, type Profile, type SheetId } from '../../data/model';
import { prizeLevel, unlocked } from '../../progress/unlocks';
import { Artwork } from '../../ui/Artwork';
import { BoxFrame } from '../../ui/BoxFrame';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { MuteButton } from '../../ui/MuteButton';
import { SheetPaper } from '../../ui/SheetPaper';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { PrizeButton } from '../backpack/PrizeButton';
import '../screens.css';
import '../../games/shared/game-screen.css';
import './drawer.css';

type DrawerScreenProps = {
  profile: Profile;
  onOpen(id: SheetId): void;
  onBack(): void;
};

/**
 * The child's drawer: the printable sheets, won or not, without any visible word. Only one call is ever made between
 * `onOpen` and `onBack`.
 */
export function DrawerScreen({ profile, onOpen, onBack }: DrawerScreenProps) {
  const focusTarget = useViewFocus(profile.id);
  const isLeftoverTap = useTapSettle(profile.id);
  const hasLeft = useRef(false);
  const wonSheets = unlocked(profile).sheets;

  function leave(go: () => void) {
    if (hasLeft.current || isLeftoverTap()) return;
    hasLeft.current = true;
    go();
  }

  return (
    <main class="screen game-screen drawer-screen own-drawer" data-box-style={profile.boxStyle}>
      <BoxFrame boxStyle={profile.boxStyle} frame={profile.frame} background="plain">
        <ChildButton class="game-home" label={TEXT.back} onPress={() => leave(onBack)}>
          <Icon name="back" />
        </ChildButton>
        <h1 ref={focusTarget} class="drawer-title" aria-label={TEXT.myDrawer} tabIndex={-1}>
          <Artwork kind="sign" id="drawer" />
        </h1>
        <MuteButton isLeftoverTap={isLeftoverTap} />
        <div class="drawer">
          <div class="drawer-inside">
            <div class="pages">
              {SHEET_IDS.map((id) => {
                const level = wonSheets.includes(id) ? undefined : prizeLevel('sheet', id);
                return (
                  <PrizeButton key={id} label={SHEETS[id].title} level={level} onPress={() => leave(() => onOpen(id))}>
                    <SheetPaper id={id} isLocked={level !== undefined} />
                  </PrizeButton>
                );
              })}
            </div>
          </div>
          <div class="drawer-front">
            <span class="drawer-handle" />
          </div>
        </div>
      </BoxFrame>
    </main>
  );
}
