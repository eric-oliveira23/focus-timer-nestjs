import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { ApiError, api, type FocusSession, type User } from './api';
import { clock, remainingSeconds } from './timer';

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong';
}

function AuthScreen({ onAuthenticated }: { onAuthenticated: (user: User) => void }) {
  const [registering, setRegistering] = useState(true);
  const [form, setForm] = useState({ first: '', last: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const auth = registering
        ? await api.register({ name: `${form.first} ${form.last}`.trim(), email: form.email, password: form.password })
        : await api.login({ email: form.email, password: form.password });
      localStorage.setItem('focus-token', auth.accessToken);
      onAuthenticated(auth.user);
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy(false);
    }
  }

  const update = (key: keyof typeof form) => (event: ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  return (
    <main className="auth-layout">
      <section className="auth-panel">
        <a className="brand" href="/" aria-label="CloudFocus home"><span>Cloud</span>Focus</a>
        <form className="auth-form" onSubmit={submit}>
          <header>
            <h1>{registering ? 'Create an account' : 'Welcome back'}</h1>
          </header>

          {registering && (
            <div className="field-row">
              <label>First name<input required autoComplete="given-name" value={form.first} onChange={update('first')} placeholder="Jack" /></label>
              <label>Last name<input required autoComplete="family-name" value={form.last} onChange={update('last')} placeholder="Nyberg" /></label>
            </div>
          )}
          <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={update('email')} placeholder="hello@example.com" /></label>
          <label>Password<input required minLength={6} type="password" autoComplete={registering ? 'new-password' : 'current-password'} value={form.password} onChange={update('password')} placeholder="At least 6 characters" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Continue' : 'Log in'}</button>
          <p className="auth-switch">
            {registering ? 'Already have an account?' : 'New to CloudFocus?'}{' '}
            <button type="button" onClick={() => { setRegistering(!registering); setError(''); }}>{registering ? 'Log in' : 'Create account'}</button>
          </p>
        </form>
      </section>
      <aside className="cloud-art" aria-hidden="true" />
    </main>
  );
}

function SessionHistory({ sessions }: { sessions: FocusSession[] }) {
  return (
    <section className="history" aria-labelledby="history-title">
      <div className="section-heading">
        <h2 id="history-title">Recent sessions</h2>
        <span>{sessions.filter((item) => item.status === 'FINISHED').length} completed</span>
      </div>
      {sessions.length === 0 ? (
        <div className="empty"><p>No sessions yet.</p></div>
      ) : (
        <div className="session-grid">
          {sessions.map((session) => (
            <article className="session-card" key={session.id}>
              <p>{session.status === 'FINISHED' ? 'Completed' : session.status.toLowerCase()}</p>
              <h3>{session.title}</h3>
              <footer><strong>{Math.round(session.duration / 60)} min</strong><span>{new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(session.createdAt))}</span></footer>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function FocusApp({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [active, setActive] = useState<FocusSession | null>(null);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState(25);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());

  const refreshHistory = useCallback(async () => setSessions(await api.sessions()), []);

  useEffect(() => {
    (async () => {
      try {
        const current = await api.active();
        setActive(current);
        await refreshHistory();
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 401) onLogout();
        else setError(message(caught));
      } finally {
        setLoading(false);
      }
    })();
  }, [onLogout, refreshHistory]);

  useEffect(() => {
    if (active?.status !== 'RUNNING') return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [active?.status]);

  const transition = useCallback(async (action: 'pause' | 'resume' | 'finish') => {
    if (!active) return;
    setBusy(action);
    setError('');
    try {
      const updated = await api.transition(active.id, action);
      setActive(updated);
      setNow(Date.now());
      await refreshHistory();
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy('');
    }
  }, [active, refreshHistory]);

  const remaining = active ? remainingSeconds(active, now) : 0;
  useEffect(() => {
    if (active?.status === 'RUNNING' && remaining === 0 && !busy) void transition('finish');
  }, [active?.status, busy, remaining, transition]);

  async function start(event: FormEvent) {
    event.preventDefault();
    setBusy('start');
    setError('');
    try {
      const created = await api.create({ title, duration: minutes * 60 });
      const started = await api.transition(created.id, 'start');
      setActive(started);
      setTitle('');
      setNow(Date.now());
      await refreshHistory();
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy('');
    }
  }

  if (loading) return <div className="loading-screen"><p>Loading…</p></div>;

  const focusing = active && active.status !== 'FINISHED';
  return (
    <main className={`app-shell ${focusing ? 'is-focusing' : ''}`}>
      <header className="topbar">
        <a className="brand" href="/"><span>Cloud</span>Focus</a>
        <div className="account"><div><strong>{user.name}</strong><span>{user.email}</span></div><button onClick={onLogout}>Log out</button></div>
      </header>

      <section className={`focus-stage ${!active ? 'setup-stage' : 'timer-stage'}`}>
        {error && <div className="error-banner" role="alert">{error}<button onClick={() => setError('')}>Dismiss</button></div>}
        {!active ? (
          <form className="setup-card" onSubmit={start}>
            <h1>Start a session</h1>
            <label className="activity-label">Focus activity<input autoFocus required maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What are you working on?" /></label>
            <fieldset><legend>How long?</legend><div className="duration-options">{[15, 25, 45].map((value) => <button className={minutes === value ? 'selected' : ''} aria-pressed={minutes === value} type="button" onClick={() => setMinutes(value)} key={value}>{value}<span>min</span></button>)}<label className="custom-time"><input aria-label="Custom minutes" type="number" min="1" max="180" value={minutes} onChange={(event) => setMinutes(Math.min(180, Math.max(1, Number(event.target.value))))} /><span>custom</span></label></div></fieldset>
            <button className="primary start-button" disabled={busy === 'start'}>{busy === 'start' ? 'Starting…' : 'Start timer'}</button>
          </form>
        ) : (
          <div className={`timer-card ${active.status.toLowerCase()}`}>
            <div className="timer-status">{active.status === 'RUNNING' ? 'In focus' : active.status === 'PAUSED' ? 'Paused' : 'Session complete'}</div>
            <p className="timer-title">{active.title}</p>
            <div className="timer-dial"><svg className="timer-ring" viewBox="0 0 400 400" aria-hidden="true"><circle className="ring-track" cx="200" cy="200" r="188" /><circle className="ring-progress" cx="200" cy="200" r="188" pathLength="100" strokeDasharray="100" strokeDashoffset={100 * (1 - remaining / active.duration)} /></svg><div className="clock" role="timer" aria-label={`${clock(remaining)} remaining`}>{clock(remaining)}</div></div>
            {active.status === 'FINISHED' ? (
              <><p className="complete-copy">Session saved.</p><button className="primary" onClick={() => setActive(null)}>New session</button></>
            ) : (
              <div className="timer-actions">
                <button className="primary" disabled={Boolean(busy)} onClick={() => void transition(active.status === 'RUNNING' ? 'pause' : 'resume')}>{busy || (active.status === 'RUNNING' ? 'Pause' : 'Resume')}</button>
                <button className="secondary" disabled={Boolean(busy)} onClick={() => void transition('finish')}>Finish session</button>
              </div>
            )}
          </div>
        )}
      </section>
      {!focusing && <SessionHistory sessions={sessions} />}
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(Boolean(localStorage.getItem('focus-token')));

  const logout = useCallback(() => {
    localStorage.removeItem('focus-token');
    setUser(null);
    setChecking(false);
  }, []);

  useEffect(() => {
    if (!checking) return;
    api.me().then(setUser).catch(logout).finally(() => setChecking(false));
  }, [checking, logout]);

  if (checking) return <div className="loading-screen"><p>Opening CloudFocus…</p></div>;
  return user ? <FocusApp user={user} onLogout={logout} /> : <AuthScreen onAuthenticated={setUser} />;
}
