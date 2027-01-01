import { hslToHex, hexToHsl, ensureContrast, bestOn, clamp } from './color.js';

export const BASE_KEYS = ['primary', 'secondary', 'accent', 'neutral'];

const HARMONIES = {
  analogous: [30, -30],
  complementary: [180, 30],
  triadic: [120, 240],
  split: [150, 210],
};

export const HARMONY_NAMES = Object.keys(HARMONIES);

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Generate the four base colours, keeping any that are locked. */
export function generateBase(current, locked, harmony = 'random') {
  const scheme = harmony === 'random' ? pick(Object.keys(HARMONIES)) : harmony;
  const [o1, o2] = HARMONIES[scheme];

  // Anchor on the locked primary if there is one, so the rest stays in harmony with it.
  const h = locked.primary ? hexToHsl(current.primary).h : rand(0, 360);
  const s = rand(55, 85);

  const next = {
    primary: hslToHex({ h, s, l: rand(40, 52) }),
    secondary: hslToHex({ h: h + o1, s: s * rand(0.6, 0.9), l: rand(38, 55) }),
    accent: hslToHex({ h: h + o2, s: clamp(s + 10, 0, 95), l: rand(50, 60) }),
    neutral: hslToHex({ h: h + rand(-10, 10), s: rand(6, 16), l: 50 }),
  };

  const out = {};
  for (const k of BASE_KEYS) out[k] = locked[k] ? current[k] : next[k];
  return { base: out, harmony: scheme };
}

// Status hues, pulled a little toward the primary hue so they feel related.
const STATUS = { success: 145, warning: 38, error: 4, info: 210 };

function pullHue(target, toward, amount = 0.12) {
  const diff = ((toward - target + 540) % 360) - 180;
  return target + diff * amount;
}

/** Derive every practical token from the base colours for a given mode. */
export function deriveTokens(base, mode = 'light') {
  const p = hexToHsl(base.primary);
  const n = hexToHsl(base.neutral);
  const ns = clamp(n.s, 3, 20);
  const dark = mode === 'dark';

  const bg = hslToHex({ h: n.h, s: ns * 0.6, l: dark ? 8 : 98 });
  const surface = hslToHex({ h: n.h, s: ns * 0.5, l: dark ? 12 : 100 });
  const surfaceAlt = hslToHex({ h: n.h, s: ns * 0.7, l: dark ? 17 : 95 });
  const border = hslToHex({ h: n.h, s: ns, l: dark ? 26 : 87 });

  // Text can sit on any of these, so it's solved against all of them.
  const surfaces = [bg, surface, surfaceAlt];
  const text = ensureContrast({ h: n.h, s: ns + 4, l: dark ? 95 : 14 }, surfaces, 7);
  const textMuted = ensureContrast({ h: n.h, s: ns, l: dark ? 68 : 42 }, surfaces, 4.5);

  // Brand colours: in dark mode lift them so they hold up on dark surfaces.
  const brand = (hex) => {
    if (!dark) return hex;
    const c = hexToHsl(hex);
    return ensureContrast({ ...c, l: Math.max(c.l, 55) }, bg, 4.5);
  };
  const primary = brand(base.primary);
  const secondary = brand(base.secondary);
  const accent = brand(base.accent);

  // Primary used as text/link must pass on every surface.
  const link = ensureContrast(hexToHsl(primary), surfaces, 4.5);
  // Focus rings and other non-text UI need 3:1 against what's next to them.
  const focus = ensureContrast(hexToHsl(primary), surfaces, 3);

  const tokens = {
    background: bg,
    surface,
    'surface-alt': surfaceAlt,
    border,
    text,
    'text-muted': textMuted,
    primary,
    'on-primary': bestOn(primary),
    secondary,
    'on-secondary': bestOn(secondary),
    accent,
    'on-accent': bestOn(accent),
    link,
    focus,
  };

  const statusSat = clamp(p.s, 55, 80);
  for (const [name, hue] of Object.entries(STATUS)) {
    const h = pullHue(hue, p.h);
    // Solid: for icons, buttons, borders. Must pass 3:1 (non-text UI).
    const solid = ensureContrast({ h, s: statusSat, l: dark ? 55 : 45 }, surface, 3);
    // Subtle: tinted background for banners, with readable text on top.
    const subtle = hslToHex({ h, s: statusSat * 0.6, l: dark ? 16 : 94 });
    // Text: readable on the subtle tint and on plain surfaces (e.g. a red "Delete" link).
    const fg = ensureContrast({ h, s: statusSat, l: dark ? 80 : 28 }, [subtle, surface, bg], 4.5);
    tokens[name] = solid;
    tokens[`on-${name}`] = bestOn(solid);
    tokens[`${name}-subtle`] = subtle;
    tokens[`${name}-text`] = fg;
  }
  return tokens;
}

/**
 * Every foreground/background combination the tokens are meant for, grouped.
 * `bgs` lists each background the foreground is used on; the check reports the
 * worst of them. `kind: 'ui'` marks non-text pairs, which need 3:1.
 */
const STATUS_NAMES = Object.keys(STATUS);
export const CONTRAST_GROUPS = [
  ['Text', [
    { fg: 'text', bgs: ['background', 'surface', 'surface-alt'] },
    { fg: 'text-muted', bgs: ['background', 'surface', 'surface-alt'] },
    { fg: 'link', bgs: ['background', 'surface', 'surface-alt'] },
  ]],
  ['Brand', [
    { fg: 'on-primary', bgs: ['primary'] },
    { fg: 'on-secondary', bgs: ['secondary'] },
    { fg: 'on-accent', bgs: ['accent'] },
  ]],
  ['Status', [
    ...STATUS_NAMES.map((s) => ({ fg: `on-${s}`, bgs: [s] })),
    ...STATUS_NAMES.map((s) => ({ fg: `${s}-text`, bgs: [`${s}-subtle`, 'surface', 'background'] })),
  ]],
  ['Non-text', [
    { fg: 'focus', bgs: ['background', 'surface', 'surface-alt'], kind: 'ui' },
    ...STATUS_NAMES.map((s) => ({ fg: s, bgs: ['surface'], kind: 'ui' })),
  ]],
];

export function toCssVars(light, dark) {
  const block = (t) => Object.entries(t).map(([k, v]) => `  --color-${k}: ${v};`).join('\n');
  return `:root {\n${block(light)}\n}\n\n[data-theme="dark"] {\n${block(dark)}\n}\n`;
}

export function toStyle(tokens) {
  return Object.fromEntries(Object.entries(tokens).map(([k, v]) => [`--color-${k}`, v]));
}
