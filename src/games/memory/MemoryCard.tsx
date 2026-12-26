import type { ItemId } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { Hint } from '../../ui/Hint';
import { SeatBase } from '../shared/SeatPawn';
import './memory-card.css';

function CardBack() {
  return (
    <svg class="card-back" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="6" fill="#2b4c8c" stroke="#141414" stroke-width="2" />
      <rect x="5" y="5" width="30" height="30" rx="3" fill="none" stroke="#ffd23f" stroke-width="2" />
      <path d="M20 10 30 20 20 30 10 20Z" fill="#ffd23f" />
      <circle cx="20" cy="20" r="3.5" fill="#e2472f" />
    </svg>
  );
}

/**
 * Face of a card, or its back while `item` is `null`.
 */
export function CardFace({ item }: { item: ItemId | null }) {
  if (!item) return <CardBack />;
  return (
    <span class="card-face">
      <Artwork kind="item" id={item} />
    </span>
  );
}

type MemoryCardProps = {
  item: ItemId | null;
  finder: number | null;
  label: string;
  isFound: boolean;
  isUsable: boolean;
  isHinted: boolean;
  onFlip(): void;
};

/**
 * A card on the table: its back while `item` is `null`, otherwise the picture, marked with the base of the seat
 * `finder` when there is one. It keeps the keyboard focus also while it cannot be turned.
 */
export function MemoryCard({ item, finder, label, isFound, isUsable, isHinted, onFlip }: MemoryCardProps) {
  return (
    <button
      type="button"
      class="memory-card"
      aria-label={label}
      aria-disabled={!isUsable || undefined}
      data-found={isFound || undefined}
      onClick={onFlip}
    >
      <CardFace item={item} />
      {finder !== null && (
        <span class="card-finder">
          <SeatBase index={finder} />
        </span>
      )}
      {isHinted && <Hint />}
    </button>
  );
}
