import type { SheetId } from '../data/model';
import { Artwork } from './Artwork';
import './sheet-paper.css';

/**
 * A printable sheet as a piece of white paper with a folded corner and its picture, which is a grey shape while
 * `isLocked`. Decorative. It has no size of its own: it fills the grid cell that holds it.
 */
export function SheetPaper({ id, isLocked }: { id: SheetId; isLocked?: boolean }) {
  return (
    <span class="page-card" data-locked={isLocked || undefined} aria-hidden="true">
      <Artwork kind="sheet" id={id} silhouette={isLocked} />
    </span>
  );
}
