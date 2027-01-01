import { useEffect, useRef, useState } from 'react';

/**
 * Clipboard copy with feedback. Returns [copiedId, copy, status]:
 * copiedId is the id of the last successful copy for a couple of seconds,
 * status is a live region to render once, so screen readers hear the result
 * and everyone sees a failure.
 */
export function useCopy() {
  const [result, setResult] = useState(null);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async (text, id, what = id) => {
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = false;
    }
    setResult({ id, ok, what });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setResult(null), 2000);
  };

  const failed = result && !result.ok;
  const status = (
    <span className={failed ? 'copy-failed' : 'sr-only'} role="status">
      {result && (result.ok ? `Copied ${result.what}` : `Could not copy ${result.what}`)}
    </span>
  );
  return [result?.ok ? result.id : null, copy, status];
}
