export type CategoryId =
  | 'big-picture' | 'career' | 'money' | 'health' | 'relationships' | 'mindset'
  | 'learning' | 'travel' | 'lifestyle' | 'habits' | 'obstacles' | 'life-areas' | 'letter';

export interface Category { id: CategoryId; title: string; blurb: string }

export type InputType = 'text' | 'longtext' | 'number' | 'date' | 'single' | 'multi' | 'areas';

export interface LifeAreaAnswer { name: string; score: number }

export type Answer = string | number | string[] | LifeAreaAnswer[];

export interface Validation { min?: number; max?: number; maxLength?: number; count?: number }

export interface FollowUpRule {
  /** Shown right after the parent question when this returns true for the parent's answer. */
  when: (answer: Answer) => boolean;
  question: Omit<Question, 'category' | 'followUps'>;
}

export interface Question {
  id: string;
  category: CategoryId;
  title: string;
  description?: string;
  inputType: InputType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  validation?: Validation;
  followUps?: FollowUpRule[];
}

/** A question as it appears in the interview flow: follow-ups carry their parent id. */
export interface FlowItem extends Question { parentId?: string }

export interface OnboardingSession {
  id: string;
  profile: { name: string; word: string };
  answers: Record<string, Answer>;
  followUpAnswers: Record<string, Answer>;
  skipped: string[];
  currentQuestionId: string | null;
  completedCategories: CategoryId[];
  finished: boolean;
  createdAt: string;
  updatedAt: string;
}
