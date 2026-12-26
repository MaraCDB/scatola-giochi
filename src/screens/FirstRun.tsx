import { useRef, useState } from 'preact/hooks';
import { AVATAR_NAMES, STYLE_NAMES, TEXT } from '../content/text.it';
import { BOX_STYLES, MAX_NAME_LENGTH, SLOT_COUNT, type BoxStyle } from '../data/model';
import type { createProfile } from '../data/profiles';
import type { StoreProblem } from '../data/store';
import { Artwork } from '../ui/Artwork';
import { BoxFrame } from '../ui/BoxFrame';
import { ChildButton } from '../ui/ChildButton';
import { Icon } from '../ui/Icon';
import { MuteButton } from '../ui/MuteButton';
import { useTapSettle } from '../ui/useTapSettle';
import { useViewFocus } from '../ui/useViewFocus';
import { StorageWarning } from './StorageWarning';
import './screens.css';
import './first-run.css';

type NewProfile = Parameters<typeof createProfile>[0];
type Step = 'name' | 'avatar' | 'style';

type FirstRunProps = {
  problem: StoreProblem;
  isAppStart?: boolean;
  onComplete(input: NewProfile): void;
  onCancel?(): void;
};

const STARTING_AVATARS: readonly NewProfile['avatar'][] = ['cat', 'cow'];

function MiniBox({ boxStyle }: { boxStyle: BoxStyle }) {
  return (
    <BoxFrame boxStyle={boxStyle} frame="plain" background="plain">
      <span class="mini-slots">
        {Array.from({ length: SLOT_COUNT }, (_, index) => (
          <span key={index} class="slot">
            {index === 0 && <Artwork kind="item" id="die" />}
          </span>
        ))}
      </span>
    </BoxFrame>
  );
}

/**
 * Creates a child profile in three steps: the name written by an adult, then avatar and box chosen by the child.
 * `onCancel` adds a back button to the first step and, unless the app has just started, focuses the name field.
 */
export function FirstRun({ problem, isAppStart, onComplete, onCancel }: FirstRunProps) {
  const [step, setStep] = useState<Step>('name');
  const [name, setName] = useState('');
  const [isNameMissing, setNameMissing] = useState(false);
  const [avatar, setAvatar] = useState<NewProfile['avatar']>('cat');
  const isCompleted = useRef(false);
  const focusTarget = useViewFocus(step, isAppStart);
  const isLeftoverTap = useTapSettle(step, isAppStart);
  const isNameFocused = onCancel !== undefined;

  function submitName(event: Event) {
    event.preventDefault();
    if (isLeftoverTap()) return;
    if (name.trim() !== '') {
      setStep('avatar');
      return;
    }
    setNameMissing(true);
    (event.currentTarget as HTMLFormElement).querySelector('input')?.focus();
  }

  function chooseAvatar(chosen: NewProfile['avatar']) {
    if (isLeftoverTap()) return;
    setAvatar(chosen);
    setStep('style');
  }

  function chooseStyle(startStyle: BoxStyle) {
    if (isCompleted.current || isLeftoverTap()) return;
    isCompleted.current = true;
    onComplete({ name, avatar, startStyle });
  }

  const previousView = {
    name: onCancel,
    avatar: () => setStep('name'),
    style: () => setStep('avatar'),
  }[step];

  function goBack() {
    if (!isLeftoverTap()) previousView?.();
  }

  return (
    <main class="screen first-run" data-box-style="tin">
      <header class="screen-header">
        {previousView && (
          <ChildButton label={TEXT.back} onPress={goBack}>
            <Icon name="back" />
          </ChildButton>
        )}
        <h1 class="screen-title">{TEXT.appName}</h1>
        <MuteButton isLeftoverTap={isLeftoverTap} />
      </header>
      <StorageWarning problem={problem} />

      {step === 'name' && (
        <form class="name-form" onSubmit={submitName} noValidate>
          <h2 ref={isNameFocused ? undefined : focusTarget} tabIndex={-1}>
            {TEXT.nameQuestion}
          </h2>
          <label for="child-name">{TEXT.nameLabel}</label>
          <input
            ref={isNameFocused ? focusTarget : undefined}
            id="child-name"
            type="text"
            autocomplete="off"
            enterkeyhint="next"
            maxLength={MAX_NAME_LENGTH}
            aria-invalid={isNameMissing}
            aria-describedby={isNameMissing ? 'child-name-error' : undefined}
            value={name}
            onInput={(event) => {
              setName(event.currentTarget.value);
              setNameMissing(false);
            }}
          />
          {isNameMissing && (
            <p id="child-name-error" class="name-error" role="alert">
              {TEXT.emptyName}
            </p>
          )}
          <button type="submit" class="adult-button">
            {TEXT.next}
          </button>
        </form>
      )}

      {step === 'avatar' && (
        <>
          <h2 ref={focusTarget} class="step-title" tabIndex={-1}>
            {TEXT.chooseAvatar}
          </h2>
          <div class="choices avatar-choices">
            {STARTING_AVATARS.map((id) => (
              <ChildButton key={id} label={AVATAR_NAMES[id]} onPress={() => chooseAvatar(id)}>
                <span class="avatar">
                  <Artwork kind="avatar" id={id} />
                </span>
                {AVATAR_NAMES[id]}
              </ChildButton>
            ))}
          </div>
        </>
      )}

      {step === 'style' && (
        <>
          <h2 ref={focusTarget} class="step-title" tabIndex={-1}>
            {TEXT.chooseStyle}
          </h2>
          <div class="choices style-choices">
            {BOX_STYLES.map((boxStyle) => (
              <ChildButton key={boxStyle} label={STYLE_NAMES[boxStyle]} onPress={() => chooseStyle(boxStyle)}>
                <MiniBox boxStyle={boxStyle} />
                <span>{STYLE_NAMES[boxStyle]}</span>
              </ChildButton>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
