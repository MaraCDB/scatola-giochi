import { GOOSE_BOARDS, GOOSE_DRAWING, type Placed } from '../../content/goose-boards';
import { TEXT } from '../../content/text.it';
import type { FigureId, GameSize, Seat } from '../../data/model';
import { artUrl } from '../../ui/art-images';
import { Artwork } from '../../ui/Artwork';
import { PathBoard, type PawnMotion } from '../shared/PathBoard';
import { gooseCells, gooseShape } from './spiral';
import './goose-board.css';

const PICTURE_HEIGHT = 1.2;

function CentrePicture({ id, place: [x, y, width] }: { id: FigureId; place: Placed }) {
  const height = width * PICTURE_HEIGHT;
  return <image href={artUrl('figure', id)} x={x - width / 2} y={y - height / 2} width={width} height={height} />;
}

function FinishSign({ place: [x, y, fontSize] }: { place: Placed }) {
  return (
    <g class="goose-sign">
      <rect x={x - fontSize * 2.15} y={y - fontSize * 0.8} width={fontSize * 4.3} height={fontSize * 1.6} rx={fontSize * 0.45} />
      <text x={x} y={y + fontSize * 0.36} font-size={fontSize}>
        {TEXT.gooseFinish}
      </text>
    </g>
  );
}

function GooseDrawing({ size }: { size: GameSize }) {
  const { specials, cellWidth, coop, mother, sign } = GOOSE_BOARDS[size];
  const cells = gooseCells(size);
  const toneOf = (cell: number) => {
    if (cell === cells.length) return 'finish';
    const kind = specials[cell]?.kind;
    if (kind) return kind === 'goose' ? 'goose' : 'special';
    return cell % 2 ? 'odd' : 'even';
  };

  return (
    <svg class="goose-drawing" viewBox={`0 0 ${GOOSE_DRAWING.width} ${GOOSE_DRAWING.height}`} aria-hidden="true">
      <g class="goose-shadow" transform="translate(2 7)">
        {cells.map(({ outline }) => (
          <path d={outline} />
        ))}
      </g>
      {cells.map(({ outline }, index) => (
        <path class="goose-cell" data-tone={toneOf(index + 1)} d={outline} />
      ))}
      <CentrePicture id="coop" place={coop} />
      <CentrePicture id="mother-goose" place={mother} />
      <FinishSign place={sign} />
      {cells.map(({ center: [x, y] }, index) => {
        const cell = index + 1;
        const kind = specials[cell]?.kind;
        if (!kind) {
          return (
            <text class="goose-number" x={x} y={y + cellWidth * 0.15} font-size={cellWidth * 0.42}>
              {cell}
            </text>
          );
        }
        return (
          <g>
            <image
              href={artUrl('figure', kind)}
              x={x - cellWidth * 0.32}
              y={y - cellWidth * 0.16}
              width={cellWidth * 0.64}
              height={cellWidth * 0.6}
            />
            <text
              class="goose-number goose-number-special"
              x={x}
              y={y - cellWidth * 0.17}
              font-size={cellWidth * 0.3}
              stroke-width={cellWidth * 0.048}
            >
              {cell}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

type GooseBoardProps = {
  size: GameSize;
  seats?: Seat[];
  positions?: number[];
  motion?: PawnMotion;
  arrivedSeat?: number;
  restingSeats?: boolean[];
};

/**
 * Goose board of a size and, when given, the players on their cells. Decorative.
 */
export function GooseBoard({ size, ...players }: GooseBoardProps) {
  return (
    <PathBoard shape={gooseShape(size)} {...players}>
      <Artwork kind="board" id="goose-farm" />
      <GooseDrawing size={size} />
    </PathBoard>
  );
}
