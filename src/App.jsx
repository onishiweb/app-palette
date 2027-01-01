import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { generateBase, deriveTokens, BASE_KEYS } from './palette.js';
import PaletteView from './PaletteView.jsx';
import PreviewView from './PreviewView.jsx';
import { loadState, saveState } from './storage.js';
import { shareUrl, readSharedPalette, clearSharedPalette } from './share.js';

// A palette in the URL (from a shared link) wins over the one saved in this browser.
function initialState() {
  const shared = readSharedPalette();
  return shared ? { base: shared, harmony: 'custom', locked: {} } : loadState();
}

function ShareButton({ base }) {
  const [status, setStatus] = useState('idle');
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const share = async () => {
    let next = 'copied';
    try {
      await navigator.clipboard.writeText(shareUrl(base));
    } catch {
      next = 'failed';
    }
    setStatus(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus('idle'), 2000);
  };

  return (
    <>
      <button className="btn" onClick={share} title="Copy a link to this palette">
        {status === 'copied' ? 'Link copied' : status === 'failed' ? 'Copy failed' : 'Share'}
      </button>
      <span className="sr-only" role="status">
        {status === 'copied' ? 'Link to this palette copied' : status === 'failed' ? 'Could not copy the link' : ''}
      </span>
    </>
  );
}


export default function App() {
  const [state, setState] = useState(initialState);
  const [view, setView] = useState('palette');
  const [mode, setMode] = useState('light');
  const [harmonyChoice, setHarmonyChoice] = useState('random');

  // Untouched state isn't saved, so opening a shared link can't overwrite the saved palette,
  // and the link stays in the address bar until the first change.
  const initial = useRef(state);
  useEffect(() => {
    if (state === initial.current) return;
    clearSharedPalette();
    saveState(state);
  }, [state]);

  const regenerate = useCallback(() => {
    setState((s) => {
      const { base, harmony } = generateBase(s.base, s.locked, harmonyChoice);
      return { ...s, base, harmony };
    });
  }, [harmonyChoice]);

  // Space bar regenerates, unless typing.
  useEffect(() => {
    const onKey = (e) => {
      // shortcut: only at the top of the page so Space still scrolls; add an Undo if users still lose palettes.
      if (e.code !== 'Space' || window.scrollY > 0) return;
      const tag = e.target.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(tag)) return;
      e.preventDefault();
      regenerate();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [regenerate]);

  const toggleLock = (key) =>
    setState((s) => ({ ...s, locked: { ...s.locked, [key]: !s.locked[key] } }));

  // Editing a colour by hand locks it, so the next regenerate doesn't throw it away.
  const setColour = (key, hex) =>
    setState((s) => ({ ...s, harmony: 'custom', base: { ...s.base, [key]: hex }, locked: { ...s.locked, [key]: true } }));

  const light = useMemo(() => deriveTokens(state.base, 'light'), [state.base]);
  const dark = useMemo(() => deriveTokens(state.base, 'dark'), [state.base]);

  return (
    <div className="shell">
      <header className="topbar">
        <h1 className="brand">Practical Palette</h1>
        <nav className="tabs" aria-label="Views">
          {['palette', 'preview'].map((v) => (
            <button key={v} aria-current={view === v ? 'page' : undefined} className={view === v ? 'tab active' : 'tab'} onClick={() => setView(v)}>
              {v === 'palette' ? 'Palette' : 'UI preview'}
            </button>
          ))}
        </nav>
        <div className="controls">
          <select value={harmonyChoice} onChange={(e) => setHarmonyChoice(e.target.value)} aria-label="Harmony">
            <option value="random">Any harmony</option>
            <option value="analogous">Analogous</option>
            <option value="complementary">Complementary</option>
            <option value="triadic">Triadic</option>
            <option value="split">Split complementary</option>
          </select>
          <button className="btn" onClick={() => setMode(mode === 'light' ? 'dark' : 'light')}>
            {mode === 'light' ? 'Dark' : 'Light'} mode
          </button>
          <ShareButton base={state.base} />
          <button className="btn primary" onClick={regenerate} title="Space bar">Generate</button>
        </div>
      </header>

      {view === 'palette' ? (
        <PaletteView
          base={state.base}
          locked={state.locked}
          harmony={state.harmony}
          keys={BASE_KEYS}
          tokens={mode === 'light' ? light : dark}
          light={light}
          dark={dark}
          mode={mode}
          onToggleLock={toggleLock}
          onChange={setColour}
        />
      ) : (
        <PreviewView tokens={mode === 'light' ? light : dark} />
      )}
    </div>
  );
}
