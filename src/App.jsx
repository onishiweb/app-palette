import { useCallback, useEffect, useMemo, useState } from 'react';
import { generateBase, deriveTokens, BASE_KEYS } from './palette.js';
import PaletteView from './PaletteView.jsx';
import PreviewView from './PreviewView.jsx';
import { loadState, saveState } from './storage.js';

export default function App() {
  const [state, setState] = useState(loadState);
  const [view, setView] = useState('palette');
  const [mode, setMode] = useState('light');
  const [harmonyChoice, setHarmonyChoice] = useState('random');

  useEffect(() => {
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
      if (e.code !== 'Space') return;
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
    setState((s) => ({ ...s, base: { ...s.base, [key]: hex }, locked: { ...s.locked, [key]: true } }));

  const light = useMemo(() => deriveTokens(state.base, 'light'), [state.base]);
  const dark = useMemo(() => deriveTokens(state.base, 'dark'), [state.base]);

  return (
    <div className="shell">
      <header className="topbar">
        <strong className="brand">Practical Palette</strong>
        <nav className="tabs" role="tablist">
          {['palette', 'preview'].map((v) => (
            <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'tab active' : 'tab'} onClick={() => setView(v)}>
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
