import type { ComponentChild } from 'preact';

const INK = 'var(--ink, #2d211a)';
const A = 'var(--a, #ef8a2b)';
const B = 'var(--b, #d63a3a)';
const C = 'var(--c, #2f8f83)';
const W = 'var(--w, #fff)';
const LINE_WIDTH = 'var(--sw, 2.5)';
const PLACEHOLDER = 'var(--line, #6f7a82)';

const outline = { stroke: INK, 'stroke-width': LINE_WIDTH, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

const SHEET_INK = '#2d211a';
const coloringOutline = { ...outline, stroke: '#000', 'stroke-width': 1.8, fill: '#fff' } as const;
const sheetOutline = { ...outline, stroke: SHEET_INK, 'stroke-width': 3, transform: 'translate(0 10) scale(0.8333)' } as const;

const coconutBall = (x: number, y: number) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="15" fill="#fffdf5" />
    <path fill="none" stroke="#d9c49a" stroke-width="2" d="m-8-4 4-3M2-9l5 2M-5 6l5 1M5 1l4 4" />
  </g>
);

const cushion = (x: number, y: number, color: string) => (
  <path fill={color} d={`M${x} ${y}q12 4 24 0-4 10 0 20-12-4-24 0 4-10 0-20z`} />
);

const yogurtGlass = (x: number) => (
  <g transform={`translate(${x} 0)`}>
    <path fill="#d8eef7" stroke="none" d="M0 8h44l-6 78H6z" />
    <path fill="#fffdf5" stroke="none" d="M1 18h42l-5 68H6z" />
    <g fill="none" stroke-linecap="butt" stroke-width="9">
      <path stroke="#3f62b5" d="M2 30h40" />
      <path stroke="#6cb04a" d="M3 46h38" />
      <path stroke="#ffd23f" d="M4.5 62h35" />
      <path stroke="#e2472f" d="M5.5 80h33" />
    </g>
    <path fill="none" d="M0 8h44l-6 78H6z" />
  </g>
);

