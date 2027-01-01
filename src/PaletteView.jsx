import { useState } from 'react';
import { contrast, wcagLevels, bestOn } from './color.js';
import { CONTRAST_GROUPS, toCssVars } from './palette.js';

const GROUPS = [
  ['Surfaces', ['background', 'surface', 'surface-alt', 'border']],
  ['Text', ['text', 'text-muted', 'link', 'focus']],
  ['Brand', ['primary', 'on-primary', 'secondary', 'on-secondary', 'accent', 'on-accent']],
  ['Success', ['success', 'on-success', 'success-subtle', 'success-text']],
  ['Warning', ['warning', 'on-warning', 'warning-subtle', 'warning-text']],
  ['Error', ['error', 'on-error', 'error-subtle', 'error-text']],
  ['Info', ['info', 'on-info', 'info-subtle', 'info-text']],
];

function useCopy() {
  const [copied, setCopied] = useState(null);
  const copy = async (text, id) => {
    try { await navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied(null), 1200); } catch {}
  };
  return [copied, copy];
}

export default function PaletteView({ base, locked, harmony, keys, tokens, light, dark, mode, onToggleLock, onChange }) {
  const [copied, copy] = useCopy();

  return (
    <main className="palette">
      <section className="base-row" aria-label="Base colours">
        {keys.map((k) => {
          const fg = bestOn(base[k]);
          return (
            <div key={k} className="base-swatch" style={{ background: base[k], color: fg }}>
              <span className="swatch-name">{k}</span>
              <label className="hex">
                <input type="color" value={base[k]} onChange={(e) => onChange(k, e.target.value)} aria-label={`Edit ${k}`} />
                <span>{base[k].toUpperCase()}</span>
              </label>
              <div className="swatch-actions">
                {/* Pressed swaps text and fill, so it keeps the same contrast as the swatch text. */}
                <button
                  style={locked[k] ? { background: fg, color: base[k], borderColor: fg } : { color: fg, borderColor: fg }}
                  aria-pressed={!!locked[k]}
                  onClick={() => onToggleLock(k)}
                >
                  Lock<span className="sr-only"> {k}</span>
                </button>
                <button style={{ color: fg, borderColor: fg }} onClick={() => copy(base[k], k)}>
                  {copied === k ? 'Copied' : 'Copy'}<span className="sr-only"> {k}</span>
                </button>
              </div>
            </div>
          );
        })}
      </section>
      <p className="hint">
        {harmony} harmony · press <kbd>Space</kbd> to regenerate · editing a colour locks it · showing {mode} tokens
      </p>

      <div className="token-layout">
        <section className="tokens" aria-label="Derived tokens">
          {GROUPS.map(([title, names]) => (
            <div key={title} className="token-group">
              <h3>{title}</h3>
              <div className="token-grid">
                {names.map((n) => (
                  <button key={n} className="token" onClick={() => copy(tokens[n], n)}>
                    <span className="chip" style={{ background: tokens[n] }} />
                    <span className="token-name">{n}</span>
                    <span className="token-hex">{copied === n ? 'Copied' : tokens[n].toUpperCase()}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>

        <aside className="side">
          <h3>Contrast checks</h3>
          <p className="checks-note">
            Worst case across each background listed. Regular text needs 4.5:1 (AAA 7:1); large text, 24px or
            bold 18.66px and up, needs 3:1 (AAA 4.5:1); non-text UI needs 3:1.
          </p>
          {CONTRAST_GROUPS.map(([title, pairs]) => (
            <div key={title} className="check-group">
              <h4>{title}</h4>
              <ul className="checks">
                {pairs.map(({ fg, bgs, kind }) => (
                  <ContrastRow key={fg} tokens={tokens} fg={fg} bgs={bgs} kind={kind} />
                ))}
              </ul>
            </div>
          ))}

          <h3>Export</h3>
          <div className="export">
            <button className="btn" onClick={() => copy(toCssVars(light, dark), 'css')}>
              {copied === 'css' ? 'Copied' : 'Copy CSS variables'}
            </button>
            <button className="btn" onClick={() => copy(JSON.stringify({ light, dark }, null, 2), 'json')}>
              {copied === 'json' ? 'Copied' : 'Copy JSON tokens'}
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}

function Level({ label, level }) {
  const pass = level !== 'Fail';
  return (
    <span className={`badge ${pass ? 'pass' : 'fail'}`}>
      {label} {pass ? level : 'fail'}
    </span>
  );
}

function ContrastRow({ tokens, fg, bgs, kind }) {
  const ratios = bgs.map((bg) => [bg, contrast(tokens[fg], tokens[bg])]);
  const [worstBg, ratio] = ratios.reduce((a, b) => (b[1] < a[1] ? b : a));
  const levels = wcagLevels(ratio);
  const detail = ratios.map(([bg, r]) => `${bg}: ${r.toFixed(2)}:1`).join('\n');

  return (
    <li title={detail}>
      {kind === 'ui' ? (
        <span className="pair" style={{ background: tokens[worstBg] }}>
          <span className="pair-ring" style={{ borderColor: tokens[fg] }} />
        </span>
      ) : (
        <span className="pair" style={{ background: tokens[worstBg], color: tokens[fg] }}>Aa</span>
      )}
      <span className="pair-name">
        <strong>{fg}</strong> on {bgs.join(', ')}
        <span className="pair-ratio">{ratio.toFixed(2)}:1</span>
      </span>
      <span className="levels">
        {kind === 'ui' ? (
          <Level label="UI" level={ratio >= 3 ? 'AA' : 'Fail'} />
        ) : (
          <>
            <Level label="Regular" level={levels.regular} />
            <Level label="Large" level={levels.large} />
          </>
        )}
      </span>
    </li>
  );
}
