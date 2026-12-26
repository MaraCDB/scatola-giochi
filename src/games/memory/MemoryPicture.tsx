import { MEMORY_CARD_COUNTS, type GameSize, type ItemId } from '../../data/model';
import { CardFace } from './MemoryCard';
import { useMemoryGrid } from './use-memory-grid';

/**
 * Small decorative picture of the table of a game as it lies on this screen. A card is covered when its item is
 * `null`, and all of them are without `cards`.
 */
export function MemoryPicture({ size, cards }: { size: GameSize; cards?: (ItemId | null)[] }) {
  const { columns, rows } = useMemoryGrid(size);
  const shown = cards ?? Array<null>(MEMORY_CARD_COUNTS[size]).fill(null);

  return (
    <span
      class="memory-picture"
      style={{ '--columns': columns, '--longest': Math.max(columns, rows) }}
      aria-hidden="true"
    >
      {shown.map((item, index) => (
        <span key={index} class="picture-card">
          <CardFace item={item} />
        </span>
      ))}
    </span>
  );
}
