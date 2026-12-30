import { useRef, useState } from 'preact/hooks';
import { sheetAddress } from '../../app/router';
import { SHEETS } from '../../content/sheets';
import { TEXT } from '../../content/text.it';
import type { Profile, SheetId } from '../../data/model';
import { lidStyle } from '../../data/profiles';
import { useAppData } from '../../data/store-context';
import { BoxFrame } from '../../ui/BoxFrame';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { MuteButton } from '../../ui/MuteButton';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { PrintPage } from './PrintPage';
import { SheetText } from './SheetText';
import '../screens.css';
import '../../games/shared/game-screen.css';
import './drawer.css';
import './sheet.css';

const PRINT_AGAIN_MS = 400;
const PICTURE_WAIT_MS = 3000;

function isIPhoneHomeApp() {
  return (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function whenPictureSettles(picture: HTMLImageElement | null, action: () => void) {
  if (!picture || picture.complete) {
    action();
    return;
  }
  const waiting = new AbortController();
  function settle() {
    waiting.abort();
    clearTimeout(waitLimit);
    action();
  }
  const waitLimit = setTimeout(settle, PICTURE_WAIT_MS);
  picture.addEventListener('load', settle, { signal: waiting.signal });
  picture.addEventListener('error', settle, { signal: waiting.signal });
}

function SafariNotice({ id, isLeftoverTap }: { id: SheetId; isLeftoverTap(): boolean }) {
  const addressElement = useRef<HTMLParagraphElement>(null);
  const [message, setMessage] = useState<string>(TEXT.openInSafari);
  const address = `${window.location.origin}${window.location.pathname}${sheetAddress(id)}`;

  async function copy() {
    if (isLeftoverTap()) return;
    const element = addressElement.current!;
    try {
      await navigator.clipboard.writeText(address);
      setMessage(TEXT.copied);
    } catch {
      window.getSelection()?.selectAllChildren(element);
      setMessage(TEXT.copyByHand);
    }
  }

  return (
    <div class="safari-notice">
      <p class="safari-message" role="status">
        {message}
      </p>
      <p ref={addressElement} class="safari-address">
        {address}
      </p>
      <ChildButton class="copy-button" label={TEXT.copy} onPress={() => void copy()}>
        {TEXT.copy}
      </ChildButton>
    </div>
  );
}

type SheetScreenProps = {
  id: SheetId;
  profile: Profile | null;
  onBack(): void;
};

/**
 * A printable sheet, open for the adult to read and print. Without a `profile` it lies in the box of the lid.
 * `onBack` is called only once.
 */
export function SheetScreen({ id, profile, onBack }: SheetScreenProps) {
  const closedBoxStyle = lidStyle(useAppData());
  const boxStyle = profile?.boxStyle ?? closedBoxStyle;
  const focusTarget = useViewFocus(id, profile === null);
  const isLeftoverTap = useTapSettle(id);
  const hasLeft = useRef(false);
  const printPage = useRef<HTMLDivElement>(null);
  const printReadyAt = useRef(0);

  function goBack() {
    if (hasLeft.current || isLeftoverTap()) return;
    hasLeft.current = true;
    onBack();
  }

  function printNow() {
    if (hasLeft.current || !printPage.current) return;
    try {
      window.print();
    } finally {
      printReadyAt.current = performance.now() + PRINT_AGAIN_MS;
    }
  }

  function print() {
    if (hasLeft.current || isLeftoverTap() || performance.now() < printReadyAt.current) return;
    printReadyAt.current = Infinity;
    whenPictureSettles(printPage.current!.querySelector('img'), printNow);
  }

  return (
    <main class="screen game-screen drawer-screen sheet-screen" data-box-style={boxStyle}>
      <BoxFrame boxStyle={boxStyle} frame={profile?.frame ?? 'plain'} background="plain">
        <ChildButton class="game-home" label={TEXT.back} onPress={goBack}>
          <Icon name="back" />
        </ChildButton>
        <MuteButton isLeftoverTap={isLeftoverTap} />
        <div class="sheet-body">
          <div ref={focusTarget} class="open-sheet" role="region" aria-label={SHEETS[id].title} tabIndex={0}>
            {isIPhoneHomeApp() && <SafariNotice id={id} isLeftoverTap={isLeftoverTap} />}
            <SheetText id={id} />
          </div>
          <ChildButton class="print-button" label={TEXT.print} onPress={print}>
            <Icon name="print" />
            {TEXT.print}
          </ChildButton>
        </div>
      </BoxFrame>
      <PrintPage id={id} pageRef={printPage} />
    </main>
  );
}
