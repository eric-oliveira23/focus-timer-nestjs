import type { FocusSession } from './api';

export function remainingSeconds(session: FocusSession, now = Date.now()) {
  if (!session.startedAt) return session.duration;
  if (session.status === 'FINISHED') return 0;
  const until = session.status === 'PAUSED' && session.pausedAt ? Date.parse(session.pausedAt) : now;
  return Math.max(0, Math.ceil((session.duration * 1000 - (until - Date.parse(session.startedAt) - session.pausedMilliseconds)) / 1000));
}

export function clock(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
