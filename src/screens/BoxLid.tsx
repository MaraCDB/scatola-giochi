import logoUrl from '../../materials/brand/logo-card.webp';
import { TEXT } from '../content/text.it';
import { MAX_PROFILES, type Profile } from '../data/model';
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
 * The closed box seen from above: logo, dragon and the faces of the children on its lid, with a button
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
        <div class="lid-cover">
          <div class="lid-drawings">
            <h1 ref={focusTarget} class="lid-logo" tabIndex={-1}>
              <img src={logoUrl} alt={TEXT.appName} />
            </h1>
            <span class="lid-dragon">
              <Artwork kind="item" id="dragon" />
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
