// Colour maths: hex <-> HSL, WCAG luminance/contrast, contrast-solving.

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/** True for a full #rrggbb hex colour. */
export const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
}

export function hslToHex({ h, s, l }) {
  h = ((h % 360) + 360) % 360;
  s = clamp(s, 0, 100) / 100;
  l = clamp(l, 0, 100) / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

export function hexToHsl(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * Nudge lightness until `hsl` reaches `ratio` against `bg`, which can be one
 * colour or a list (every background the colour will sit on). Moves away from
 * the backgrounds' lightness so the result keeps its hue. All backgrounds must
 * be on the same side (all light or all dark).
 */
export function ensureContrast(hsl, bg, ratio = 4.5) {
  const bgs = Array.isArray(bg) ? bg : [bg];
  const worst = (hex) => Math.min(...bgs.map((b) => contrast(hex, b)));
  const darker = luminance(bgs[0]) > 0.18;
  let { l } = hsl;
  for (let i = 0; i < 101; i++) {
    const hex = hslToHex({ ...hsl, l });
    if (worst(hex) >= ratio) return hex;
    l += darker ? -1 : 1;
    if (l < 0 || l > 100) break;
  }
  return darker ? '#000000' : '#ffffff';
}

/**
 * Pick whichever of two text colours reads better on `bg`. With pure black and
 * white, one of them always reaches at least 4.58:1, so the result passes AA.
 */
export function bestOn(bg, light = '#ffffff', dark = '#000000') {
  return contrast(light, bg) >= contrast(dark, bg) ? light : dark;
}

/** WCAG 2 levels for a ratio: regular text needs 4.5 (AAA 7), large text 3 (AAA 4.5). */
export function wcagLevels(ratio) {
  return {
    regular: ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Fail',
    large: ratio >= 4.5 ? 'AAA' : ratio >= 3 ? 'AA' : 'Fail',
  };
}
