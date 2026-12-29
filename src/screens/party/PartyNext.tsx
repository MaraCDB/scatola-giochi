import { TEXT } from '../../content/text.it';
import { Icon } from '../../ui/Icon';

/**
 * Place of the button that moves the party on. It keeps its space while there is nothing to press.
 */
export function PartyNext({ onPress }: { onPress?: () => void }) {
  return (
    <div class="party-next">
      {onPress && (
        <button type="button" class="play-button" aria-label={TEXT.next} onClick={onPress}>
          <span class="play-circle">
            <Icon name="play" />
          </span>
        </button>
      )}
    </div>
  );
}
