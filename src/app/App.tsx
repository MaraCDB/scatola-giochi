import type { ComponentType } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useSound, useSoundUnlock } from '../audio/sound-context';
import { MAX_PROFILES } from '../data/model';
import { addProfile, createProfile } from '../data/profiles';
import { useAppData, useStore } from '../data/store-context';
import { BoxScreen } from '../screens/BoxScreen';
import { FirstRun } from '../screens/FirstRun';
import { ProfilePicker } from '../screens/ProfilePicker';
import { StorageWarning } from '../screens/StorageWarning';
import { requestFullscreen } from './device';
import { createRouter, type Route, type Router } from './router';
import '../screens/screens.css';

function DevPreview({ load }: { load(): Promise<ComponentType> }) {
  const [Preview, setPreview] = useState<ComponentType | null>(null);

  useEffect(() => {
    void load().then((component) => setPreview(() => component));
  }, []);

  return Preview && <Preview />;
}

function useRoute(router: Router): Route {
  const [, setRevision] = useState(0);

  useLayoutEffect(() => router.subscribe(() => setRevision((revision) => revision + 1)), [router]);

  return router.current();
}

function Screens() {
  const store = useStore();
  const { profiles, settings } = useAppData();
  const sound = useSound();
  const [router] = useState(() => createRouter(window.history, window));
  const { screen, profileId } = useRoute(router);
  const isAppStart = useRef(true);

  useLayoutEffect(() => {
    isAppStart.current = false;
  }, []);

  useLayoutEffect(() => {
    sound.setMuted(settings.muted);
    sound.setVolume(settings.volume);
  }, [sound, settings.muted, settings.volume]);

  function createChild(input: Parameters<typeof createProfile>[0]) {
    const profile = createProfile(input, new Date());
    store.update((data) => addProfile(data, profile));
    const isFormEntry = router.current().screen.name === 'new-profile';
    if (store.problem() !== 'not-saved') openBox(profile.id, isFormEntry);
    else if (isFormEntry) router.back();
  }

  function openBox(id: string, isReplacing = false) {
    sound.play('open');
    void requestFullscreen(document);
    router.go({ name: 'box' }, { profileId: id, replace: isReplacing });
  }

  const isFirstRun = profiles.length === 0;
  if (isFirstRun || (screen.name === 'new-profile' && profiles.length < MAX_PROFILES)) {
    return (
      <FirstRun
        problem={store.problem()}
        isAppStart={isAppStart.current}
        onComplete={createChild}
        onCancel={isFirstRun ? undefined : () => router.back()}
      />
    );
  }

  const profile = profiles.find((candidate) => candidate.id === profileId);
  if (profile) {
    return (
      <div class="child-view" data-box-style={profile.boxStyle}>
        <StorageWarning problem={store.problem() === 'not-saved' ? 'not-saved' : 'none'} />
        <BoxScreen key={profile.id} profile={profile} onLeave={() => router.back()} />
      </div>
    );
  }

  return (
    <ProfilePicker
      profiles={profiles}
      problem={store.problem()}
      isAppStart={isAppStart.current}
      onSelect={openBox}
      onAdd={() => router.go({ name: 'new-profile' })}
    />
  );
}

/**
 * Root component of the application, to be rendered inside a `StoreContext` provider. Without a `SoundContext`
 * provider it is silent. In development, `?preview=styles` and `?preview=sounds` show the previews.
 */
export function App() {
  useSoundUnlock(useSound());

  if (import.meta.env.DEV) {
    const preview = new URLSearchParams(window.location.search).get('preview');
    if (preview === 'styles') {
      return <DevPreview load={() => import('../screens/StylePreview').then((module) => module.StylePreview)} />;
    }
    if (preview === 'sounds') {
      return <DevPreview load={() => import('../screens/SoundPreview').then((module) => module.SoundPreview)} />;
    }
  }
  return <Screens />;
}
