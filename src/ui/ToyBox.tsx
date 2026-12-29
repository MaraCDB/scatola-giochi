import type { BoxStyle } from '../data/model';
import './festive.css';

const TOY_COLORS: Readonly<Record<BoxStyle, { lid: string; base: string }>> = {
  tin: { lid: '#e2b04a', base: '#c4202f' },
  cardboard: { lid: '#dcb27c', base: '#b98a55' },
  print: { lid: '#ffd21f', base: '#1f5fd0' },
};

/**
 * Closed box of one style, drawn as a toy. Decorative.
 */
export function ToyBox({ boxStyle }: { boxStyle: BoxStyle }) {
  const { lid, base } = TOY_COLORS[boxStyle];

  return (
    <svg
      class="toy-box"
      data-look={boxStyle}
      viewBox="0 0 200 150"
      stroke="#141414"
      stroke-width="4"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M22 62h156v76a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8Z" fill={base} />
      <path
        d="M100 122c-14-9-20-16-20-23a10 10 0 0 1 20-4 10 10 0 0 1 20 4c0 7-6 14-20 23Z"
        fill="#fff3d6"
        stroke-width="3"
      />
      <rect x="12" y="34" width="176" height="32" rx={boxStyle === 'print' ? 0 : 8} fill={lid} />
    </svg>
  );
}
