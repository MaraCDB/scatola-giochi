const images = import.meta.glob<string>('../assets/art/*/*.webp', { eager: true, query: '?url', import: 'default' });

export type ArtKind = 'item' | 'avatar' | 'pawn' | 'background' | 'sheet' | 'board' | 'figure' | 'sign';

/**
 * URL of the image at `src/assets/art/<kind>/<id>.webp`, or undefined while that file is missing.
 */
export function artUrl(kind: ArtKind, id: string): string | undefined {
  return images[`../assets/art/${kind}/${id}.webp`];
}
