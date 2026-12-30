import { SHEETS, type Sheet } from '../../content/sheets';
import { TEXT } from '../../content/text.it';
import type { SheetId } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { Icon } from '../../ui/Icon';
import './sheet.css';

function SheetInstructions({ sheet }: { sheet: Exclude<Sheet, { kind: 'coloring' }> }) {
  return (
    <>
      {sheet.kind === 'recipe' && (
        <p class="sheet-alert">
          <strong>{TEXT.allergens(sheet.allergens)}</strong>
          {sheet.allergenNote}
        </p>
      )}
      {sheet.kind !== 'recipe' && sheet.scissors && (
        <p class="sheet-alert sheet-alert-adult">
          <Icon name="scissors" />
          <span>
            <strong>{TEXT.adultNeeded}</strong>
            {TEXT.adultScissors}
          </span>
        </p>
      )}
      <section class="sheet-needs">
        <h2>{TEXT.sheetNeeds}</h2>
        <ul role="list">
          {sheet.needs.map((need) => (
            <li key={need}>{need}</li>
          ))}
        </ul>
      </section>
      <section class="sheet-steps">
        <h2>{TEXT.sheetSteps}</h2>
        <ol role="list">
          {sheet.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <p class="sheet-note">{sheet.note}</p>
    </>
  );
}

/**
 * The content of a printable sheet, the same on the screen and on paper.
 */
export function SheetText({ id }: { id: SheetId }) {
  const sheet = SHEETS[id];

  return (
    <article class="sheet-text" data-kind={sheet.kind}>
      <h1>{sheet.title}</h1>
      {sheet.kind !== 'coloring' && <p class="sheet-facts">{sheet.facts}</p>}
      <div class="sheet-picture">
        <Artwork kind="sheet" id={id} />
      </div>
      {sheet.kind !== 'coloring' && <SheetInstructions sheet={sheet} />}
    </article>
  );
}
