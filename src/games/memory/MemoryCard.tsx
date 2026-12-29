import cardBackUrl from '../../assets/card-back.svg';
import type { ItemId } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { Hint } from '../../ui/Hint';
import { SeatBase } from '../shared/SeatPawn';
import './memory-card.css';

/**
 * Face of a card, or its back while `item` is `null`.
 */
export function CardFace({ item }: { item: ItemId | null }) {
  if (!item) return <img class="card-back" src={cardBackUrl} alt="" draggable={false} />;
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
