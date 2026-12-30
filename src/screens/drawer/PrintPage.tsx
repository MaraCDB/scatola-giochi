import type { Ref } from 'preact';
import { createPortal } from 'preact/compat';
import { TEXT } from '../../content/text.it';
import type { SheetId } from '../../data/model';
import { SheetText } from './SheetText';
import './print-sheet.css';

/**
 * The A4 page of a sheet, invisible on the screen. While it is there, it is the only thing the browser prints.
 */
export function PrintPage({ id, pageRef }: { id: SheetId; pageRef?: Ref<HTMLDivElement> }) {
  return createPortal(
    <div ref={pageRef} class="print-page">
      <SheetText id={id} />
      <p class="print-foot">
        {TEXT.appName} · {TEXT.gameAddress}
      </p>
    </div>,
    document.body,
  );
}
