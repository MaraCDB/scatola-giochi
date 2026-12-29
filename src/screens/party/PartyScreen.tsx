import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { LidMotion } from '../../app/use-lid-motion';
import { rewardKey, type Reward } from '../../content/rewards';
import { TEXT } from '../../content/text.it';
import type { Profile } from '../../data/model';
import { useShownSound } from '../../games/shared/game-hooks';
import type { Party } from '../../progress/celebration';
import { Artwork } from '../../ui/Artwork';
import { BoxFrame } from '../../ui/BoxFrame';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { MuteButton } from '../../ui/MuteButton';
import { useVisibleTimeout } from '../../ui/use-timeout';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { Parcels } from './Parcels';
import { RewardPicture, rewardName } from './RewardPicture';
import '../screens.css';
import '../../games/shared/game-screen.css';
import '../../games/shared/setup.css';
import '../../ui/level-header.css';
import '../../ui/festive.css';
import './party.css';

export const INTO_BACKPACK_MS = 2000;

const CONFETTI_COLORS = ['#e2472f', '#2b7fc4', '#ffc61a', '#3f9d4f', '#f28c28'];

const CONFETTI_COUNT = 34;

function Confetti() {
  return (
    <div class="confetti" aria-hidden="true">
      {Array.from({ length: CONFETTI_COUNT }, (_, index) => (
        <i
          key={index}
          style={{
            left: `${(index * 37 + 5) % 100}%`,
            top: `${(index * 53 + 3) % 100}%`,
            background: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
            rotate: `${index * 47}deg`,
          }}
        />
      ))}
    </div>
  );
}

const isChoiceAlreadyMade = (reward: Reward, profile: Profile) =>
  reward.kind === 'boxStyle' && reward.id === 'second' && profile.secondStyle !== null;

function IntoBackpack({ profile, rewards }: { profile: Profile; rewards: readonly Reward[] }) {
  return (
    <div class="into" aria-hidden="true">
      <span class="rays" />
      <Artwork kind="sign" id="backpack" />
      {rewards.map((reward, index) => (
        <span key={rewardKey(reward)} class="into-prize" style={{ '--turn': index - (rewards.length - 1) / 2 }}>
          <RewardPicture profile={profile} reward={reward} />
        </span>
      ))}
    </div>
  );
}

type PartyScreenProps = {
  profile: Profile;
  party: Party;
  lidMotion?: LidMotion;
  onChange(change: (profile: Profile) => Profile): void;
  onDone(): void;
  onLeave(): void;
};

/**
 * Party for one level: a parcel to open for each prize, then the prizes jump into the backpack. Level and prizes are
 * those of the moment it appears. `onDone` tells that it was seen to the end and `onLeave` that it was left half way:
 * only one of the two is called, and only once.
 */
export function PartyScreen({ profile, party, lidMotion = null, onDone, onLeave }: PartyScreenProps) {
  const [{ level, rewards }] = useState(() => ({
    level: party.level,
    rewards: party.rewards.filter((reward) => !isChoiceAlreadyMade(reward, profile)),
  }));
  const [step, setStep] = useState<'parcels' | 'backpack'>('parcels');
  const [opened, setOpened] = useState<readonly number[]>([]);
  const hasEnded = useRef(false);
  const hasPlayedFanfare = useRef(false);
  const isLeftoverTap = useTapSettle(step);
  const focusTarget = useViewFocus(step);
  const playShownSound = useShownSound();
  const backpackRewards = rewards.filter((reward) => reward.kind !== 'size');
  const lastOpened = opened.at(-1);

  function endOnce(end: () => void) {
    if (hasEnded.current) return;
    hasEnded.current = true;
    end();
  }

  function open(index: number) {
    if (isLeftoverTap()) return;
    setOpened((current) => [...current, index]);
    playShownSound('pop');
  }

  function goOn() {
    if (isLeftoverTap()) return;
    if (backpackRewards.length > 0) setStep('backpack');
    else endOnce(onDone);
  }

  useLayoutEffect(() => {
    if (lidMotion || hasPlayedFanfare.current) return;
    hasPlayedFanfare.current = true;
    playShownSound('tada');
  }, [lidMotion]);

  useVisibleTimeout(() => endOnce(onDone), step === 'backpack' && !lidMotion ? INTO_BACKPACK_MS : null, step);

  return (
    <main class="screen game-screen party" data-box-style={profile.boxStyle} inert={lidMotion === 'closing'}>
      <BoxFrame boxStyle={profile.boxStyle} frame="plain" background="plain">
        <Confetti />
        <ChildButton
          class="game-home"
          label={TEXT.backToBox}
          onPress={() => {
            if (!isLeftoverTap()) endOnce(onLeave);
          }}
        >
          <Icon name="home" />
        </ChildButton>
        <h1 class="party-who" ref={focusTarget} tabIndex={-1} aria-label={TEXT.levelParty(profile.name, level)}>
          <span class="party-face">
            <Artwork kind="avatar" id={profile.avatar} />
          </span>
          <span class="level-badge big-shield">{level}</span>
        </h1>
        <MuteButton isLeftoverTap={isLeftoverTap} />
        <div class="party-body">
          {step === 'backpack' ? (
            <IntoBackpack profile={profile} rewards={backpackRewards} />
          ) : (
            <>
              {rewards.length > 0 && <Parcels profile={profile} rewards={rewards} opened={opened} onOpen={open} />}
              <div class="party-next">
                {opened.length === rewards.length && (
                  <button type="button" class="play-button" aria-label={TEXT.next} onClick={goOn}>
                    <span class="play-circle">
                      <Icon name="play" />
                    </span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
        <p class="visually-hidden" role="status">
          {lastOpened === undefined ? '' : rewardName(profile, rewards[lastOpened])}
        </p>
      </BoxFrame>
    </main>
  );
}
