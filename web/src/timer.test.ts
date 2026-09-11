import { describe, expect, it } from 'vitest';
import type { FocusSession } from './api';
import { clock, remainingSeconds } from './timer';

const session = (values: Partial<FocusSession>): FocusSession => ({
  id: 'one', title: 'Focus', duration: 60, status: 'RUNNING', startedAt: new Date(10_000).toISOString(), pausedAt: null, pausedMilliseconds: 0, completedAt: null, createdAt: new Date(0).toISOString(), remainingSeconds: 60, ...values,
});

describe('timer', () => {
  it('derives time from timestamps and excludes pauses', () => {
    expect(remainingSeconds(session({}), 25_000)).toBe(45);
    expect(remainingSeconds(session({ pausedMilliseconds: 5_000 }), 25_000)).toBe(50);
    expect(remainingSeconds(session({ status: 'PAUSED', pausedAt: new Date(20_000).toISOString() }), 40_000)).toBe(50);
    expect(clock(65)).toBe('01:05');
  });
});
