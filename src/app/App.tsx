import type { ComponentChildren, ComponentType } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useSound, useSoundUnlock } from '../audio/sound-context';
import {
  GAME_IDS,
  MAX_PROFILES,
  type GameId,
  type GameSize,
  type GameStates,
  type Profile,
  type Seat,
} from '../data/model';
import { addProfile, createProfile, lidStyle, updateProfile } from '../data/profiles';
import { useAppData, useStore } from '../data/store-context';
import { GAMES } from '../games/registry';
import { ResumeChoice } from '../games/shared/ResumeChoice';
import { saveGame } from '../games/shared/saved-games';
import { SetupScreen } from '../games/shared/SetupScreen';
import { BoxLid } from '../screens/BoxLid';
import { BoxScreen } from '../screens/BoxScreen';
import { FirstRun } from '../screens/FirstRun';
import { StorageWarning } from '../screens/StorageWarning';
import { BackpackScreen } from '../screens/backpack/BackpackScreen';
import { DrawerScreen } from '../screens/drawer/DrawerScreen';
import { SheetScreen } from '../screens/drawer/SheetScreen';
import { PartyScreen } from '../screens/party/PartyScreen';
import { markCelebrated, pendingCelebration } from '../progress/celebration';
import { finishGame } from '../progress/finish-game';
import { DevelopmentRibbon } from '../ui/DevelopmentRibbon';
import { withTrialGames } from './dev-games';
import { withDevStars } from './dev-stars';
import { createRouter, type Route, type Router } from './router';
import { Stage } from './Stage';
import { LID_MOTION_MS, useLidMotion } from './use-lid-motion';
import '../screens/screens.css';

function DevPreview({ load }: { load(): Promise<ComponentType> }) {
  const [Preview, setPreview] = useState<ComponentType | null>(null);

  useEffect(() => {
    void load().then((component) => setPreview(() => component));
  }, []);

  return Preview && <Preview />;
}

type GameEntryProps<Game extends GameId> = {
  game: Game;
  owner: Profile;
  siblings: Profile[];
  onStart(seats: Seat[], size: GameSize): void;
  onResume(): void;
  onBack(): void;
};

function GameEntry<Game extends GameId>({ game, owner, siblings, onStart, onResume, onBack }: GameEntryProps<Game>) {
  const saved = owner.savedGames[game];
  const [isChoosing, setIsChoosing] = useState(() => saved !== null);

  if (isChoosing && saved) {
    return (
      <ResumeChoice
        game={game}
        boxStyle={owner.boxStyle}
        saved={saved}
        onResume={onResume}
        onNew={() => setIsChoosing(false)}
        onBack={onBack}
      />
    );
  }
  return <SetupScreen game={game} owner={owner} siblings={siblings} onStart={onStart} onBack={onBack} />;
}

type PlayEntryProps<Game extends GameId> = GameEntryProps<Game> & {
  pendingParty: ComponentChildren;
  onLeave(): void;
};

