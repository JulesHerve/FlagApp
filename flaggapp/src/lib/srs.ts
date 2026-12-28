import { t } from '@/i18n';

/** How well the learner answered, mapped onto SM-2 quality scores. */
export enum ReviewGrade {
  /** Wrong answer. */
  Again = 1,
  /** Right, but with a hint or a near-miss spelling. */
  Hard = 3,
  /** Right. */
  Good = 4,
  /** Right, quickly and without hesitation. */
  Easy = 5,
}

export const isCorrectGrade = (grade: ReviewGrade) => grade !== ReviewGrade.Again;

export interface ReviewState {
  ease: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  /** Milliseconds since 1970. */
  due: number;
  lastReviewed: number | null;
  /**
   * True once the name has been typed correctly (Type the Name) since the last wrong answer.
   * Only then can a flag be Mastered: picking it out of multiple choice isn't enough.
   */
  typed?: boolean;
}

export const INITIAL_EASE = 2.5;
export const MINIMUM_EASE = 1.3;
/** Wrong answers come back after this long, so they reappear in the next session. */
export const RELEARN_DELAY_MS = 10 * 60 * 1000;
const DAY_MS = 86_400_000;

export function initialReviewState(now = Date.now()): ReviewState {
  return { ease: INITIAL_EASE, intervalDays: 0, repetitions: 0, lapses: 0, due: now, lastReviewed: null };
}

/** A small SM-2 implementation (the algorithm behind classic Anki/SuperMemo). */
export function review(state: ReviewState, grade: ReviewGrade, now = Date.now(), typed = false): ReviewState {
  const next = { ...state, lastReviewed: now };
  if (isCorrectGrade(grade)) {
    if (typed) next.typed = true;
    if (next.repetitions === 0) next.intervalDays = 1;
    else if (next.repetitions === 1) next.intervalDays = grade === ReviewGrade.Easy ? 4 : 3;
    else next.intervalDays = Math.round(next.intervalDays * next.ease);
    if (grade === ReviewGrade.Hard) {
      next.intervalDays = Math.max(1, Math.round(next.intervalDays * 0.6));
    }
    next.repetitions += 1;
    next.due = now + next.intervalDays * DAY_MS;
  } else {
    next.repetitions = 0;
    next.lapses += 1;
    next.typed = false;
    next.intervalDays = 0;
    next.due = now + RELEARN_DELAY_MS;
  }
  const quality = grade as number;
  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  next.ease = Math.max(MINIMUM_EASE, next.ease + delta);
  return next;
}

/** A coarse bucket used to colour the map and summarise progress. */
export enum Mastery {
  New = 0,
  Learning = 1,
  Familiar = 2,
  Mastered = 3,
}

export const MASTERY_LEVELS = [Mastery.New, Mastery.Learning, Mastery.Familiar, Mastery.Mastered];

/**
 * Mastered needs both a long review interval and the name typed correctly: a flag only known
 * from multiple choice stays Familiar however long its interval grows.
 */
export function masteryOf(state: Pick<ReviewState, 'intervalDays' | 'lastReviewed' | 'typed'> | null | undefined): Mastery {
  if (!state || state.lastReviewed == null) return Mastery.New;
  if (state.intervalDays >= 21) return state.typed ? Mastery.Mastered : Mastery.Familiar;
  if (state.intervalDays >= 3) return Mastery.Familiar;
  return Mastery.Learning;
}

export const MASTERY_TITLES: Record<Mastery, string> = {
  get [Mastery.New]() { return t('New'); },
  get [Mastery.Learning]() { return t('Learning|a flag'); },
  get [Mastery.Familiar]() { return t('Familiar'); },
  get [Mastery.Mastered]() { return t('Mastered'); },
};

/** Dark to light through New, Learning and Familiar, then the brand's Or for Mastered. */
export const MASTERY_COLORS: Record<Mastery, string> = {
  [Mastery.New]: '#3A3835',
  [Mastery.Learning]: '#A39E98',
  [Mastery.Familiar]: '#FFFFFF',
  [Mastery.Mastered]: '#FFD21E',
};
