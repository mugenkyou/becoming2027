// Run with `npm test`. Checks the question engine and prompt builder without a browser.
import assert from 'node:assert/strict';
import { completedCategories, flow, validate } from './engine.ts';
import { buildPrompt } from './prompt.ts';
import { QUESTIONS } from './questions.ts';
import { newSession, setAnswer } from './session.ts';

const s = newSession();
const q = (id: string) => flow(s).find((x) => x.id === id)!;
const ids = () => flow(s).map((x) => x.id);

assert.equal(new Set(QUESTIONS.map((x) => x.id)).size, QUESTIONS.length, 'question ids are unique');
assert.ok(!ids().includes('income-basis'), 'no follow-up before an answer');

setAnswer(s, q('income-goal'), '₹8 lakh a year');
assert.equal(ids()[ids().indexOf('income-goal') + 1], 'income-basis', 'amount triggers salary-vs-total follow-up right after');
setAnswer(s, q('income-basis'), 'Annual salary only');
setAnswer(s, q('income-goal'), 'More than now');
assert.ok(!ids().includes('income-basis'), 'follow-up disappears when no longer relevant');

setAnswer(s, q('health-goal'), 'Lose 8 kg and sleep better');
assert.ok(ids().includes('weight-start') && ids().includes('weight-approach'), 'weight goal asks start + approach');
setAnswer(s, q('procrastination'), 'Sometimes');
assert.ok(!ids().includes('procrastination-trigger'));
setAnswer(s, q('procrastination'), 'Often');
assert.ok(ids().includes('procrastination-trigger'), 'procrastination asks for triggers');
setAnswer(s, q('move-out'), 'Yes');
assert.ok(ids().includes('move-where') && ids().includes('move-budget'));
setAnswer(s, q('screen-time'), 3);
assert.ok(!ids().includes('screen-target'));

assert.ok(validate(q('name'), '') !== null, 'required question rejects empty');
assert.equal(validate(q('sleep'), ''), null, 'optional question accepts empty');
assert.ok(validate(q('sleep'), 30) !== null, 'number range enforced');
assert.ok(validate(q('top-three'), 'a\nb\nc\nd') !== null, 'max three priorities');
assert.ok(validate(q('life-areas'), [{ name: 'Fun', score: 3 }, { name: 'fun', score: 4 }]) !== null, 'duplicate areas rejected');

setAnswer(s, q('name'), 'Ravi');
setAnswer(s, q('word'), 'Steady');
setAnswer(s, q('top-three'), '1. New job\n2. Run 10K\n3. Move out');
s.skipped.push('ideal-life');
assert.ok(completedCategories(s).includes('big-picture'), 'skipped counts as handled');

const p = buildPrompt(s);
assert.ok(!p.includes('{{USER_ANSWERS_JSON}}'), 'placeholder replaced');
const spec = JSON.parse(p.slice(p.indexOf('{'), p.lastIndexOf('}') + 1));
const a = spec.user_data.answers;
assert.equal(a.profile.name, 'Ravi');
assert.deepEqual(a.vision.top_priorities, ['New job', 'Run 10K', 'Move out']);
assert.ok(a.skipped_questions.length === 1);
const money = a.sections.find((x: { section: string }) => x.section === 'Money');
assert.ok(!JSON.stringify(money).includes('Annual salary only'), 'stale follow-up answer not sent to Claude');
assert.equal(a.life_areas.length, 8, 'default eight areas when untouched');
console.log('selfcheck: all passed');
