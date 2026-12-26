import { TEXT } from '../content/text.it';
import { MAX_PROFILES, type Profile } from '../data/model';
import type { StoreProblem } from '../data/store';
import { Artwork } from '../ui/Artwork';
import { ChildButton } from '../ui/ChildButton';
import { Icon } from '../ui/Icon';
import { MuteButton } from '../ui/MuteButton';
import { useTapSettle } from '../ui/useTapSettle';
import { useViewFocus } from '../ui/useViewFocus';
import { StorageWarning } from './StorageWarning';
import './screens.css';
import './profile-picker.css';

type ProfilePickerProps = {
  profiles: readonly Profile[];
  problem: StoreProblem;
  isAppStart?: boolean;
  onSelect(profileId: string): void;
  onAdd(): void;
};

/**
 * The children of this device, each in the colours of their box, with a button to add one while there is room.
 */
export function ProfilePicker({ profiles, problem, isAppStart, onSelect, onAdd }: ProfilePickerProps) {
  const focusTarget = useViewFocus('picker', isAppStart);
  const isLeftoverTap = useTapSettle('picker', isAppStart);

  function select(profileId: string) {
    if (!isLeftoverTap()) onSelect(profileId);
  }

  function add() {
    if (!isLeftoverTap()) onAdd();
  }

  return (
    <main class="screen profile-picker" data-box-style="tin">
      <header class="screen-header">
        <h1 ref={focusTarget} class="screen-title" tabIndex={-1}>
          {TEXT.appName}
        </h1>
        <MuteButton isLeftoverTap={isLeftoverTap} />
      </header>
      <StorageWarning problem={problem} />
      <ul class="profile-list">
        {profiles.map((profile) => (
          <li key={profile.id} data-box-style={profile.boxStyle}>
            <ChildButton label={profile.name} onPress={() => select(profile.id)}>
              <span class="avatar">
                <Artwork kind="avatar" id={profile.avatar} />
              </span>
              <span class="profile-name">{profile.name}</span>
            </ChildButton>
          </li>
        ))}
        {profiles.length < MAX_PROFILES && (
          <li class="profile-add">
            <ChildButton label={TEXT.addProfile} onPress={add}>
              <Icon name="plus" />
            </ChildButton>
          </li>
        )}
      </ul>
    </main>
  );
}
