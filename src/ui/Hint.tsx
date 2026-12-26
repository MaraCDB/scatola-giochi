import fingerUrl from '../assets/hint/ditino.webp';
import './hint.css';

/**
 * Pointing finger whose tip stands on the centre of the positioned element that holds it. Decorative.
 */
export function Hint() {
  return <img class="hint" src={fingerUrl} alt="" aria-hidden="true" />;
}
