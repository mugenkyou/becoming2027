import { completedCategories, getAnswer, isEmpty, position, validate } from './engine.ts';
import { buildPrompt } from './prompt.ts';
import { CATEGORIES, DEFAULT_AREAS, QUESTIONS, lines } from './questions.ts';
import { clearSession, loadSession, newSession, saveSession, setAnswer } from './session.ts';
import type { Answer, FlowItem, LifeAreaAnswer, OnboardingSession } from './types.ts';

const CLAUDE_URL = 'https://claude.ai/new';
const app = document.getElementById('app')!;
const status = document.getElementById('saveStatus')!;

let s: OnboardingSession = loadSession() ?? newSession();
let view: 'intro' | 'question' | 'done' = s.finished ? 'done' : 'intro';
let error = '';
let lastRendered = '';
let confirmReset = false;
let typing: number | undefined;

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const catOf = (id: string) => CATEGORIES.find((c) => c.id === id)!;

function persist() {
  status.textContent = saveSession(s) ? 'saved ✓' : 'not saved: browser storage is blocked';
}

function toast(msg: string) {
  const t = document.getElementById('toast')!;
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout((toast as unknown as { t?: number }).t);
  (toast as unknown as { t?: number }).t = window.setTimeout(() => t.classList.remove('on'), 2400);
}

function goTo(id: string) {
  s.currentQuestionId = id;
  error = '';
  view = 'question';
  persist();
  render();
}

/* ---------------- inputs ---------------- */

function input(q: FlowItem, a: Answer | undefined): string {
  const ph = esc(q.placeholder ?? '');
  switch (q.inputType) {
    case 'text':
      return `<input class="in" id="ans" type="text" value="${esc(a)}" placeholder="${ph}" autocomplete="off">`;
    case 'number':
      return `<input class="in" id="ans" type="number" inputmode="decimal" value="${esc(a)}" placeholder="${ph}">`;
    case 'date':
      return `<input class="in" id="ans" type="date" value="${esc(a ?? '2027-12-31')}" min="2027-01-01">`;
    case 'longtext':
      return `<textarea class="in" id="ans" placeholder="${ph}">${esc(a)}</textarea>`;
    case 'single':
    case 'multi': {
      const picked = Array.isArray(a) ? (a as string[]) : a ? [String(a)] : [];
      const role = q.inputType === 'single' ? 'Choose one' : 'Choose any';
      return `<div class="lbl mb-s">${role}</div><div class="opts" role="group" aria-label="${esc(q.title)}">${q.options!
        .map((o) => `<button type="button" class="opt" data-opt="${esc(o)}" aria-pressed="${picked.includes(o)}">${esc(o)}</button>`)
        .join('')}</div>`;
    }
    case 'areas': {
      const areas = (a as LifeAreaAnswer[] | undefined) ?? DEFAULT_AREAS;
      return `<div>${areas
        .map(
          (x, i) => `<div class="arow">
            <input class="in" data-area-name="${i}" value="${esc(x.name)}" aria-label="Life area ${i + 1} name">
            <input type="range" min="1" max="10" step="1" value="${x.score}" data-area-score="${i}" aria-label="${esc(x.name)} satisfaction, 1 to 10">
            <span class="score" data-score-out="${i}">${x.score}</span>
            <button type="button" class="x" data-act="areaDel" data-i="${i}" title="Remove ${esc(x.name)}" aria-label="Remove ${esc(x.name)}">×</button>
          </div>`,
        )
        .join('')}
        <div class="addrow"><input class="in" id="newArea" placeholder="Add an area, e.g. Creativity, Faith, Friends" maxlength="30"><button type="button" class="btn sm" data-act="areaAdd">+ Add</button></div>
        <p class="lbl mt-s">1 = not satisfied at all · 10 = couldn't be better</p></div>`;
    }
  }
}

/** Reads the answer currently on screen. Option and area answers are stored as they change. */
function readInput(q: FlowItem): Answer | undefined {
  if (q.inputType === 'areas') return areas();
  const el = document.getElementById('ans') as HTMLInputElement | HTMLTextAreaElement | null;
  if (!el) return getAnswer(s, q);
  if (q.inputType === 'number') return el.value === '' ? undefined : Number(el.value);
  return el.value === '' ? undefined : el.value;
}

