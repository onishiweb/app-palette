import { BASE_KEYS, HARMONY_NAMES, generateBase } from './palette.js';
import { isHex } from './color.js';

// Bump the version if the saved shape changes in a way old data can't be read as.
export const STORAGE_KEY = 'palette-app:v1';

function fresh() {
  const { base, harmony } = generateBase({}, {});
  return { base, harmony, locked: {} };
}

/**
 * Read saved state, keeping only fields that are the shape we expect.
 * Anything missing or malformed falls back to a fresh palette, so a bad or
 * outdated save can never stop the app from rendering.
 */
export function loadState() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return fresh();
  }
  const base = saved?.base;
  if (!base || typeof base !== 'object' || !BASE_KEYS.every((k) => isHex(base[k]))) return fresh();

  return {
    // <input type="color"> only accepts lowercase #rrggbb.
    base: Object.fromEntries(BASE_KEYS.map((k) => [k, base[k].toLowerCase()])),
    harmony: HARMONY_NAMES.includes(saved.harmony) ? saved.harmony : 'custom',
    locked: Object.fromEntries(BASE_KEYS.map((k) => [k, saved.locked?.[k] === true])),
  };
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked (e.g. some private modes): the app still works, it just won't remember.
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}
