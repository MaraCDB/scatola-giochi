import { useId } from 'preact/hooks';
import type { PawnFigure, PawnId, Seat } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { Icon } from '../../ui/Icon';
import './seat-pawn.css';

export type SeatPicture = 'avatar' | 'pawn';

export const SEAT_COLORS = [
  { face: '#e2472f', edge: '#a92f1d', ink: '#fff' },
  { face: '#2b7fc4', edge: '#1d5a8e', ink: '#fff' },
  { face: '#ffc61a', edge: '#c08f08', ink: '#141414' },
  { face: '#3f9d4f', edge: '#2a7038', ink: '#fff' },
];

type Plate = { left: number; right: number; bottom: number };

const PAWN_PLATES: Record<PawnFigure, Plate> = {
  car: { left: 6.3, right: 93.4, bottom: 81.4 },
  castle: { left: 7.2, right: 92.6, bottom: 93.6 },
  cat: { left: 18, right: 80.9, bottom: 93.6 },
  cow: { left: 20.7, right: 93.6, bottom: 91.2 },
  dragon: { left: 11.3, right: 88.3, bottom: 93.6 },
  hen: { left: 24.8, right: 74, bottom: 93.8 },
  rabbit: { left: 23.8, right: 75.8, bottom: 93.8 },
  rocket: { left: 25.4, right: 74.6, bottom: 93.8 },
};
const AVATAR_PLATE: Plate = { left: 17, right: 83, bottom: 101 };
const TOKEN_PLATE: Plate = { left: 10, right: 90, bottom: 0 };

const FRAME = 106;
const BASE_BOTTOM = 104.8;
const BASE_DEPTH = 11;
const BASE_TILT = 0.33;
const OUTLINE_MARGIN = 1;
const SHADOW_SHIFT = { x: 3, y: 3 };

const plateOf = (pawn: PawnId) => PAWN_PLATES[pawn.split('-')[1] as PawnFigure];
const toFramePercent = (length: number) => `${(length / FRAME) * 100}%`;

type BaseProps = { index: number; plate: Plate; hasTopFace?: boolean; isCropped?: boolean };

function Base({ index, plate, hasTopFace, isCropped }: BaseProps) {
  const gradientId = useId();
  const { face, edge } = SEAT_COLORS[index % SEAT_COLORS.length];
  const radiusX = (plate.right - plate.left) / 2;
  const radiusY = radiusX * BASE_TILT;
  const centerX = FRAME / 2;
  const centerY = BASE_BOTTOM - BASE_DEPTH - radiusY;
  const arc = `a${radiusX} ${radiusY} 0 0 0`;
  const outline = `M${centerX - radiusX} ${centerY}v${BASE_DEPTH}${arc} ${2 * radiusX} 0v${-BASE_DEPTH}${arc} ${-2 * radiusX} 0Z`;
  const viewBox = isCropped
    ? [
        centerX - radiusX - OUTLINE_MARGIN,
        centerY - radiusY - OUTLINE_MARGIN,
        2 * (radiusX + OUTLINE_MARGIN),
        2 * (radiusY + OUTLINE_MARGIN) + BASE_DEPTH,
      ].join(' ')
    : `0 0 ${FRAME} ${FRAME}`;

  return (
    <svg class="seat-base" viewBox={viewBox} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId}>
          <stop offset="0" stop-color={edge} />
          <stop offset=".25" stop-color={face} />
          <stop offset="1" stop-color={edge} />
        </linearGradient>
      </defs>
      {!isCropped && (
        <ellipse
          class="seat-shadow"
          cx={centerX + SHADOW_SHIFT.x}
          cy={centerY + BASE_DEPTH + SHADOW_SHIFT.y}
          rx={radiusX}
          ry={radiusY}
          fill="#0005"
        />
      )}
      <path d={outline} fill={`url(#${gradientId})`} stroke="#141414" stroke-width="1.5" />
      {hasTopFace && (
        <ellipse cx={centerX} cy={centerY} rx={radiusX} ry={radiusY} fill={face} stroke="#141414" stroke-width="1.5" />
      )}
    </svg>
  );
}

/**
 * Round base without a figure, in the colour of the seat index. Decorative.
 */
export function SeatBase({ index }: { index: number }) {
  return <Base index={index} plate={TOKEN_PLATE} hasTopFace isCropped />;
}

type SeatPawnProps = { seat: Seat; index: number; picture: SeatPicture; active?: boolean };

/**
 * A seat at a game: its avatar or its pawn, standing on a round base whose colour follows the seat index. Decorative.
 */
export function SeatPawn({ seat, index, picture, active }: SeatPawnProps) {
  const isAvatar = picture === 'avatar';
  const plate = isAvatar ? AVATAR_PLATE : plateOf(seat.pawn);
  const figurePlace = {
    '--figure-left': toFramePercent((FRAME - plate.left - plate.right) / 2),
    '--figure-top': toFramePercent(BASE_BOTTOM - BASE_DEPTH - plate.bottom),
  };

  return (
    <span class="seat-pawn" data-seat={index} data-active={active ? true : undefined} style={figurePlace} aria-hidden="true">
      <Base index={index} plate={plate} hasTopFace={isAvatar} />
      <Artwork kind={picture} id={seat[picture]} />
      {seat.kind === 'bot' && (
        <span class="seat-robot">
          <Icon name="robot" />
        </span>
      )}
    </span>
  );
}
