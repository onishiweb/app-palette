import { BASE_KEYS } from './palette.js';
import { isHex } from './color.js';

// Shared links look like /?palette=d81795-2bd667-f53a57-926d8a
// (primary, secondary, accent, neutral, in that order).
const PARAM = 'palette';

export function shareUrl(base) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set(PARAM, BASE_KEYS.map((k) => base[k].slice(1).toLowerCase()).join('-'));
  return url.toString();
}

/** The palette in the current URL, or null if there isn't a valid one. */
export function readSharedPalette() {
  const value = new URLSearchParams(window.location.search).get(PARAM);
  const parts = value?.split('-').map((p) => `#${p.toLowerCase()}`);
  if (!parts || parts.length !== BASE_KEYS.length || !parts.every(isHex)) return null;
  return Object.fromEntries(BASE_KEYS.map((k, i) => [k, parts[i]]));
}

/** Drop the palette from the address bar once it's loaded, so later changes don't leave a stale link. */
export function clearSharedPalette() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(PARAM)) return;
  url.searchParams.delete(PARAM);
  window.history.replaceState(null, '', url);
}
