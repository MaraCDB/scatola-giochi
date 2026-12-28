import type { Seat } from '../../data/model';
import { useAppData } from '../../data/store-context';
import { SEAT_COLORS } from './SeatPawn';
import { seatInitial } from './seats';

/**
 * Flat disc in the colour of the seat index, with the initial of the player. Decorative.
 */
export function SeatDisc({ seats, index }: { seats: Seat[]; index: number }) {
  const { profiles } = useAppData();
  const { face, ink } = SEAT_COLORS[index % SEAT_COLORS.length];

  return (
    <svg class="seat-disc" data-seat={index} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="21" cy="22.5" r="18" fill="#0004" />
      <circle cx="20" cy="20" r="18" fill={face} stroke="#141414" stroke-width="2.4" />
      <text
        x="20"
        y="28.6"
        text-anchor="middle"
        font-family="Grandstander, system-ui, sans-serif"
        font-size="25"
        font-weight="800"
        fill={ink}
      >
        {seatInitial(seats, index, profiles)}
      </text>
    </svg>
  );
}
