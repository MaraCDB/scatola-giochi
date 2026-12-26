import type { ComponentType } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useSound, useSoundUnlock } from '../audio/sound-context';
import { MAX_PROFILES, type GameSize, type Profile, type Seat, type SnakesState } from '../data/model';
import { addProfile, createProfile } from '../data/profiles';
import { useAppData, useStore } from '../data/store-context';
import { ResumeChoice } from '../games/shared/ResumeChoice';
import { saveGame } from '../games/shared/saved-games';
import { SetupScreen } from '../games/shared/SetupScreen';
import { createSnakes } from '../games/snakes/rules';
import { SnakesScreen } from '../games/snakes/SnakesScreen';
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

type SnakesEntryProps = {
  owner: Profile;
  siblings: Profile[];
  onStart(seats: Seat[], size: GameSize): void;
  onResume(): void;
  onBack(): void;
};

function SnakesEntry({ owner, siblings, onStart, onResume, onBack }: SnakesEntryProps) {
  const saved = owner.savedGames.snakes;
  const [isChoosing, setIsChoosing] = useState(() => saved !== null);

  if (isChoosing && saved) {
    return (
      <ResumeChoice
        boxStyle={owner.boxStyle}
        saved={saved}
        onResume={onResume}
        onNew={() => setIsChoosing(false)}
        onBack={onBack}
      />
    );
  }
  return <SetupScreen owner={owner} siblings={siblings} onStart={onStart} onBack={onBack} />;
}

function PlayEntry({ onLeave, ...entry }: SnakesEntryProps & { onLeave(): void }) {
  const opened = useRef<SnakesState | null>(null);
  opened.current ??= entry.owner.savedGames.snakes;

  if (!opened.current) return <SnakesEntry {...entry} />;
  return (
    <SnakesScreen
      ownerId={entry.owner.id}
      boxStyle={entry.owner.boxStyle}
      initial={opened.current}
      onLeave={onLeave}
    />
  );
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

  function openSnakesGame() {
    router.go({ name: 'play', game: 'snakes' }, { replace: true });
  }

  function startSnakes(ownerId: string, seats: Seat[], size: GameSize) {
    store.update((data) => saveGame(data, ownerId, 'snakes', createSnakes(size, seats)));
    openSnakesGame();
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

  function childScreen(profile: Profile) {
    if (!('game' in screen) || screen.game !== 'snakes') {
      return (
        <BoxScreen
          key={`${profile.id}-${screen.name}`}
          profile={profile}
          onLeave={() => router.back()}
          onPlay={(game) => router.go({ name: 'setup', game })}
        />
      );
    }
    const entry = {
      owner: profile,
      siblings: profiles.filter((candidate) => candidate !== profile),
      onStart: (seats: Seat[], size: GameSize) => startSnakes(profile.id, seats, size),
      onResume: openSnakesGame,
      onBack: () => router.back(),
    };
    return screen.name === 'setup' ? (
      <SnakesEntry key={profile.id} {...entry} />
    ) : (
      <PlayEntry key={profile.id} {...entry} onLeave={() => router.back()} />
    );
  }

  const profile = profiles.find((candidate) => candidate.id === profileId);
  if (profile) {
    return (
      <div class="child-view" data-box-style={profile.boxStyle}>
        <StorageWarning problem={store.problem() === 'not-saved' ? 'not-saved' : 'none'} />
        {childScreen(profile)}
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
