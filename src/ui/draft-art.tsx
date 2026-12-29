import type { ComponentChild } from 'preact';

const INK = 'var(--ink, #2d211a)';
const A = 'var(--a, #ef8a2b)';
const B = 'var(--b, #d63a3a)';
const C = 'var(--c, #2f8f83)';
const W = 'var(--w, #fff)';
const LINE_WIDTH = 'var(--sw, 2.5)';
const PLACEHOLDER = 'var(--line, #6f7a82)';

const outline = { stroke: INK, 'stroke-width': LINE_WIDTH, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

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

export const SHEET_PLACEHOLDER = <path fill={PLACEHOLDER} d="M22 8h40l18 18v66H22z" />;

export const UNKNOWN_PLACEHOLDER = <circle cx="50" cy="50" r="38" fill={PLACEHOLDER} />;
