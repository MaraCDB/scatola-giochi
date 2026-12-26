import { useSound } from '../audio/sound-context';
import { SOUND_IDS } from '../audio/synth';
import { SOUND_PREVIEW_TEXT } from '../content/text.it';
import { ChildButton } from '../ui/ChildButton';
import './style-preview.css';

/**
 * Development page that plays each sound of the game on its own button.
 */
export function SoundPreview() {
  const sound = useSound();

  return (
    <main class="style-preview">
      <h1>{SOUND_PREVIEW_TEXT.title}</h1>
      <div class="style-preview-choices">
        {SOUND_IDS.map((id) => (
          <ChildButton key={id} label={SOUND_PREVIEW_TEXT.sounds[id]} onPress={() => sound.play(id)}>
            {SOUND_PREVIEW_TEXT.sounds[id]}
          </ChildButton>
        ))}
      </div>
    </main>
  );
}
