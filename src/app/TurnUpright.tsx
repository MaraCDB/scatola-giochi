import { TEXT } from '../content/text.it';

/**
 * Notice over the whole screen that asks to turn the phone upright, drawn for who cannot read yet.
 */
export function TurnUpright() {
  return (
    <div class="turn-upright" role="status">
      <svg viewBox="-54 -54 108 108" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <g class="turn-upright-phone" stroke="#2d211a" stroke-width="3">
          <rect x="-19" y="-36" width="38" height="72" rx="8" fill="#ef8a2b" />
          <rect x="-14" y="-27" width="28" height="50" rx="2" fill="#fff" />
          <circle cy="29.5" r="3" fill="#fff" />
        </g>
        <path d="M15.4-42.3A45 45 0 0 1 44.3-7.8M36.6-14.2l7.7 6.4 5-8.7" fill="none" stroke="#fff" stroke-width="5" />
      </svg>
      <p>{TEXT.turnUpright}</p>
    </div>
  );
}
