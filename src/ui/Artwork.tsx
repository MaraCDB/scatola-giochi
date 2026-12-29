import type { PawnFigure, PawnMaterial } from '../data/model';
import { artUrl, type ArtKind } from './art-images';
import { DRAFT_ART, PLACEHOLDER_ART, SHEET_PLACEHOLDER, UNKNOWN_PLACEHOLDER } from './draft-art';
import './styles/base.css';

type ArtworkProps = { kind: ArtKind; id: string; label?: string; silhouette?: boolean };

/**
 * Picture of an item, avatar, pawn, background, sheet, board, figure or sign: the webp file when present, otherwise a
 * drawing made in code.
 * A pawn without its file is the picture of its figure, tinted with its material. Without a label it is decorative and
 * hidden from screen readers.
 */
export function Artwork({ kind, id, label, silhouette }: ArtworkProps) {
  const shared = {
    'data-kind': kind,
    'data-silhouette': silhouette ? true : undefined,
    ...(label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true }),
  };
  const url = artUrl(kind, id);

  if (url) return <img {...shared} class="artwork" src={url} alt={label ?? ''} />;
  if (kind === 'background') return <span {...shared} class="artwork scene" data-scene={id} />;
  if (kind === 'pawn') {
    const [material, figure] = id.split('-') as [PawnMaterial, PawnFigure];
    return (
      <span {...shared} class="artwork" data-material={material}>
        <Artwork kind={figure === 'rabbit' ? 'avatar' : 'item'} id={figure} />
      </span>
    );
  }

  const draft = DRAFT_ART[id];
  const placeholder = kind === 'sheet' ? SHEET_PLACEHOLDER : (PLACEHOLDER_ART[id] ?? UNKNOWN_PLACEHOLDER);

  return (
    <svg {...shared} class="artwork" viewBox="0 0 100 100" data-source={draft ? 'draft' : 'placeholder'}>
      {draft ?? placeholder}
    </svg>
  );
}
