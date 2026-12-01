# Becoming 2027

**Become who you said you would.**

A personal system for turning your ambitions into a realistic yearly plan and making meaningful progress every day.

Becoming 2027 interviews you about your life, ambitions and constraints, one question at a time, and turns your answers into a detailed master prompt. Paste it into Claude and you get your own Year Engine: a personal dashboard with yearly goals, 12-week milestones, weekly actions and a daily five-minute task.

![Landing page](docs/screenshots/landing.png)

---

## How it works

| 1. Explore the demo | 2. Answer the interview | 3. Get your prompt |
| --- | --- | --- |
| Click through a fully populated dashboard for a fictional person halfway through 2027. | 13 short chapters, one question at a time. Skip anything. Answers save as you type. | Copy or download a personalised master prompt and paste it into Claude to build your own Year Engine. |

No account, no backend, no API keys. Everything stays in your browser's `localStorage`. The site does not run any AI. It writes the prompt; Claude does the planning.

### Which AI should I use?

The prompt asks the model to plan a whole year **and** build a complete dashboard, which is a big job.

- **Best:** a paid Claude plan (Pro or Max), or Claude Code, with the most capable model. This gives the most polished and complete Year Engine.
- **Works:** the free Claude plan. Because the prompt is long, it may hit usage limits or produce a simpler dashboard.
- **Any capable model** can use the prompt. The quality of the result depends on the model.

Live site: **https://becoming2027.vercel.app**

---

## Screenshots

### Live demo
The original dashboard, filled in for a fictional person (Aanya) halfway through 2027. All eleven sections work: Dashboard, Wheel of Life, Life Areas, 5-Minute Mode, 365 Streak, Goal Bingo, Identity, Future Letter, Fresh Start, Playbook and Roadmap.

![Demo dashboard](docs/screenshots/demo-dashboard.png)

| 5-Minute Mode | Wheel of Life |
| --- | --- |
| ![5-minute mode](docs/screenshots/demo-five-minute.png) | ![Wheel of Life](docs/screenshots/demo-wheel.png) |

### The interview

| Start or resume | One question at a time |
| --- | --- |
| ![Interview start](docs/screenshots/interview-start.png) | ![Interview question](docs/screenshots/interview-question.png) |

Follow-up questions appear only when an answer calls for one. Here, an income of "₹8 lakh a year" prompts a question about whether that means salary or total income:

![Follow-up question](docs/screenshots/interview-follow-up.png)

Life areas start from eight defaults (Personal, Business, Family, Money, Health, Mind, Fun, Home). People can rename, remove or add areas and rate each one from 1 to 10:

![Life areas](docs/screenshots/interview-life-areas.png)

### Your next chapter starts here
The completion page summarises the name, word of the year, three priorities and completed chapters, then shows the full master prompt.

![Prompt page](docs/screenshots/prompt-page.png)

![Master prompt](docs/screenshots/prompt-master.png)

### Mobile

| Landing | Interview |
| --- | --- |
| <img src="docs/screenshots/mobile-landing.png" width="320" alt="Mobile landing"> | <img src="docs/screenshots/mobile-interview.png" width="320" alt="Mobile interview"> |

---

## Features

**Landing page**: editorial hero, a live preview of the real dashboard, how it works, feature highlights, and "Explore Demo" / "Create Your Year" calls to action. Returning visitors see "Resume Your Year" or "View My Prompt".

**Live demo** (`demo.html`): the original dashboard with sample data and a persistent "Create Your Own Year" button. Changes made in the demo are stored under their own key and never touch your personal answers.

