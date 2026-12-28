import { GOOSE_DRAWING, type GooseSpecial } from '../../content/goose-boards';
import { TEXT } from '../../content/text.it';
import { Artwork } from '../../ui/Artwork';
import { useTapSettle } from '../../ui/useTapSettle';
import './special-card.css';

type SpecialCardProps = { special: GooseSpecial; roll: number; onClose(): void };

/**
 * Big picture of a special cell with its phrase, on a sheet that covers the board area and closes on a tap, except
 * one made as it appears. Decorative: the phrase is already part of the turn news.
 */
export function SpecialCard({ special, roll, onClose }: SpecialCardProps) {
  const [exclamation, instruction] = TEXT.gooseSpecial(special, roll);
  const isLeftoverTap = useTapSettle('card');

  function tapSheet() {
    if (!isLeftoverTap()) onClose();
  }

  return (
    <div class="special-sheet" aria-hidden="true" onClick={tapSheet}>
      <div class="special-frame" style={{ '--board-ratio': GOOSE_DRAWING.width / GOOSE_DRAWING.height }}>
        <div class="special-card">
          <Artwork kind="figure" id={special.kind} />
          <p>
            <span>{exclamation}</span>
            <span>{instruction}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
