import type { Seat } from '../../data/model';
import { useAppData } from '../../data/store-context';
import { SeatPawn, type SeatPicture } from './SeatPawn';
import { seatName } from './seats';

type TurnRowProps = { seats: Seat[]; activeSeat: number; picture: SeatPicture };

/**
 * The players of a game in order, with the one in turn standing out.
 */
export function TurnRow({ seats, activeSeat, picture }: TurnRowProps) {
  const { profiles } = useAppData();

  return (
    <ul class="turn-row">
      {seats.map((seat, index) => (
        <li key={index} aria-current={index === activeSeat ? 'true' : undefined}>
          <span role="img" aria-label={seatName(seats, index, profiles)}>
            <SeatPawn seat={seat} index={index} picture={picture} active={index === activeSeat} />
          </span>
        </li>
      ))}
    </ul>
  );
}