**Personal Year Creator** (`create.html`)
- 13 chapters: The Big Picture, Career & Education, Money, Health & Fitness, Relationships & Family, Personal Development, Skills & Learning, Travel & Experiences, Lifestyle & Home, Habits & Routine, Obstacles & Reality Check, Your Life Areas and Future Self Letter
- Text, long text, number, date, single choice, multiple choice and 1–10 rating sliders
- Conditional follow-ups: salary vs. total income, weight-loss starting point and approach, where and on what budget you plan to move, procrastination triggers, screen-time targets, academic and internship goals for students, and more
- Back, Continue (Enter), Skip on optional questions, chapter navigation and a progress bar
- Autosave, resume after closing the tab, edit any answer later, and start over

**Master prompt**
- Built from [`prompt.json`](prompt.json), a reusable template. Your answers are injected into its `{{USER_ANSWERS_JSON}}` slot.
- Tells Claude to find conflicting goals, challenge unrealistic targets, avoid inventing information, ask at most three clarifying questions, and produce measurable yearly goals, 12-week milestones, monthly and weekly actions, daily five-minute tasks and a complete standalone HTML Year Engine
- Copy, download as `.md` or `.txt`, regenerate after editing, and open Claude in a new tab

---

## Quick start

Requires Node.js 22 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build static files into `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Type-check and run the question-engine and prompt self-checks |

`dist/` is plain static HTML, CSS and JS. Deploy it to GitHub Pages, Netlify, Vercel or any static host.

---

## Project structure

```
index.html          Landing page
demo.html           The original dashboard, used as the live demo (self-contained)
create.html         Interview and completion page
prompt.json         Master prompt template ({{USER_ANSWERS_JSON}} slot)
src/
  types.ts          Question, FollowUpRule and OnboardingSession types
  questions.ts      All chapters and questions, defined as data
  engine.ts         Question flow, follow-up visibility, validation and progress
  session.ts        localStorage persistence for the personal session
  prompt.ts         Injects the answers into the template
  create.ts         Interview and completion UI
  styles.css        Shared design language, taken from the dashboard
  selfcheck.ts      Assertion-based checks run by npm test
public/             Copied as-is into the build: favicon, og.png, robots.txt, sitemap.xml, llms.txt
docs/screenshots/   Images used in this README
```

### Search and AI discoverability

- **SEO:** a title and meta description on every page, canonical URLs, Open Graph and Twitter cards with a preview image, a favicon, `robots.txt` and `sitemap.xml`
- **AEO (answer engines):** a visible FAQ on the landing page, mirrored in `FAQPage` structured data
- **GEO (generative engines):** `WebSite` and `WebApplication` JSON-LD (including the "Becoming2027" spelling), plus [`public/llms.txt`](public/llms.txt), a plain-language summary for AI crawlers

If the site moves to a new domain, replace `becoming2027.vercel.app` in `index.html`, `demo.html`, `create.html` and the files in `public/`.

### Adding or changing questions

Questions live in [`src/questions.ts`](src/questions.ts) as data. A follow-up is a rule on its parent question:

```ts
{
  id: 'move-out', title: 'Do you want to move in 2027?', inputType: 'single', options: ['Yes', 'Maybe', 'No'],
  followUps: [
    { when: is('Yes', 'Maybe'), question: { id: 'move-budget', title: 'What monthly rent could you afford?', inputType: 'text' } },
  ],
}
```

The engine recomputes the visible flow after every answer. A follow-up appears right after its parent and disappears again, along with its answer in the prompt, if the parent answer changes.

### Storage keys

| Key | Used by |
| --- | --- |
| `becoming2027.demo.v1` | Demo dashboard |
| `becoming2027.session.v1` | Personal interview |

The demo shows a fixed date of 14 June 2027 so the year looks in progress. Add `?today=YYYY-MM-DD` to `demo.html` to view a different day.

---

## Design

Editorial neo-brutalism: cobalt blue `#2445DF`, warm cream `#F5F2E8`, a subtle square grid, thick charcoal borders, offset shadows, Archivo Black and Fraunces headlines, Caveat handwritten notes, Space Mono metadata and butter-yellow `#FFD84D` task cards. The landing page and interview reuse the dashboard's own styles, so all three pages look like one product.
