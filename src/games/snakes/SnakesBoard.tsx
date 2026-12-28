import { FARM_BOARDS } from '../../content/farm-boards';
import type { GameSize, Seat } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { PathBoard, type PawnMotion } from '../shared/PathBoard';
import { boardShape } from './path';

type SnakesBoardProps = {
  size: GameSize;
  seats?: Seat[];
  positions?: number[];
  motion?: PawnMotion;
  arrivedSeat?: number;
};

/**
 * Illustrated board of a size and, when given, the players on their cells. Decorative.
 */
export function SnakesBoard({ size, ...players }: SnakesBoardProps) {
  return (
    <PathBoard shape={boardShape(size)} {...players}>
      <Artwork kind="board" id={FARM_BOARDS[size].picture} />
    </PathBoard>
  );
}
