import { TEXT } from '../content/text.it';
import type { StoreProblem } from '../data/store';

/**
 * Message for the adult when the saved data has a problem. Shows nothing otherwise.
 */
export function StorageWarning({ problem }: { problem: StoreProblem }) {
  if (problem === 'none') return null;
  return (
    <p class="storage-warning" role="alert">
      {TEXT.storageProblems[problem]}
    </p>
  );
}
