import { CATEGORIES, QUESTIONS, lines } from './questions.ts';
import type { Answer, CategoryId, FlowItem, LifeAreaAnswer, OnboardingSession } from './types.ts';

export const isFollowUp = (q: FlowItem) => q.parentId !== undefined;

export function getAnswer(s: OnboardingSession, q: FlowItem): Answer | undefined {
  return (isFollowUp(q) ? s.followUpAnswers : s.answers)[q.id];
}

export function isEmpty(a: Answer | undefined): boolean {
  if (a === undefined || a === null) return true;
  if (typeof a === 'string') return a.trim() === '';
  if (typeof a === 'number') return Number.isNaN(a);
  return a.length === 0;
}

/**
 * The questions this person will actually see, in order: every base question,
 * each followed by the follow-ups its current answer triggers. Recomputed on every
 * step, so changing an answer adds or drops follow-ups and nothing is asked twice.
 */
export function flow(s: OnboardingSession): FlowItem[] {
  const out: FlowItem[] = [];
  for (const q of QUESTIONS) {
    out.push(q);
    const a = s.answers[q.id];
    if (isEmpty(a)) continue;
    for (const f of q.followUps ?? []) {
      if (f.when(a!)) out.push({ ...f.question, category: q.category, parentId: q.id });
    }
  }
  return out;
}

/** Returns an error message, or null when the answer is acceptable. */
export function validate(q: FlowItem, a: Answer | undefined): string | null {
  if (isEmpty(a)) return q.required ? 'This one shapes the whole plan. Please answer it.' : null;
  const v = q.validation ?? {};
  if (q.inputType === 'number') {
    const n = Number(a);
    if (Number.isNaN(n)) return 'Please enter a number.';
    if (v.min !== undefined && n < v.min) return `Please enter ${v.min} or more.`;
    if (v.max !== undefined && n > v.max) return `Please enter ${v.max} or less.`;
  }
  if (typeof a === 'string' && v.maxLength && a.trim().length > v.maxLength) return `Keep it under ${v.maxLength} characters.`;
  if (v.count && lines(a).length > v.count) return `Pick at most ${v.count}. The fewer, the stronger.`;
  if (q.inputType === 'date' && typeof a === 'string' && !/^\d{4}-\d{2}-\d{2}$/.test(a)) return 'Please pick a date.';
  if (q.inputType === 'areas') {
    const areas = a as LifeAreaAnswer[];
    if (areas.some((x) => !x.name.trim())) return 'Every life area needs a name.';
    if (new Set(areas.map((x) => x.name.trim().toLowerCase())).size !== areas.length) return 'Two areas have the same name.';
  }
  return null;
}

/** A category counts as complete once each of its visible questions is answered or skipped. */
export function completedCategories(s: OnboardingSession): CategoryId[] {
  const items = flow(s);
  return CATEGORIES.map((c) => c.id).filter((id) =>
    items.filter((q) => q.category === id).every((q) => !isEmpty(getAnswer(s, q)) || s.skipped.includes(q.id)),
  );
}

export function position(s: OnboardingSession) {
  const items = flow(s);
  const i = Math.max(0, items.findIndex((q) => q.id === s.currentQuestionId));
  const done = items.filter((q) => !isEmpty(getAnswer(s, q)) || s.skipped.includes(q.id)).length;
  return { items, index: i, current: items[i], pct: Math.round((done / items.length) * 100) };
}
