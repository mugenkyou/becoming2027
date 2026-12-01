import template from '../prompt.json' with { type: 'json' };
import { flow, getAnswer, isEmpty } from './engine.ts';
import { CATEGORIES, DEFAULT_AREAS, lines } from './questions.ts';
import type { Answer, LifeAreaAnswer, OnboardingSession } from './types.ts';

const PLACEHOLDER = '"{{USER_ANSWERS_JSON}}"';
const PER_SECTION_SKIP = new Set(['name', 'word', 'top-three', 'life-areas', 'letter-date', 'letter-note']);

/** Long text answers keep their line breaks; lists stay lists; numbers stay numbers. */
const clean = (a: Answer) => (typeof a === 'string' ? a.trim() : a);

/** The user's answers in the shape the master prompt promises Claude. Only questions they actually saw are included. */
export function answersPayload(s: OnboardingSession) {
  const items = flow(s);
  const title = (id: string) => items.find((q) => q.id === id)?.title ?? id;
  const areas = (s.answers['life-areas'] as LifeAreaAnswer[] | undefined) ?? DEFAULT_AREAS;
  return {
    profile: { name: s.profile.name || null, word_for_2027: s.profile.word || null },
    vision: {
      ideal_life_on_31_december_2027: clean(s.answers['ideal-life'] ?? '') || null,
      top_priorities: lines(s.answers['top-three']),
    },
    sections: CATEGORIES.filter((c) => c.id !== 'life-areas' && c.id !== 'letter')
      .map((c) => ({
        section: c.title,
        responses: items
          .filter((q) => q.category === c.id && !PER_SECTION_SKIP.has(q.id))
          .map((q) => ({ q, a: getAnswer(s, q) }))
          .filter(({ a }) => !isEmpty(a))
          .map(({ q, a }) => ({ question: q.title, answer: clean(a!), ...(q.parentId ? { follow_up_to: title(q.parentId) } : {}) })),
      }))
      .filter((sec) => sec.responses.length),
    life_areas: areas.map((a) => ({ name: a.name.trim(), current_satisfaction: a.score, scale: '1-10' })),
    future_self_letter: {
      opening_date: (s.answers['letter-date'] as string) || '2027-12-31',
      message_from_user: clean(s.answers['letter-note'] ?? '') || null,
    },
    skipped_questions: items.filter((q) => s.skipped.includes(q.id)).map((q) => q.title),
    collected_at: s.updatedAt,
  };
}

/** The full master prompt: one instruction line plus prompt.json with the answers injected. */
export function buildPrompt(s: OnboardingSession): string {
  const spec = JSON.stringify(template, null, 2);
  if (!spec.includes(PLACEHOLDER)) throw new Error('prompt.json is missing the {{USER_ANSWERS_JSON}} slot');
  const answers = JSON.stringify(answersPayload(s), null, 2).replace(/\n/g, '\n    ');
  return [
    `Below is the complete specification for my personalised Becoming 2027 Year Engine. My interview answers are in user_data.answers. Follow the specification, starting with clarification_policy and planning_engine.present_before_code.`,
    '',
    '```json',
    spec.replace(PLACEHOLDER, () => answers),
    '```',
    '',
  ].join('\n');
}
