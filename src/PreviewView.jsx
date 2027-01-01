import { useState } from 'react';
import { toStyle } from './palette.js';

const SEED = [
  { id: 1, text: 'Pick a palette', done: true, tag: 'design' },
  { id: 2, text: 'Check contrast in dark mode', done: false, tag: 'a11y' },
  { id: 3, text: 'Export tokens to the app', done: false, tag: 'dev' },
];

export default function PreviewView({ tokens }) {
  const [todos, setTodos] = useState(SEED);
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState('all');
  const [flash, setFlash] = useState({ type: 'info', msg: 'Tip: try adding an empty task to see the error state.' });

  const add = (e) => {
    e.preventDefault();
    if (!draft.trim()) return setFlash({ type: 'error', msg: 'A task needs some text.' });
    setTodos((t) => [...t, { id: Date.now(), text: draft.trim(), done: false, tag: 'new' }]);
    setDraft('');
    setFlash({ type: 'success', msg: 'Task added.' });
  };

  const toggle = (id) => setTodos((t) => t.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
  const remove = (id) => {
    setTodos((t) => t.filter((x) => x.id !== id));
    setFlash({ type: 'warning', msg: 'Task deleted. This can’t be undone.' });
  };

  const shown = todos.filter((t) => (filter === 'all' ? true : filter === 'done' ? t.done : !t.done));
  const left = todos.filter((t) => !t.done).length;

  return (
    <main className="preview-wrap">
      <div className="demo" style={toStyle(tokens)}>
        <aside className="demo-nav">
          <div className="demo-logo">Tasks</div>
          {['Inbox', 'Today', 'Upcoming', 'Archive'].map((n, i) => (
            <a key={n} href="#" onClick={(e) => e.preventDefault()} className={i === 0 ? 'active' : ''} aria-current={i === 0 ? 'page' : undefined}>{n}</a>
          ))}
          <div className="demo-nav-foot">
            <span className="avatar">AD</span>
            <span className="muted">Signed in</span>
          </div>
        </aside>

        <section className="demo-main">
          <header className="demo-head">
            <div>
              <h2>Inbox</h2>
              <p className="muted">{left} remaining · <a href="#" onClick={(e) => e.preventDefault()}>View all projects</a></p>
            </div>
            <span className="pill accent">Pro</span>
          </header>

          {flash && (
            <div className={`alert ${flash.type}`} role="status">
              <span className="dot" />
              <span>{flash.msg}</span>
              <button className="close" onClick={() => setFlash(null)} aria-label="Dismiss">×</button>
            </div>
          )}

          <form className="add" onSubmit={add}>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a task…" aria-label="New task" />
            <button className="d-btn primary" type="submit">Add task</button>
          </form>

          <div className="filters">
            {['all', 'active', 'done'].map((f) => (
              <button key={f} className={`d-btn ${filter === f ? 'secondary' : 'ghost'}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f[0].toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          <ul className="list">
            {shown.map((t) => (
              <li key={t.id} className={t.done ? 'done' : ''}>
                <label>
                  <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
                  <span>{t.text}</span>
                </label>
                <span className="pill">{t.tag}</span>
                <button className="d-btn danger-ghost" onClick={() => remove(t.id)}>
                  Delete<span className="sr-only"> {t.text}</span>
                </button>
              </li>
            ))}
            {!shown.length && <li className="empty muted">Nothing here.</li>}
          </ul>

          <div className="statuses">
            {['success', 'warning', 'error', 'info'].map((s) => (
              <div key={s} className="status-card">
                <span className={`badge-solid ${s}`}>{s}</span>
                <div className={`alert ${s} compact`}><span className="dot" />{s} message on subtle background</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