/* ---------------- views ---------------- */

function vIntro(): string {
  const started = Object.keys(s.answers).length > 0;
  const pct = started ? position(s).pct : 0;
  return `<section class="hero enter" style="padding:40px 38px">
    <div class="lbl lw">Personal Year Creator · ${QUESTIONS.length}+ questions · 13 chapters</div>
    <h1 class="serif" style="font-size:clamp(36px,5.5vw,64px);line-height:1;margin:14px 0 14px;color:#fff">${started ? `Welcome back${s.profile.name ? ', ' + esc(s.profile.name) : ''}.` : "Let's build your 2027."}</h1>
    <p style="font-size:18px;max-width:640px">${
      started
        ? `You're <b>${pct}%</b> of the way through. Everything you wrote is still here.`
        : 'One question at a time, like a long conversation with someone who wants to help. Skip anything that does not apply. Your answers save as you type and stay in this browser.'
    }</p>
    <div class="row wrap" style="margin-top:26px;gap:14px">
      <button class="btn yel lg" data-act="begin">${started ? 'Resume where I left off →' : 'Begin the interview →'}</button>
      ${started ? `<button class="btn lg" data-act="reset">${confirmReset ? 'Click again to erase every answer' : 'Start over'}</button>` : '<a class="btn lg" href="demo.html">See the demo first</a>'}
    </div>
    <p class="anno" style="color:var(--yellow);margin-top:18px">about 20–30 minutes. no account needed.</p>
  </section>
  <div class="grid g3 mt">${CATEGORIES.map(
    (c, i) => `<div class="card" style="padding:14px"><div class="lbl">Chapter ${i + 1}</div><b class="serif" style="font-size:17px">${esc(c.title)}</b><p class="small muted mt-s">${esc(c.blurb)}</p></div>`,
  ).join('')}</div>`;
}

function vQuestion(): string {
  const { items, index, current: q, pct } = position(s);
  const done = completedCategories(s);
  const chapterNo = CATEGORIES.findIndex((c) => c.id === q.category) + 1;
  const parent = q.parentId ? items.find((x) => x.id === q.parentId) : undefined;
  const parentAnswer = parent ? getAnswer(s, parent) : undefined;
  const animate = lastRendered !== q.id;
  lastRendered = q.id;
  return `<div class="iv">
    <nav class="card chapters" aria-label="Chapters">
      <div class="lbl mb-s">Chapters · ${done.length}/${CATEGORIES.length} done</div>
      ${CATEGORIES.map((c) => `<button class="chap ${done.includes(c.id) ? 'done' : ''} ${c.id === q.category ? 'on' : ''}" data-act="chapter" data-c="${c.id}"><span class="ck">${done.includes(c.id) ? '✓' : ''}</span>${esc(c.title)}</button>`).join('')}
      ${s.finished ? '<button class="btn pri sm mt-s" style="width:100%;justify-content:center" data-act="toDone">Back to my prompt →</button>' : ''}
    </nav>
    <div>
      <div class="row mb-s"><span class="lbl">Question ${index + 1} of ${items.length}</span><span class="sp"></span><span class="lbl">${pct}% complete</span></div>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Interview progress"><i style="width:${pct}%"></i></div>
      <form class="card qcard mt ${animate ? 'enter' : ''}" id="qform" novalidate>
        <div class="row wrap"><span class="pill b">Chapter ${chapterNo}</span><span class="lbl">${esc(catOf(q.category).title)}</span>
          ${parent ? `<span class="sp"></span><span class="fu"><span class="pill y">Follow-up</span><span class="anno" style="font-size:19px">because you said “${esc(String(Array.isArray(parentAnswer) ? parentAnswer.join(', ') : parentAnswer).slice(0, 40))}”</span></span>` : ''}
        </div>
        <h2 class="serif"><label for="ans">${esc(q.title)}</label></h2>
        ${q.description ? `<p class="desc">${esc(q.description)}</p>` : ''}
        <div class="qbody">${input(q, getAnswer(s, q))}${error ? `<div class="err" role="alert">${esc(error)}</div>` : ''}</div>
        <div class="qfoot">
          <button type="button" class="btn" data-act="back" ${index === 0 ? 'disabled' : ''}>← Back</button>
          <span class="sp"></span>
          ${q.required ? '<span class="lbl">Required</span>' : '<button type="button" class="btn" data-act="skip">Skip</button>'}
          <button type="submit" class="btn pri lg">${index === items.length - 1 ? 'Finish ✓' : 'Continue →'}</button>
        </div>
      </form>
      <p class="lbl mt-s">Press Enter to continue${q.inputType === 'longtext' ? ' · Shift+Enter for a new line' : ''}. Close the tab whenever you like; your answers are saved.</p>
    </div>
  </div>`;
}

function vDone(): string {
  const prompt = buildPrompt(s);
  const done = completedCategories(s);
  const prios = lines(s.answers['top-three']);
  const { items } = position(s);
  return `<section class="hero done-hero enter" style="padding:38px">
    <div class="lbl lw">Becoming 2027${s.profile.name ? ' · ' + esc(s.profile.name) : ''}</div>
    <h1 class="serif" style="margin:14px 0 12px">Your next chapter starts here.</h1>
    <p style="font-size:18px;max-width:640px">We've collected everything needed to create your personalised 2027.</p>
    ${s.profile.word ? `<div class="word mt"><span class="lbl lw">Your word</span><span class="serif it" style="color:var(--yellow)">${esc(s.profile.word)}</span></div>` : ''}
  </section>
  <div class="grid g3 mt">
    <div class="card y"><div class="lbl" style="color:var(--ink)">Three priorities</div>
      ${prios.map((p, i) => `<div class="prio"><span class="n">${i + 1}</span><b class="serif" style="font-size:18px">${esc(p)}</b></div>`).join('') || '<p class="mt-s">Not set.</p>'}</div>
    <div class="card"><div class="lbl">Chapters completed · ${done.length}/${CATEGORIES.length}</div>
      <div class="row wrap mt-s" style="gap:6px">${CATEGORIES.map((c) => `<span class="pill ${done.includes(c.id) ? 'b' : ''}">${done.includes(c.id) ? '✓ ' : ''}${esc(c.title)}</span>`).join('')}</div></div>
    <div class="card l"><div class="lbl">What happens next</div>
      <p class="mt-s" style="font-size:15px"><b>Copy your prompt, open Claude, attach your original dashboard reference if needed, and paste the prompt to generate your personalised Year Engine.</b></p>
      <p class="small mt-s"><b>Best results:</b> a paid Claude plan (Pro or Max) or Claude Code with the most capable model. The free plan works too, but may hit usage limits on a prompt this long or build a simpler dashboard. Other capable models can use it; quality depends on the model.</p>
      <p class="small muted mt-s">This site does not use AI. What you have below is a prompt built from your answers, not a finished plan.</p></div>
  </div>

  <div class="card mt" id="promptCard">
    <div class="row wrap"><div><div class="lbl">Your master prompt · ${prompt.length.toLocaleString()} characters</div><h2 class="serif h2">Ready to paste into Claude</h2></div><span class="sp"></span>
      <button class="btn pri lg" data-act="copy">⧉ Copy prompt</button>
      <a class="btn yel lg" href="${CLAUDE_URL}" target="_blank" rel="noopener">Open Claude ↗</a></div>
    <div class="row wrap mt-s"><button class="btn" data-act="dl" data-ext="md">⬇ Download .md</button><button class="btn" data-act="dl" data-ext="txt">⬇ Download .txt</button><button class="btn" data-act="regen">↻ Regenerate</button><button class="btn" data-act="edit">✎ Edit answers</button></div>
    <pre class="prompt mt" id="promptText" tabindex="0" aria-label="Generated prompt">${esc(prompt)}</pre>
  </div>

  <div class="card mt"><div class="row wrap"><div><div class="lbl">Summary</div><h3 class="serif h3">Everything you told us</h3></div><span class="sp"></span><span class="lbl">Edit any answer, then regenerate</span></div>
    ${CATEGORIES.map((c) => {
      const qs = items.filter((q) => q.category === c.id);
      return `<details class="sum"><summary><span class="pill ${done.includes(c.id) ? 'b' : ''}">${done.includes(c.id) ? '✓' : '…'}</span>${esc(c.title)}<span class="lbl" style="margin-left:auto">${qs.filter((q) => !isEmpty(getAnswer(s, q))).length}/${qs.length} answered</span></summary>
        ${qs.map((q) => {
          const a = getAnswer(s, q);
          const shown = isEmpty(a) ? `<span class="muted">${s.skipped.includes(q.id) ? 'Skipped' : 'Not answered'}</span>` : esc(q.inputType === 'areas' ? (a as LifeAreaAnswer[]).map((x) => `${x.name} ${x.score}/10`).join(' · ') : Array.isArray(a) ? a.join(', ') : a);
          return `<div class="qa"><div><div class="q">${q.parentId ? '↳ ' : ''}${esc(q.title)}</div><div class="a">${shown}</div></div><button class="btn sm" data-act="jump" data-id="${q.id}">Edit</button></div>`;
        }).join('')}</details>`;
    }).join('')}
    <div class="row mt"><span class="sp"></span><button class="btn sm" data-act="reset">${confirmReset ? 'Click again to erase every answer' : 'Start over and erase my answers'}</button></div>
  </div>`;
}

function render() {
  // A pending autosave belongs to the input being replaced; firing later would write the next question's box into it.
  clearTimeout(typing);
  if (view === 'question' && !s.currentQuestionId) s.currentQuestionId = QUESTIONS[0].id;
  app.innerHTML = view === 'intro' ? vIntro() : view === 'question' ? vQuestion() : vDone();
  if (view === 'question') {
    const el = document.getElementById('ans') as HTMLElement | null;
    (el ?? (app.querySelector('.opt, [data-area-name]') as HTMLElement | null))?.focus({ preventScroll: true });
  }
}

/* ---------------- actions ---------------- */

function next() {
  const { current: q } = position(s);
  const a = readInput(q);
  setAnswer(s, q, a);
  error = validate(q, a) ?? '';
  if (error) return render();
  advance();
}

function advance() {
  // Recompute after answering: a follow-up just triggered by this answer comes next.
  const { items, index } = position(s);
  if (index >= items.length - 1) {
    s.finished = true;
    view = 'done';
    persist();
    render();
    window.scrollTo({ top: 0 });
    return;
  }
  goTo(items[index + 1].id);
}

function download(ext: 'md' | 'txt') {
  const name = (s.profile.name || 'my').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const url = URL.createObjectURL(new Blob([buildPrompt(s)], { type: ext === 'md' ? 'text/markdown' : 'text/plain' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `becoming-2027-prompt-${name}.${ext}` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`Downloaded .${ext}`);
}

async function copy() {
  try {
    await navigator.clipboard.writeText(buildPrompt(s));
    toast('Prompt copied. Now open Claude and paste it.');
  } catch {
    // Clipboard API blocked (e.g. insecure origin): select the text so Ctrl+C works.
    const r = document.createRange();
    r.selectNodeContents(document.getElementById('promptText')!);
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(r);
    toast('Press Ctrl+C (or ⌘C) to copy the selected prompt.');
  }
}

function areas(): LifeAreaAnswer[] {
  const current = s.answers['life-areas'] as LifeAreaAnswer[] | undefined;
  return (current ?? DEFAULT_AREAS).map((x) => ({ ...x }));
}

const actions: Record<string, (el: HTMLElement) => void> = {
  begin: () => {
    confirmReset = false;
    goTo(s.currentQuestionId ?? QUESTIONS[0].id);
  },
  back: () => {
    const { items, index, current } = position(s);
    setAnswer(s, current, readInput(current));
    if (index > 0) goTo(items[index - 1].id);
  },
  skip: () => {
    const { current } = position(s);
    setAnswer(s, current, undefined);
    if (!s.skipped.includes(current.id)) s.skipped.push(current.id);
    advance();
  },
  chapter: (el) => {
    const { current } = position(s);
    setAnswer(s, current, readInput(current));
    goTo(position(s).items.find((q) => q.category === el.dataset.c)!.id);
  },
  jump: (el) => goTo(el.dataset.id!),
  edit: () => goTo(QUESTIONS[0].id),
  toDone: () => {
    const { current } = position(s);
    setAnswer(s, current, readInput(current));
    view = 'done';
    persist();
    render();
  },
  areaDel: (el) => {
    const list = areas();
    if (list.length <= 1) return toast('Keep at least one life area.');
    list.splice(Number(el.dataset.i), 1);
    setAnswer(s, position(s).current, list);
    persist();
    render();
  },
  areaAdd: () => {
    const inp = document.getElementById('newArea') as HTMLInputElement;
    const name = inp.value.trim();
    if (!name) return inp.focus();
    setAnswer(s, position(s).current, [...areas(), { name, score: 5 }]);
    persist();
    render();
    (document.getElementById('newArea') as HTMLInputElement).focus();
  },
  copy: () => void copy(),
  dl: (el) => download(el.dataset.ext as 'md' | 'txt'),
  regen: () => {
    render();
    toast('Prompt regenerated from your latest answers.');
  },
  reset: () => {
    if (!confirmReset) {
      confirmReset = true;
      return render();
    }
    clearSession();
    s = newSession();
    confirmReset = false;
    view = 'intro';
    lastRendered = '';
    render();
    toast('All answers erased.');
  },
};

app.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const opt = t.closest<HTMLElement>('[data-opt]');
  if (opt) {
    const q = position(s).current;
    const v = opt.dataset.opt!;
    const prev = getAnswer(s, q);
    let a: Answer | undefined;
    if (q.inputType === 'single') a = prev === v ? undefined : v;
    else {
      const set = new Set(Array.isArray(prev) ? (prev as string[]) : []);
      set.has(v) ? set.delete(v) : set.add(v);
      a = set.size ? [...set] : undefined;
    }
    setAnswer(s, q, a);
    error = '';
    persist();
    render();
    app.querySelector<HTMLElement>(`[data-opt="${CSS.escape(v)}"]`)?.focus();
    return;
  }
  const act = t.closest<HTMLElement>('[data-act]');
  if (act && actions[act.dataset.act!]) actions[act.dataset.act!](act);
});

app.addEventListener('submit', (e) => {
  e.preventDefault();
  next();
});

app.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement;
  if (view !== 'question') return;
  const q = position(s).current;
  if (t.id === 'ans') {
    // Autosave while typing, without re-rendering (keeps focus and caret).
    clearTimeout(typing);
    status.textContent = 'saving…';
    typing = window.setTimeout(() => {
      setAnswer(s, q, readInput(q));
      persist();
    }, 400);
  } else if (t.dataset.areaName !== undefined || t.dataset.areaScore !== undefined) {
    const list = areas();
    if (t.dataset.areaName !== undefined) list[Number(t.dataset.areaName)].name = t.value;
    else {
      const i = Number(t.dataset.areaScore);
      list[i].score = Number(t.value);
      app.querySelector(`[data-score-out="${i}"]`)!.textContent = t.value;
    }
    setAnswer(s, q, list);
    persist();
  }
});

app.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  if (e.key === 'Enter' && t.id === 'newArea') {
    e.preventDefault();
    actions.areaAdd(t);
  } else if (e.key === 'Enter' && !e.shiftKey && t.id === 'ans' && t.tagName === 'TEXTAREA') {
    e.preventDefault();
    next();
  } else if (e.key === 'Enter' && t.dataset.areaName !== undefined) {
    e.preventDefault();
  }
});

window.addEventListener('beforeunload', () => {
  if (view === 'question') {
    const q = position(s).current;
    setAnswer(s, q, readInput(q));
    saveSession(s);
  }
});

render();
