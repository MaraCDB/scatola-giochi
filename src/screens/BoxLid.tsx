import { TEXT } from '../content/text.it';
import { MAX_PROFILES, type Profile } from '../data/model';
import { CardFace } from '../games/memory/MemoryCard';
import { SnakesBoard } from '../games/snakes/SnakesBoard';
import { Artwork } from '../ui/Artwork';
import { ChildButton } from '../ui/ChildButton';
import { Icon } from '../ui/Icon';
import { MuteButton } from '../ui/MuteButton';
import { useTapSettle } from '../ui/useTapSettle';
import { useViewFocus } from '../ui/useViewFocus';
import './screens.css';
import './box-lid.css';

type BoxLidProps = {
  profiles: readonly Profile[];
  isAppStart?: boolean;
  isLeaving?: boolean;
  onSelect(profileId: string): void;
  onAdd(): void;
};

/**
 * The closed box seen from above: title, drawings of the games and the faces of the children on its lid, with a button
 * to add one while there is room. It takes the colours of the `data-box-style` around it. While `isLeaving` it is
 * inert; it takes the focus when it stops leaving.
 */
export function BoxLid({ profiles, isAppStart, isLeaving, onSelect, onAdd }: BoxLidProps) {
  const view = isLeaving ? 'leaving-lid' : 'lid';
  const focusTarget = useViewFocus(view, isAppStart);
  const isLeftoverTap = useTapSettle(view, isAppStart);

  function select(profileId: string) {
    if (!isLeftoverTap()) onSelect(profileId);
  }

  function add() {
    if (!isLeftoverTap()) onAdd();
  }

  return (
    <main class="screen lid-screen" inert={isLeaving}>
      <div class="lid-bar">
        <MuteButton isLeftoverTap={isLeftoverTap} />
      </div>
      <div class="box-lid">
        <h1 ref={focusTarget} class="lid-title" tabIndex={-1}>
          {TEXT.appName}
        </h1>
        <div class="lid-cover" aria-hidden="true">
          <div class="lid-drawings">
            <span class="lid-board">
              <SnakesBoard size="small" />
            </span>
            <span class="lid-card lid-card-back">
              <CardFace item={null} />
            </span>
            <span class="lid-card lid-card-face">
              <CardFace item="hen" />
            </span>
            <span class="lid-dragon">
              <Artwork kind="item" id="dragon" />
            </span>
            <span class="lid-die">
              <Artwork kind="item" id="die" />
            </span>
          </div>
        </div>
        <ul class="lid-faces">
          {profiles.map((profile) => (
            <li key={profile.id}>
              <ChildButton class="lid-face" label={profile.name} onPress={() => select(profile.id)}>
                <span class="avatar">
                  <Artwork kind="avatar" id={profile.avatar} />
                </span>
                <span class="lid-name">{profile.name}</span>
              </ChildButton>
            </li>
          ))}
          {profiles.length < MAX_PROFILES && (
            <li class="lid-add">
              <ChildButton class="lid-face" label={TEXT.addProfile} onPress={add}>
                <span class="avatar">
                  <Icon name="plus" />
                </span>
              </ChildButton>
            </li>
          )}
        </ul>
      </div>
    </main>
  );
}
