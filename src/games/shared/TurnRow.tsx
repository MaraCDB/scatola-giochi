import { TEXT } from '../../content/text.it';
import type { Seat } from '../../data/model';
import { useAppData } from '../../data/store-context';
import { SeatPawn, type SeatPicture } from './SeatPawn';
import { seatName } from './seats';
import './resting-mark.css';

type TurnRowProps = { seats: Seat[]; activeSeat: number; picture: SeatPicture; resting?: boolean[] };

/**
 * The players of a game in order, with the one in turn standing out and a sleeping mark beside those of `resting`.
 */
export function TurnRow({ seats, activeSeat, picture, resting }: TurnRowProps) {
  const { profiles } = useAppData();

  return (
    <ul class="turn-row">
      {seats.map((seat, index) => {
        const name = seatName(seats, index, profiles);
        const isResting = resting?.[index];
        return (
          <li key={index} aria-current={index === activeSeat ? 'true' : undefined}>
            <span role="img" aria-label={isResting ? TEXT.restingName(name) : name}>
              <SeatPawn seat={seat} index={index} picture={picture} active={index === activeSeat} />
            </span>
            {isResting && (
              <span class="resting-mark" aria-hidden="true">
                {TEXT.restingMark}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
