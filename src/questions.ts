import type { Answer, Category, LifeAreaAnswer, Question } from './types.ts';

export const CATEGORIES: Category[] = [
  { id: 'big-picture', title: 'The Big Picture', blurb: 'Where you want to be standing on 31 December 2027.' },
  { id: 'career', title: 'Career & Education', blurb: 'Work, study and what pays the bills.' },
  { id: 'money', title: 'Money', blurb: 'Income, savings and the habits behind them.' },
  { id: 'health', title: 'Health & Fitness', blurb: 'Body, food, sleep and a routine you can keep.' },
  { id: 'relationships', title: 'Relationships & Family', blurb: 'The people who matter. Nothing here is mandatory.' },
  { id: 'mindset', title: 'Personal Development', blurb: 'Who you are becoming, and who you refuse to stay.' },
  { id: 'learning', title: 'Skills & Learning', blurb: 'What you want to know how to do by December.' },
  { id: 'travel', title: 'Travel & Experiences', blurb: 'Places to go and firsts to collect.' },
  { id: 'lifestyle', title: 'Lifestyle & Home', blurb: 'Where and how you live.' },
  { id: 'habits', title: 'Habits & Routine', blurb: 'How an ordinary weekday actually goes.' },
  { id: 'obstacles', title: 'Obstacles & Reality Check', blurb: 'What has stopped you before. Honesty makes the plan work.' },
  { id: 'life-areas', title: 'Your Life Areas', blurb: 'The categories your Year Engine will track.' },
  { id: 'letter', title: 'Future Self Letter', blurb: 'A note to the person who reads it at the end of the year.' },
];

export const DEFAULT_AREAS: LifeAreaAnswer[] =
  ['Personal', 'Business', 'Family', 'Money', 'Health', 'Mind', 'Fun', 'Home'].map((name) => ({ name, score: 5 }));

const text = (a: Answer) => (typeof a === 'string' ? a : Array.isArray(a) ? a.join(' ') : String(a));
const mentions = (re: RegExp) => (a: Answer) => re.test(text(a));
const is = (...values: string[]) => (a: Answer) => values.includes(text(a)) || (Array.isArray(a) && a.some((x) => values.includes(String(x))));
const MONEY_AMOUNT = /\d|lakh|lac|lpa|crore|₹|\bk\b/i;

type Q = Omit<Question, 'category'>;
const cat = (category: Question['category'], qs: Q[]): Question[] => qs.map((q) => ({ ...q, category }));

