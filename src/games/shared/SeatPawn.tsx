import type { Seat } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { Icon } from '../../ui/Icon';
import './seat-pawn.css';

const BASES = [
  { color: '#e2472f', path: 'M20 2a18 18 0 1 1 0 36a18 18 0 1 1 0-36Z' },
  { color: '#2b7fc4', path: 'M3 3h34v34H3Z' },
  { color: '#ffc61a', path: 'M20 2 38 37H2Z' },
  { color: '#3f9d4f', path: 'M20 1 26 13 39 14.500 30 24 33 38 20 31 7 38 10 24 1 14.500 14 13Z' },
];

/**
 * Coloured shape that stands for a seat, chosen by its index. Decorative.
 */
export function SeatBase({ index }: { index: number }) {
  const base = BASES[index % BASES.length];

  return (
    <svg class="seat-base" viewBox="0 0 40 40" aria-hidden="true">
      <path d={base.path} fill={base.color} stroke="#141414" stroke-width="2.5" stroke-linejoin="round" />
    </svg>
  );
}

/**
 * Pawn of a seat: its avatar on a base whose colour and shape follow the seat index. Decorative.
 */
export function SeatPawn({ seat, index, active }: { seat: Seat; index: number; active?: boolean }) {
  return (
    <span class="seat-pawn" data-seat={index} data-active={active ? true : undefined} aria-hidden="true">
      <SeatBase index={index} />
      <Artwork kind="avatar" id={seat.avatar} />
      {seat.kind === 'bot' && (
        <span class="seat-robot">
          <Icon name="robot" />
        </span>
      )}
    </span>
  );
}
