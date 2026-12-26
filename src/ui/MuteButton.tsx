import { TEXT } from '../content/text.it';
import { useAppData, useStore } from '../data/store-context';
import { ChildButton } from './ChildButton';
import { Icon } from './Icon';

/**
 * Button that turns every sound off or on again, saved in the settings. It ignores the taps that `isLeftoverTap`
 * of its screen recognises as meant for the previous view.
 */
export function MuteButton({ isLeftoverTap }: { isLeftoverTap(): boolean }) {
  const store = useStore();
  const { muted } = useAppData().settings;

  function toggle() {
    if (isLeftoverTap()) return;
    store.update((data) => ({ ...data, settings: { ...data.settings, muted: !muted } }));
  }

  return (
    <ChildButton class="mute-button" label={muted ? TEXT.unmuteSound : TEXT.muteSound} onPress={toggle}>
      <Icon name={muted ? 'soundOff' : 'soundOn'} />
    </ChildButton>
  );
}
