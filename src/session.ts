import { completedCategories, isFollowUp } from './engine.ts';
import type { Answer, FlowItem, OnboardingSession } from './types.ts';

// Personal interview only. The demo dashboard uses 'becoming2027.demo.v1' and never touches this key.
export const SESSION_KEY = 'becoming2027.session.v1';

export function newSession(): OnboardingSession {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
    profile: { name: '', word: '' },
    answers: {},
    followUpAnswers: {},
    skipped: [],
    currentQuestionId: null,
    completedCategories: [],
    finished: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function loadSession(): OnboardingSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as OnboardingSession;
    if (!s || typeof s.answers !== 'object' || !Array.isArray(s.skipped)) return null;
    return { ...newSession(), ...s };
  } catch {
    return null;
  }
}

/** Returns false when the browser refused to store (private mode, full quota). */
export function saveSession(s: OnboardingSession): boolean {
  s.updatedAt = new Date().toISOString();
  s.completedCategories = completedCategories(s);
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function setAnswer(s: OnboardingSession, q: FlowItem, a: Answer | undefined) {
  const bucket = isFollowUp(q) ? s.followUpAnswers : s.answers;
  if (a === undefined) delete bucket[q.id];
  else bucket[q.id] = a;
  if (a !== undefined) s.skipped = s.skipped.filter((id) => id !== q.id);
  if (q.id === 'name') s.profile.name = String(a ?? '').trim();
  if (q.id === 'word') s.profile.word = String(a ?? '').trim();
}