export const QUESTIONS: Question[] = [
  ...cat('big-picture', [
    { id: 'name', title: 'First, what should we call you?', description: 'This is how your Year Engine will greet you.', inputType: 'text', required: true, placeholder: 'Your first name', validation: { maxLength: 40 } },
    { id: 'ideal-life', title: 'It is 31 December 2027. What does your life look like?', description: 'Describe an ordinary day, not a highlight reel. Where are you, what do you do, how do you feel?', inputType: 'longtext', required: true, placeholder: 'I wake up in…' },
    { id: 'top-three', title: 'Which three things would make 2027 a success?', description: 'One per line. These become your three priorities.', inputType: 'longtext', required: true, placeholder: '1. …\n2. …\n3. …', validation: { count: 3 } },
    { id: 'word', title: 'Choose one word for your year.', description: 'A word you can come back to when the plan gets hard.', inputType: 'text', required: true, placeholder: 'e.g. Discipline, Build, Steady', validation: { maxLength: 24 } },
  ]),
  ...cat('career', [
    {
      id: 'work-status', title: 'What is your current work or study situation?', inputType: 'single',
      options: ['Student', 'Employed full-time', 'Employed part-time', 'Self-employed / freelance', 'Looking for work', 'Taking a break'],
      followUps: [
        { when: is('Student'), question: { id: 'academic-targets', title: 'What are your academic targets for 2027?', description: 'Grades, exams, backlogs, a degree, an entrance test…', inputType: 'longtext', placeholder: 'e.g. Graduate with 8+ CGPA, clear two pending exams' } },
        { when: is('Student', 'Looking for work'), question: { id: 'internship-goals', title: 'Are you aiming for an internship?', description: 'Type of role, paid or unpaid, when, and where.', inputType: 'longtext', placeholder: 'e.g. Paid product internship, Jan–Jun, remote or Bengaluru' } },
      ],
    },
    { id: 'current-role', title: 'Describe what you do today in a sentence or two.', inputType: 'longtext', placeholder: 'e.g. Final-year B.Tech in IT / Customer support at a fintech startup' },
    { id: 'career-ambition', title: 'Where do you want your career to be by the end of 2027?', inputType: 'longtext', placeholder: 'Role, company type, responsibility, a promotion, a switch…' },
    { id: 'employment-goal', title: 'Is there a specific job outcome you are aiming for?', description: 'A first job, a new job, a promotion, starting your own business.', inputType: 'text', placeholder: 'e.g. Junior product designer offer by October' },
    {
      id: 'salary-expectation', title: 'What salary are you aiming for?', description: 'Skip it if it does not apply.', inputType: 'text', placeholder: 'e.g. ₹8 LPA',
      followUps: [{ when: mentions(MONEY_AMOUNT), question: { id: 'salary-basis', title: 'Is that figure CTC or take-home pay?', inputType: 'single', options: ['CTC (cost to company)', 'Take-home / in-hand', 'Not sure'] } }],
    },
    { id: 'job-skills', title: 'Which skills stand between you and that role?', inputType: 'longtext', placeholder: 'e.g. A portfolio, SQL, interview practice, spoken English' },
  ]),
  ...cat('money', [
    { id: 'current-income', title: 'What is your current monthly income?', description: 'Only if you are comfortable sharing. It helps keep savings targets realistic.', inputType: 'text', placeholder: 'e.g. ₹35,000 a month, or none yet' },
    {
      id: 'income-goal', title: 'What would you like to earn in 2027?', inputType: 'text', placeholder: 'e.g. ₹8 lakh a year',
      followUps: [{ when: mentions(MONEY_AMOUNT), question: { id: 'income-basis', title: 'Does that mean annual salary, or total income from every source?', inputType: 'single', options: ['Annual salary only', 'Total income (salary + side income)', 'Monthly figure, not annual'] } }],
    },
    { id: 'income-sources', title: 'Where do you expect money to come from next year?', inputType: 'multi', options: ['Salary', 'Internship stipend', 'Freelance / side projects', 'Business', 'Investments', 'Family support', 'Scholarship'] },
    { id: 'savings-goal', title: 'How much do you want to have saved by December 2027?', inputType: 'text', placeholder: 'e.g. ₹1.5 lakh, or 3 months of expenses' },
    {
      id: 'investing', title: 'Do you invest today?', inputType: 'single', options: ['Yes, regularly', 'A little, irregularly', 'No, but I want to start', 'No, not a priority this year'],
      followUps: [{ when: is('Yes, regularly', 'A little, irregularly', 'No, but I want to start'), question: { id: 'investing-plan', title: 'What would you like your investing to look like in 2027?', inputType: 'text', placeholder: 'e.g. ₹3,000 SIP every month into an index fund' } }],
    },
    { id: 'financial-independence', title: 'What does financial independence mean to you right now?', description: 'Paying your own rent? Not asking family for money? A number?', inputType: 'longtext' },
    { id: 'money-habits', title: 'Be honest: how would you describe your spending habits?', inputType: 'multi', options: ['I track every rupee', 'I roughly know where it goes', 'I lose track by mid-month', 'Impulse buys', 'Food delivery adds up', 'Subscriptions I forget', 'I save first, spend later'] },
  ]),
  ...cat('health', [
    { id: 'health-now', title: 'How are your health and fitness today?', description: 'Weight, energy, conditions, injuries — whatever feels relevant.', inputType: 'longtext' },
    {
      id: 'health-goal', title: 'What health outcomes do you want by the end of 2027?', inputType: 'longtext', placeholder: 'e.g. Lose 10 kg, run a 10K, fix my sleep, get stronger',
      followUps: [
        { when: mentions(/lose|weight|kg\b|fat|slim|kilo/i), question: { id: 'weight-start', title: 'Where are you starting from?', description: 'Current weight, or any measure you track. Skip if you would rather not say.', inputType: 'text', placeholder: 'e.g. 82 kg' } },
        { when: mentions(/lose|weight|kg\b|fat|slim|kilo/i), question: { id: 'weight-approach', title: 'Which approach feels realistic for you?', inputType: 'multi', options: ['Eat less junk food', 'Track calories / protein', 'Walk more', 'Strength training', 'Cardio / running', 'Work with a doctor or dietitian', 'Not sure yet'] } },
      ],
    },
    { id: 'exercise-pref', title: 'What kind of exercise would you actually enjoy?', inputType: 'multi', options: ['Gym / weights', 'Running', 'Walking', 'Yoga', 'Sports', 'Swimming', 'Cycling', 'Home workouts', 'Dance'] },
    { id: 'eating', title: 'How do you eat on a typical day?', inputType: 'longtext', placeholder: 'Home food, canteen, delivery, skipped breakfasts…' },
    { id: 'sleep', title: 'How many hours do you usually sleep?', inputType: 'number', placeholder: 'e.g. 6', validation: { min: 0, max: 14 } },
    { id: 'weekly-routine', title: 'What weekly fitness routine could you keep even in a busy month?', inputType: 'text', placeholder: 'e.g. 3 × 30-minute sessions' },
  ]),
  ...cat('relationships', [
    { id: 'important-people', title: 'Who are the most important people in your life right now?', inputType: 'longtext', placeholder: 'Family, friends, partner, mentors…' },
    { id: 'family-priorities', title: 'What do you want for your family relationships this year?', inputType: 'longtext', placeholder: 'e.g. Sunday dinners with my parents, call grandma weekly' },
    { id: 'friendships', title: 'How do you want your friendships and social life to feel?', inputType: 'longtext' },
    {
      id: 'romance-relevant', title: 'Is a romantic relationship goal relevant to you this year?', description: 'Totally fine to say no.', inputType: 'single', options: ['Yes', 'Not this year', 'Prefer not to say'],
      followUps: [{ when: is('Yes'), question: { id: 'romance-goal', title: 'What would you like to be true for that part of your life?', inputType: 'longtext' } }],
    },
  ]),
  ...cat('mindset', [
    { id: 'future-self', title: 'Describe the person you want to become.', description: 'Write it as "I am someone who…".', inputType: 'longtext', placeholder: 'I am someone who…' },
    { id: 'values', title: 'Which values do you want to live by?', inputType: 'multi', options: ['Discipline', 'Honesty', 'Kindness', 'Courage', 'Curiosity', 'Consistency', 'Health', 'Freedom', 'Family', 'Craft', 'Growth', 'Faith', 'Positivity'] },
    { id: 'anti-vision', title: 'What does the year look like if nothing changes?', description: 'Your anti-vision. Make it specific enough to be uncomfortable.', inputType: 'longtext', placeholder: "It's December 2027 and I'm still…" },
    { id: 'stop-doing', title: 'What do you want to stop doing?', inputType: 'longtext', placeholder: 'e.g. Scrolling in bed, saying yes to everything' },
    { id: 'get-better', title: 'What do you want to become better at?', inputType: 'longtext', placeholder: 'e.g. Speaking up in meetings, finishing what I start' },
  ]),
  ...cat('learning', [
    { id: 'tech-skills', title: 'Which technical skills do you want to build?', inputType: 'longtext', placeholder: 'e.g. Python, Figma, data analysis, cooking' },
    { id: 'pro-skills', title: 'Which professional skills?', inputType: 'longtext', placeholder: 'e.g. Public speaking, writing, negotiating' },
    { id: 'courses', title: 'Any courses or certifications you want to complete?', inputType: 'longtext' },
    { id: 'reading-goal', title: 'How many books would you like to read in 2027?', inputType: 'number', placeholder: 'e.g. 12', validation: { min: 0, max: 200 } },
    { id: 'reading-list', title: 'Any books or subjects already on your list?', inputType: 'longtext' },
  ]),
  ...cat('travel', [
    { id: 'destinations', title: 'Where do you want to go in 2027?', inputType: 'longtext', placeholder: 'Cities, countries, a trek, home town…' },
    {
      id: 'solo-travel', title: 'Do you want to travel solo?', inputType: 'single', options: ['Yes', 'Maybe', 'No'],
      followUps: [{ when: is('Yes', 'Maybe'), question: { id: 'solo-trip', title: 'Where would that first solo trip be?', inputType: 'text', placeholder: 'e.g. Pondicherry, 4 days' } }],
    },
    { id: 'experiences', title: 'What new experiences do you want to have?', inputType: 'longtext', placeholder: 'e.g. Learn to swim, go to a concert alone, run a race' },
    { id: 'travel-budget', title: 'Roughly how much can you spend on travel this year?', inputType: 'text', placeholder: 'e.g. ₹40,000 total' },
  ]),
  ...cat('lifestyle', [
    { id: 'living-now', title: 'What is your living situation today?', inputType: 'single', options: ['With family', 'Hostel / PG', 'Shared flat', 'Living alone', 'With a partner'] },
    {
      id: 'move-out', title: 'Do you want to move in 2027?', inputType: 'single', options: ['Yes', 'Maybe', 'No'],
      followUps: [
        { when: is('Yes', 'Maybe'), question: { id: 'move-where', title: 'Where would you like to live?', inputType: 'text', placeholder: 'City, neighbourhood, type of place' } },
        { when: is('Yes', 'Maybe'), question: { id: 'move-budget', title: 'What monthly rent could you afford?', inputType: 'text', placeholder: 'e.g. ₹15,000' } },
      ],
    },
    { id: 'lifestyle-changes', title: 'What lifestyle changes do you want to make?', inputType: 'longtext', placeholder: 'e.g. Cook more, less clutter, more time outdoors' },
    { id: 'environment', title: 'Describe the environment you want to wake up in.', inputType: 'longtext' },
  ]),
  ...cat('habits', [
    { id: 'wake-time', title: 'What time do you usually wake up?', inputType: 'text', placeholder: 'e.g. 7:30' },
    { id: 'weekday', title: 'Walk us through a normal weekday.', inputType: 'longtext', placeholder: 'Wake up → … → sleep' },
    { id: 'schedule', title: 'What are your fixed work or study hours?', inputType: 'text', placeholder: 'e.g. 9:30–18:30, Mon–Fri' },
    {
      id: 'screen-time', title: 'How many hours a day are you on your phone?', description: 'Check your screen-time settings for the real number.', inputType: 'number', placeholder: 'e.g. 6', validation: { min: 0, max: 24 },
      followUps: [{ when: (a) => Number(a) >= 5, question: { id: 'screen-target', title: 'What daily screen time would feel like a win?', inputType: 'number', placeholder: 'e.g. 3', validation: { min: 0, max: 24 } } }],
    },
    { id: 'habits-build', title: 'Which habits do you want to build?', inputType: 'longtext', placeholder: 'One per line' },
    { id: 'habits-drop', title: 'Which habits do you want to get rid of?', inputType: 'longtext', placeholder: 'One per line' },
    { id: 'daily-time', title: 'How much time can you give your goals on a normal day?', inputType: 'single', options: ['15 minutes', '30 minutes', '1 hour', '2 hours', '3+ hours'] },
  ]),
  ...cat('obstacles', [
    { id: 'barriers', title: 'What usually gets in the way of your goals?', inputType: 'multi', options: ['Procrastination', 'Low motivation', 'Not enough time', 'Money', 'Health', 'Family responsibilities', 'Phone / distractions', 'Fear of failing', 'Not knowing where to start'] },
    {
      id: 'procrastination', title: 'How often do you procrastinate on things that matter?', inputType: 'single', options: ['Rarely', 'Sometimes', 'Often', 'Almost always'],
      followUps: [{ when: is('Often', 'Almost always'), question: { id: 'procrastination-trigger', title: 'What usually triggers it?', inputType: 'multi', options: ['The task feels too big', 'I do not know the first step', 'Fear of doing it badly', 'Tired / low energy', 'Phone is right there', 'No deadline', 'Boredom'] } }],
    },
    { id: 'motivation', title: 'When motivation drops, what usually happens?', inputType: 'longtext' },
    { id: 'constraints', title: 'Any money or time limits the plan should respect?', inputType: 'longtext', placeholder: 'e.g. Can only spend ₹2,000/month on courses, exams in May' },
    { id: 'commitments', title: 'What commitments are already in the 2027 calendar?', inputType: 'longtext', placeholder: 'Exams, weddings, a notice period, travel…' },
    {
      id: 'past-attempts', title: 'What have you tried before that did not stick?', inputType: 'longtext',
      followUps: [{ when: (a) => text(a).trim().length > 3, question: { id: 'past-why', title: 'Why do you think it stopped?', inputType: 'longtext' } }],
    },
  ]),
  ...cat('life-areas', [
    { id: 'life-areas', title: 'Shape your life areas, then rate each one today.', description: 'Rename, remove or add areas. Rate how satisfied you are right now, from 1 to 10.', inputType: 'areas', required: true },
  ]),
  ...cat('letter', [
    { id: 'letter-date', title: 'When should your future-self letter open?', inputType: 'date', placeholder: '2027-12-31' },
    { id: 'letter-note', title: 'Anything you want to say to your future self?', description: 'Optional. A line or two is enough; Claude will help write the full letter.', inputType: 'longtext', placeholder: 'Dear me…' },
  ]),
];

/** Three priorities from the "top-three" answer, one per line, numbering stripped. */
export const lines = (a: Answer | undefined): string[] =>
  typeof a === 'string' ? a.split('\n').map((l) => l.replace(/^\s*(\d+[.)]|[-*•])\s*/, '').trim()).filter(Boolean) : [];