export const DRAFT_ART: Partial<Record<string, ComponentChild>> = {
  cat: (
    <g {...outline}>
      <path fill={A} d="M22 46 18 14l20 13q12-4 24 0l20-13-4 32q7 40-28 41-35-1-28-41z" />
      <path fill={W} d="M36 62q14-10 28 0 2 16-14 16T36 62z" />
      <path fill={B} d="M45 60h10l-5 6z" />
      <path fill="none" d="M50 66v5M50 71q-6 6-10 1M50 71q6 6 10 1M30 62 12 58M30 68 13 72M70 62l18-4M70 68l17 4" />
      <g stroke="none" fill={INK}>
        <circle cx="38" cy="49" r="4" />
        <circle cx="62" cy="49" r="4" />
      </g>
    </g>
  ),
  yarn: (
    <g {...outline}>
      <circle cx="47" cy="49" r="33" fill={B} />
      <path fill="none" d="M20 32q30 4 46 45M31 21q32 12 44 44M15 48q22 6 34 33M74 30Q44 34 26 72M79 45q-26 4-39 35M72 72q8 16 22 9" />
    </g>
  ),
  die: (
    <g {...outline}>
      <path fill={W} d="M50 12 86 30 50 49 14 30z" />
      <path fill={A} d="M14 30 50 49v41L14 70z" />
      <path fill={B} d="M86 30 50 49v41l36-20z" />
      <g stroke="none" fill={INK}>
        <ellipse cx="50" cy="30" rx="7" ry="4" />
        <ellipse cx="25" cy="48" rx="4" ry="5" />
        <ellipse cx="39" cy="71" rx="4" ry="5" />
        <ellipse cx="61" cy="58" rx="4" ry="5" />
        <ellipse cx="68" cy="65" rx="4" ry="5" />
        <ellipse cx="76" cy="71" rx="4" ry="5" />
      </g>
    </g>
  ),
  cow: (
    <g {...outline}>
      <path fill={A} d="M30 26q-13-3-12-16 9 7 20 9zM70 26q13-3 12-16-9 7-20 9z" />
      <path fill={W} d="M28 34Q12 26 7 39q8 13 21 9zM72 34q16-8 21 5-8 13-21 9z" />
      <path fill={W} d="M28 27q22-14 44 0 5 24-3 42H31q-8-18-3-42z" />
      <path fill={C} d="M53 21q12 0 19 7 3 14-3 24-17-2-16-31z" />
      <path fill={B} d="M27 71q23-19 46 0 2 19-23 19T27 71z" />
      <g stroke="none" fill={INK}>
        <circle cx="39" cy="45" r="4" />
        <circle cx="61" cy="45" r="4" />
        <circle cx="42" cy="74" r="3" />
        <circle cx="58" cy="74" r="3" />
      </g>
    </g>
  ),
  dragon: (
    <g {...outline}>
      <path fill={B} d="M57 44 92 18l-5 38-24 8z" />
      <path fill={A} d="m22 20 4-14 9 11 8-12 6 16z" />
      <path fill={C} d="M9 40q2-23 27-23 24 0 24 25 17 10 16 28 9 3 15-5 2 23-22 24H30q-6-14 5-29-26 4-26-20z" />
      <path fill={A} d="M36 89q-3-14 8-27 16 9 16 27z" />
      <path fill="none" d="M13 49q11 5 21 0" />
      <g stroke="none" fill={INK}>
        <circle cx="33" cy="33" r="4.5" />
        <circle cx="14" cy="39" r="2" />
      </g>
    </g>
  ),
  crown: (
    <g {...outline}>
      <path fill={A} d="M14 78 9 30l22 19 19-32 19 32 22-19-5 48z" />
      <path fill={B} d="M14 72h72v13H14z" />
      <circle cx="50" cy="57" r="7" fill={C} />
      <circle cx="29" cy="61" r="4.5" fill={W} />
      <circle cx="71" cy="61" r="4.5" fill={W} />
    </g>
  ),
  rocket: (
    <g {...outline}>
      <path fill={A} d="M40 74q10 26 20 0z" />
      <path fill={C} d="M33 50 16 72l19 1zM67 50l17 22-19 1z" />
      <path fill={W} d="M50 6q24 26 15 69H35Q26 32 50 6z" />
      <path fill={B} d="M50 6q11 11 15 25H35Q39 17 50 6z" />
      <circle cx="50" cy="46" r="8" fill={C} />
    </g>
  ),
  fish: (
    <g {...outline}>
      <path fill={C} d="M66 50 92 28v44zM8 50q30-42 62 0-32 42-62 0z" />
      <circle cx="26" cy="46" r="4" fill={INK} />
    </g>
  ),
  car: (
    <g {...outline}>
      <path fill={B} d="M7 68V50l18-4 12-19h30l13 20 13 5v16z" />
      <circle cx="28" cy="69" r="10" fill={W} />
      <circle cx="72" cy="69" r="10" fill={W} />
    </g>
  ),
  backpack: (
    <g {...outline}>
      <path fill="none" d="M37 24q0-14 13-14t13 14" />
      <rect x="19" y="22" width="62" height="69" rx="22" fill={C} />
      <rect x="30" y="55" width="40" height="28" rx="9" fill={A} />
      <path fill="none" d="M30 66h40" />
    </g>
  ),
  drawer: (
    <g {...outline}>
      <path fill="#7b4a1e" d="M10 34h80v14H10z" />
      <path fill={W} d="m24 12 26-4 4 40H27z" />
      <path fill={W} d="m46 14 30 4-6 32H42z" />
      <path fill="none" stroke={C} d="m52 26 14 2M51 33l12 2" />
      <circle cx="35" cy="24" r="6" fill="#ffd23f" />
      <rect x="4" y="44" width="92" height="46" rx="6" fill="#d98b3a" />
      <path fill="#ffe27a" d="M36 66a14 10 0 0 0 28 0z" />
    </g>
  ),
  'coloring-1': (
    <g {...coloringOutline}>
      <path d="M28 82c-14 2-17-8-14-20 2-10-10-12-11-1-3 20 6 33 25 31z" />
      <path d="M24 92c-6-20 2-38 17-38s23 18 17 38z" />
      <path fill="none" d="M35 92V76M47 92V76" />
      <path d="M20 36 17 10l15 10q9-3 18 0l15-10-3 26q4 26-21 27-25-1-21-27z" />
      <path d="M37 45h8l-4 5z" />
      <path fill="none" d="M41 50v3M41 53q-5 5-8 1M41 53q5 5 8 1M26 47l-14-3M26 52l-13 3M56 47l14-3M56 52l13 3" />
      <g fill="#000" stroke="none">
        <circle cx="32" cy="38" r="3" />
        <circle cx="50" cy="38" r="3" />
      </g>
      <circle cx="79" cy="77" r="15" />
      <path fill="none" d="M67 68q14 2 21 21M72 64q15 3 20 18M65 77q10 3 15 15M91 69q-15 1-22 18M94 77q-10 0-17 15M90 87q8 5 6 9-9 4-16 0" />
    </g>
  ),
  'coloring-2': (
    <g {...coloringOutline}>
      <path d="M56 16V6l8 3-8 3M87 16V6l8 3-8 3" />
      <path d="M60 90V46h5v5h5v-5h5v5h5v-5h5v44z" />
      <path d="M50 34h13v56H50zM81 34h13v56H81zM46.5 34l10-19 10 19zM77.5 34l10-19 10 19z" />
      <path d="M66 90V74a6 6 0 0 1 12 0v16zM54 50v-4a2.5 2.5 0 0 1 5 0v4zM85 50v-4a2.5 2.5 0 0 1 5 0v4z" />
      <path d="M15 66 3 50q-2 12 1 22 6-3 12 1zM41 66l12-16q2 12-1 22-6-3-12 1z" />
      <path d="M18 86c-7 1-9-2-8-6l4 1-7-9-5 10 4-1c-2 9 3 13 12 11z" />
      <path d="M14 92c-4-20 2-36 14-36s18 16 14 36z" />
      <path d="M21 92c-2-17 1-26 7-26s9 9 7 26z" />
      <path fill="none" d="M21 75h14M20.5 83h15" />
      <path d="M18 34 15 20l8 5 5-10 5 10 8-5-3 14z" />
      <ellipse cx="28" cy="43" rx="18" ry="16" />
      <ellipse cx="28" cy="50" rx="11" ry="7" />
      <path fill="none" d="M23 52q5 3 10 0" />
      <ellipse cx="18" cy="92" rx="6" ry="3.5" />
      <ellipse cx="38" cy="92" rx="6" ry="3.5" />
      <g fill="#000" stroke="none">
        <circle cx="20" cy="38" r="2.5" />
        <circle cx="36" cy="38" r="2.5" />
        <circle cx="25" cy="47" r="1" />
        <circle cx="31" cy="47" r="1" />
      </g>
    </g>
  ),
  'recipe-1': (
    <g {...sheetOutline}>
      <ellipse cx="60" cy="74" rx="52" ry="15" fill="#6db7d8" />
      <ellipse cx="60" cy="70" rx="40" ry="9" fill="#d8eef7" />
      {coconutBall(40, 58)}
      {coconutBall(80, 58)}
      {coconutBall(60, 62)}
      {coconutBall(50, 36)}
      {coconutBall(72, 36)}
    </g>
  ),
  'recipe-2': (
    <g {...sheetOutline}>
      {yogurtGlass(10)}
      {yogurtGlass(66)}
    </g>
  ),
  'craft-1': (
    <g {...sheetOutline}>
      <path fill="none" stroke-width="10" d="M78 76q26 4 22-24" />
      <path fill="none" stroke="#ef8a2b" stroke-width="5" d="M78 76q26 4 22-24" />
      <path fill="#ef8a2b" d="M38 10q22 20 44 0v72q-22 14-44 0z" />
      <path fill="#c96a17" d="M38 10q22 20 44 0-22 6-44 0z" />
      <path fill="#fff3d6" d="M48 62q12-8 24 0v18q-12 5-24 0z" />
      <path fill="#d63a3a" d="M56 45h8l-4 5z" />
      <path fill="none" stroke-width="2.4" d="M60 50q-5 6-9 1M60 50q5 6 9 1M44 47l-14-3M44 51l-13 3M76 47l14-3M76 51l13 3" />
      <g stroke="none" fill={SHEET_INK}>
        <circle cx="51" cy="38" r="4" />
        <circle cx="69" cy="38" r="4" />
      </g>
    </g>
  ),
  'craft-2': (
    <g {...sheetOutline}>
      <g transform="rotate(-9 34 48)">
        <rect x="12" y="20" width="42" height="56" rx="5" fill="#c1935f" />
        <path fill="none" stroke="#8d6336" stroke-width="2.5" d="M20 30h26M20 40h26M20 50h26M20 60h26" />
      </g>
      <g transform="rotate(7 84 48)">
        <rect x="62" y="20" width="42" height="56" rx="5" fill="#fffdf5" />
        <path fill="#ffd23f" d="m83 32 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" />
      </g>
    </g>
  ),
  'together-1': (
    <g {...sheetOutline}>
      {cushion(8, 62, '#2b7fc4')}
      {cushion(33, 66, '#ffd23f')}
      {cushion(57, 56, '#e2472f')}
      {cushion(46, 32, '#6cb04a')}
      {cushion(64, 10, '#f28c28')}
      <path fill="#3f9d4f" d="M92 24q-3-15 11-15t13 14-14 13-10-12z" />
      <circle cx="106" cy="19" r="2.4" fill={SHEET_INK} />
      <path fill="none" stroke="#e2472f" d="M100 36v9l-4 5M100 45l4 5" />
    </g>
  ),
  'together-2': (
    <g {...sheetOutline}>
      <circle cx="24" cy="28" r="15" fill="#e2472f" />
      <path fill="#ffd23f" d="m84 12 16 28H68z" />
      <rect x="10" y="56" width="28" height="28" rx="4" fill="#2b7fc4" />
      <path stroke-width="12" d="m80 70 18 16" />
      <circle cx="62" cy="54" r="24" fill="#d8eef7" />
      <path fill="#6cb04a" d="M48 58q2-20 28-18-2 26-28 18z" />
      <path fill="none" d="m48 60 16-12" />
    </g>
  ),
};

export const PLACEHOLDER_ART: Partial<Record<string, ComponentChild>> = {
  hen: (
    <path fill={PLACEHOLDER} d="M12 36q22 24 40 6 0-22 14-22 0-14 8-8 8-4 7 10 5 3 5 10l9 6-10 5q6 40-27 42l3 9H49l2-9H41l-3 9H26l7-11Q10 72 12 36z" />
  ),
  castle: (
    <path fill={PLACEHOLDER} d="M12 90V18h10v9h6v-9h10v26h8V32h8v12h8V18h10v9h6v-9h10v72H60V72a10 10 0 0 0-20 0v18z" />
  ),
  rainbow: <path fill={PLACEHOLDER} d="M5 76a45 45 0 0 1 90 0H72a22 22 0 0 0-44 0z" />,
  rabbit: (
    <g fill={PLACEHOLDER}>
      <ellipse cx="36" cy="30" rx="10" ry="25" />
      <ellipse cx="64" cy="30" rx="10" ry="25" />
      <circle cx="50" cy="65" r="28" />
    </g>
  ),
};

export const UNKNOWN_PLACEHOLDER = <circle cx="50" cy="50" r="38" fill={PLACEHOLDER} />;
