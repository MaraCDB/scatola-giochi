import fingerUrl from '../assets/hint/ditino.webp';
import './hint.css';

/**
 * Pointing finger whose tip stands in the upper half of the positioned element that holds it, halfway across and a
 * quarter down, so that the hand stays on screen. Decorative.
 */
export function Hint() {
  return <img class="hint" src={fingerUrl} alt="" aria-hidden="true" />;
}