function PlayEntry<Game extends GameId>({ pendingParty, onLeave, ...entry }: PlayEntryProps<Game>) {
  const opened = useRef<GameStates[Game] | null>(null);
  const [isCelebrating, setIsCelebrating] = useState(false);
  opened.current ??= entry.owner.savedGames[entry.game];
  const { Screen } = GAMES[entry.game];

  if (isCelebrating && !pendingParty) setIsCelebrating(false);
  if (!opened.current) return <GameEntry {...entry} />;
  return (
    <Screen
      ownerId={entry.owner.id}
      boxStyle={entry.owner.boxStyle}
      initial={opened.current}
      party={isCelebrating ? pendingParty : null}
      onCelebrate={() => setIsCelebrating(true)}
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
  const data = useAppData();
  const { profiles, settings } = data;
  const sound = useSound();
  const [router] = useState(() => createRouter(window.history, window));
  const route = useRoute(router);
  const { screen } = route;
  const { motion, boxProfileId, visit } = useLidMotion(route);
  const [leftVisit, setLeftVisit] = useState<number | null>(null);
  const isAppStart = useRef(true);
  const starredIds = useRef(new Set<string>());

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
    if (store.problem() !== 'not-saved') openBox(profile.id, true);
    else router.back();
  }

  function openBox(id: string, isReplacing = false) {
    store.update((data) => {
      let opened = GAME_IDS.reduce((current, game) => finishGame(current, id, game), data);
      if (import.meta.env.DEV && !starredIds.current.has(id)) {
        starredIds.current.add(id);
        opened = withDevStars(opened, id, window.location.search);
      }
      return opened.lastProfileId === id ? opened : { ...opened, lastProfileId: id };
    });
    sound.play('open');
    router.go({ name: 'box' }, { profileId: id, replace: isReplacing });
  }

  function openGame(game: GameId) {
    router.go({ name: 'play', game }, { replace: true });
  }

  function startGame<Game extends GameId>(game: Game, ownerId: string, seats: Seat[], size: GameSize) {
    store.update((data) => saveGame(data, ownerId, game, GAMES[game].create(size, seats)));
    openGame(game);
  }

  if (screen.name === 'new-profile' && profiles.length < MAX_PROFILES) {
    return <FirstRun problem={store.problem()} onComplete={createChild} onCancel={() => router.back()} />;
  }

  function changeProfile(id: string, change: (profile: Profile) => Profile) {
    store.update((data) => updateProfile(data, id, change));
  }

  function partyScreen(profile: Profile, onHome?: () => void) {
    const [party] = pendingCelebration(profile);
    if (!party) return null;
    return (
      <PartyScreen
        key={`${profile.id}-${visit}-${party.level}`}
        profile={profile}
        party={party}
        lidMotion={lidMotion}
        onChange={(change) => changeProfile(profile.id, change)}
        onDone={() => changeProfile(profile.id, (current) => markCelebrated(current, party.level))}
        onLeave={() => {
          setLeftVisit(visit);
          onHome?.();
        }}
      />
    );
  }

  function childScreen(profile: Profile) {
    if (screen.name === 'backpack') {
      return (
        <BackpackScreen
          key={profile.id}
          profile={profile}
          onChange={(change) => changeProfile(profile.id, change)}
          onBack={() => router.back()}
        />
      );
    }
    if (screen.name === 'drawer') {
      return (
        <DrawerScreen
          key={profile.id}
          profile={profile}
          onOpen={(id) => router.go({ name: 'sheet', id })}
          onBack={() => router.back()}
        />
      );
    }
    const game = 'game' in screen ? screen.game : null;
    if (!game) {
      const party = leftVisit === visit ? null : partyScreen(profile);
      if (party) return party;
      return (
        <BoxScreen
          key={`${profile.id}-${visit}`}
          profile={profile}
          isLeaving={lidMotion === 'closing'}
          games={import.meta.env.DEV ? withTrialGames(GAME_IDS, window.location.search) : GAME_IDS}
          onLeave={() => router.back()}
          onPlay={(chosen) => router.go({ name: 'setup', game: chosen })}
          onOpenBackpack={() => router.go({ name: 'backpack' })}
          onOpenDrawer={() => router.go({ name: 'drawer' })}
        />
      );
    }
    const entry = {
      game,
      owner: profile,
      siblings: profiles.filter((candidate) => candidate !== profile),
      onStart: (seats: Seat[], size: GameSize) => startGame(game, profile.id, seats, size),
      onResume: () => openGame(game),
      onBack: () => router.back(),
    };
    const entryKey = `${profile.id}-${game}`;
    return screen.name === 'setup' ? (
      <GameEntry key={entryKey} {...entry} />
    ) : (
      <PlayEntry
        key={entryKey}
        {...entry}
        pendingParty={partyScreen(profile, () => router.back())}
        onLeave={() => router.back()}
      />
    );
  }

  const profile = profiles.find((candidate) => candidate.id === boxProfileId);
  const lidMotion = profile ? motion : null;
  const isLidArriving = !profile || lidMotion === 'closing';
  const problem = store.problem();

  return (
    <div
      class="child-view"
      data-box-style={profile ? profile.boxStyle : lidStyle(data)}
      data-lid-motion={lidMotion ?? undefined}
      style={{ '--lid-motion-duration': `${LID_MOTION_MS}ms` }}
    >
      <StorageWarning problem={isLidArriving || problem === 'not-saved' ? problem : 'none'} />
      {screen.name !== 'sheet' && (!profile || lidMotion) && (
        <BoxLid
          profiles={profiles}
          isAppStart={isAppStart.current}
          isLeaving={lidMotion === 'opening'}
          onSelect={openBox}
          onAdd={() => router.go({ name: 'new-profile' })}
        />
      )}
      {screen.name === 'sheet' ? (
        <SheetScreen
          key={screen.id}
          id={screen.id}
          profile={profile ?? null}
          onBack={() => (profile ? router.back() : router.go({ name: 'picker' }, { replace: true }))}
        />
      ) : (
        profile && childScreen(profile)
      )}
    </div>
  );
}

/**
 * Root component of the application, to be rendered inside a `StoreContext` provider. Without a `SoundContext`
 * provider it is silent. In development, `?preview=styles` and `?preview=sounds` show the previews, `?stars=NN` sets
 * the stars of a profile and `?games=NN` fills the box with more games.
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
  return (
    <div class="page">
      <DevelopmentRibbon />
      <Stage>
        <Screens />
      </Stage>
    </div>
  );
}
