/**
 * Heart on a won item: red when the item is among the favourites, white when not. Decorative.
 */
export function Heart({ full }: { full: boolean }) {
  return (
    <svg class="heart" viewBox="0 0 24 24" aria-hidden="true" data-full={full || undefined}>
      <path d="M12 20.5C5 15.5 2.5 12 2.5 8.4A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 9.5 1.8c0 3.6-2.5 7.1-9.5 12.1Z" />
    </svg>
  );
}
