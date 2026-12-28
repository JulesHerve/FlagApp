import { allNames, isQuizzable, showsMap, type Pack, type Region } from '@/data/regions';
import { t } from '@/i18n';

import { AnswerMatcher } from './answerMatcher';
import { compareTuples, shuffled, type Random } from './random';
import { ReviewGrade, type ReviewState } from './srs';

export type GameMode = 'flagToName' | 'nameToFlag' | 'typeName' | 'hunt' | 'findOnMap';

export const GAME_MODES: GameMode[] = ['flagToName', 'nameToFlag', 'typeName', 'hunt', 'findOnMap'];

export const GAME_MODE_INFO: Record<GameMode, { title: string; subtitle: string; icon: string }> = {
  flagToName: { get title() { return t('Name the Flag'); }, get subtitle() { return t('Multiple choice: flag → name'); }, icon: 'flag' },
  nameToFlag: { get title() { return t('Pick the Flag'); }, get subtitle() { return t('Multiple choice: name → flag'); }, icon: 'grid' },
  typeName: { get title() { return t('Type the Name'); }, get subtitle() { return t('Spell it out, typos forgiven'); }, icon: 'keyboard' },
  findOnMap: { get title() { return t('Find on Map'); }, get subtitle() { return t('Tap where the flag belongs'); }, icon: 'map' },
  hunt: { get title() { return t('Flag Hunt'); }, get subtitle() { return t('Six tiles: one more shows with every wrong guess'); }, icon: 'puzzle' },
};

export const usesOptions = (mode: GameMode) => mode === 'flagToName' || mode === 'nameToFlag';

/**
 * Flag Hunt: the flag is cut into six tiles (three across, two down). One shows at the start;
 * each wrong guess turns over another, until you name it or the whole flag is showing.
 */
export const HUNT_TILES = 6;

export const gameModesFor = (pack: Pack): GameMode[] =>
  showsMap(pack) ? GAME_MODES : GAME_MODES.filter((mode) => mode !== 'findOnMap');

export interface QuizConfig {
  mode: GameMode;
  /** null means every region in the pack. */
  questionCount: number | null;
  /** A 60-second sprint: answer as many as you can. */
  isSprint: boolean;
  /** Wrong answers are asked again at the end of the round. */
  retryMistakes: boolean;
  /** Ask exactly these regions, in this order (used by the daily challenge). */
  fixedRegionIDs: string[] | null;
  isDaily: boolean;
  /** The daily challenge's Hard version. */
  isHard?: boolean;
  /** A duel with a friend: the score is sent to it at the end. */
  duelID?: string;
}

export const SPRINT_DURATION_MS = 60_000;
export const OPTION_COUNT = 4;

export function defaultQuizConfig(overrides: Partial<QuizConfig> = {}): QuizConfig {
  return {
    mode: 'flagToName',
    questionCount: 10,
    isSprint: false,
    retryMistakes: true,
    fixedRegionIDs: null,
    isDaily: false,
    ...overrides,
  };
}

// MARK: - Picking questions

/** Due flags first (most overdue first), then new ones (easiest first), then upcoming reviews. */
export function pickRegions(
  regions: readonly Region[],
  states: Readonly<Record<string, ReviewState>>,
  count: number | null,
  now = Date.now(),
  random: Random = Math.random,
): Region[] {
  const due: [Region, number][] = [];
  const fresh: Region[] = [];
  const later: [Region, number][] = [];
  for (const region of regions) {
    const state = states[region.id];
    if (!state || state.lastReviewed == null) fresh.push(region);
    else if (state.due <= now) due.push([region, state.due]);
    else later.push([region, state.due]);
  }
  const byDue = (a: [Region, number], b: [Region, number]) => a[1] - b[1];
  const ordered = [
    ...shuffled(due, random).sort(byDue).map(([region]) => region),
    ...shuffled(fresh, random).sort((a, b) => a.difficulty - b.difficulty),
    ...shuffled(later, random).sort(byDue).map(([region]) => region),
  ];
  const limit = Math.min(count ?? ordered.length, ordered.length);
  return shuffled(ordered.slice(0, limit), random);
}

/**
 * `count` options including `answer`, in random order, with distinct names. Distractors of
 * similar difficulty come first, so obscure flags aren't trivially singled out among famous ones.
 */
export function pickOptions(answer: Region, pool: readonly Region[], count = OPTION_COUNT, random: Random = Math.random): Region[] {
  const others = shuffled(pool.filter((region) => region.id !== answer.id && region.name !== answer.name), random);
  const similar = others.filter((region) => Math.abs(region.difficulty - answer.difficulty) <= 1);
  const rest = others.filter((region) => Math.abs(region.difficulty - answer.difficulty) > 1);
  const chosen: Region[] = [];
  const names = new Set([answer.name]);
  for (const candidate of [...similar, ...rest]) {
    if (chosen.length >= count - 1) break;
    if (!names.has(candidate.name)) {
      names.add(candidate.name);
      chosen.push(candidate);
    }
  }
  return shuffled([...chosen, answer], random);
}

// MARK: - Quiz session

export type Outcome =
  | { kind: 'correct' }
  /** Accepted with a small typo; carries the correct spelling. */
  | { kind: 'close'; spelling: string }
  /** `given` is the option or map region picked, if any. */
  | { kind: 'wrong'; given: Region | null };

export const isCorrectOutcome = (outcome: Outcome) => outcome.kind !== 'wrong';

export interface Question {
  id: number;
  answer: Region;
  /** Multiple-choice options (empty for typing and map modes). */
  options: Region[];
  /** A repeat of a question the player got wrong earlier in the round. */
  isRetry: boolean;
  /** Flag Hunt: the order the six tiles turn over in (tile indexes, row by row). */
  tileOrder: number[];
}

export interface LogEntry {
  region: Region;
  outcome: Outcome;
  isRetry: boolean;
}

/** One round of a quiz. Plain data: every function below returns a new state. */
export interface QuizState {
  pack: Pack;
  config: QuizConfig;
  pool: Region[];
  states: Readonly<Record<string, ReviewState>>;
  questions: Question[];
  index: number;
  /** Feedback for the current question once answered; null while waiting for an answer. */
  outcome: Outcome | null;
  log: LogEntry[];
  streak: number;
  bestStreak: number;
  hintLevel: number;
  isFinished: boolean;
  /** Sprint end time, ms since 1970. */
  deadline: number | null;
  nextQuestionID: number;
  /** Flag Hunt: the wrong guesses so far for the current question (one tile shows per guess, plus one). */
  guesses: string[];
}

/** A spaced-repetition review to store after an answer. */
export interface Review {
  region: Region;
  grade: ReviewGrade;
}

function makeQuestions(state: QuizState, count: number | null, now: number, random: Random): QuizState {
  let regions: Region[];
  if (state.config.fixedRegionIDs && !state.config.isSprint) {
    const byID = new Map(state.pool.map((region) => [region.id, region]));
    regions = state.config.fixedRegionIDs.flatMap((id) => byID.get(id) ?? []);
  } else {
    regions = pickRegions(state.pool, state.states, count, now, random);
  }
  let next = state;
  for (const region of regions) next = withQuestion(next, region, false, random);
  return next;
}

function withQuestion(state: QuizState, answer: Region, isRetry: boolean, random: Random): QuizState {
  const pool = state.pack.regions.filter(isQuizzable);
  const options = usesOptions(state.config.mode) ? pickOptions(answer, pool, OPTION_COUNT, random) : [];
  const tileOrder = shuffled(Array.from({ length: HUNT_TILES }, (_, i) => i), random);
  return {
    ...state,
    questions: [...state.questions, { id: state.nextQuestionID, answer, options, isRetry, tileOrder }],
    nextQuestionID: state.nextQuestionID + 1,
  };
}

export function createQuiz(
  pack: Pack,
  regions: readonly Region[],
  config: QuizConfig,
  states: Readonly<Record<string, ReviewState>>,
  now = Date.now(),
  random: Random = Math.random,
): QuizState {
  const empty: QuizState = {
    pack,
    config,
    // Regions without a distinctive flag can't be asked about.
    pool: regions.filter(isQuizzable),
    states,
    questions: [],
    index: 0,
    outcome: null,
    log: [],
    streak: 0,
    bestStreak: 0,
    hintLevel: 0,
    isFinished: false,
    deadline: config.isSprint ? now + SPRINT_DURATION_MS : null,
    nextQuestionID: 1,
    guesses: [],
  };
  const state = makeQuestions(empty, config.isSprint ? null : config.questionCount, now, random);
  return { ...state, isFinished: state.questions.length === 0 };
}

export const currentQuestion = (state: QuizState): Question | null => state.questions[state.index] ?? null;

export const correctCount = (state: QuizState) =>
  state.log.filter((entry) => !entry.isRetry && isCorrectOutcome(entry.outcome)).length;

export const answeredCount = (state: QuizState) => state.log.filter((entry) => !entry.isRetry).length;

export function mistakes(state: QuizState): Region[] {
  const seen = new Set<string>();
  return state.log
    .filter((entry) => !entry.isRetry && !isCorrectOutcome(entry.outcome))
    .map((entry) => entry.region)
    .filter((region) => !seen.has(region.id) && Boolean(seen.add(region.id)));
}

/** The most niche flag answered correctly (first time, not a retry). */
export function nichestCorrect(state: QuizState): Region | null {
  let best: Region | null = null;
  for (const entry of state.log) {
    if (entry.isRetry || !isCorrectOutcome(entry.outcome) || entry.region.niche == null) continue;
    if (best == null || entry.region.niche > (best.niche ?? 0)) best = entry.region;
  }
  return best;
}

export function quizProgress(state: QuizState): number {
  if (state.questions.length === 0) return 1;
  return Math.min(state.index + (state.outcome ? 1 : 0), state.questions.length) / state.questions.length;
}

export const timeRemaining = (state: QuizState, now = Date.now()) =>
  state.deadline == null ? null : Math.max(0, state.deadline - now);

function record(state: QuizState, question: Question, outcome: Outcome, grade: ReviewGrade, random: Random): [QuizState, Review | null] {
  const correct = isCorrectOutcome(outcome);
  const streak = correct ? state.streak + 1 : 0;
  let next: QuizState = {
    ...state,
    outcome,
    log: [...state.log, { region: question.answer, outcome, isRetry: question.isRetry }],
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
  };
  if (!correct && state.config.retryMistakes && !state.config.isSprint && !question.isRetry) {
    next = withQuestion(next, question.answer, true, random);
  }
  // Only first attempts count towards spaced repetition.
  return [next, question.isRetry ? null : { region: question.answer, grade }];
}

export function answerChoice(state: QuizState, choice: Region, random: Random = Math.random): [QuizState, Review | null] {
  const question = currentQuestion(state);
  if (!question || state.outcome) return [state, null];
  const correct = choice.id === question.answer.id;
  return record(state, question, correct ? { kind: 'correct' } : { kind: 'wrong', given: choice },
    correct ? ReviewGrade.Good : ReviewGrade.Again, random);
}

/** Flag Hunt: how many tiles show for the current question (all of them once it's answered). */
export const huntTilesShown = (state: QuizState) =>
  state.outcome ? HUNT_TILES : Math.min(HUNT_TILES, state.guesses.length + 1);

/**
 * Flag Hunt: a guess, typed or picked from the suggestions. Right (or a close spelling) ends
 * the question; wrong turns over another tile, and is wrong for good once all six show.
 * The fewer tiles it took, the better the review.
 */
export function answerHunt(state: QuizState, text: string, random: Random = Math.random): [QuizState, Review | null] {
  const question = currentQuestion(state);
  if (!question || state.outcome || !text.trim()) return [state, null];
  const matcher = new AnswerMatcher(state.pack.ignoredWords);
  const otherNames = state.pack.regions.filter((region) => region.id !== question.answer.id).flatMap(allNames);
  const verdict = matcher.check(text, allNames(question.answer), otherNames);
  const shown = huntTilesShown(state);
  if (verdict.kind !== 'wrong') {
    const outcome: Outcome = verdict.kind === 'exact' ? { kind: 'correct' } : { kind: 'close', spelling: verdict.spelling };
    return record(state, question, outcome, shown <= 2 ? ReviewGrade.Good : ReviewGrade.Hard, random);
  }
  const guesses = [...state.guesses, text.trim()];
  if (guesses.length < HUNT_TILES) return [{ ...state, guesses }, null];
  const given = state.pack.regions.find((region) => allNames(region).some((name) => matcher.normalize(name) === matcher.normalize(text))) ?? null;
  return record({ ...state, guesses }, question, { kind: 'wrong', given }, ReviewGrade.Again, random);
}

/** Flag Hunt: names from the pack that start with (or contain) what's typed, for quick picking. */
export function huntSuggestions(state: QuizState, text: string, limit = 5): string[] {
  const needle = new AnswerMatcher([]).full(text);
  if (needle.length < 1) return [];
  const names = [...new Set(state.pack.regions.filter(isQuizzable).map((region) => region.name))];
  const matcher = new AnswerMatcher([]);
  const starts = names.filter((name) => matcher.full(name).startsWith(needle));
  const contains = names.filter((name) => !starts.includes(name) && matcher.full(name).includes(needle));
  return [...starts, ...contains].filter((name) => !state.guesses.includes(name)).slice(0, limit);
}

export function answerTyped(state: QuizState, text: string, random: Random = Math.random): [QuizState, Review | null] {
  const question = currentQuestion(state);
  if (!question || state.outcome) return [state, null];
  const matcher = new AnswerMatcher(state.pack.ignoredWords);
  const otherNames = state.pack.regions.filter((region) => region.id !== question.answer.id).flatMap(allNames);
  const verdict = matcher.check(text, allNames(question.answer), otherNames);
  switch (verdict.kind) {
    case 'exact':
      return record(state, question, { kind: 'correct' }, state.hintLevel > 0 ? ReviewGrade.Hard : ReviewGrade.Good, random);
    case 'close':
      return record(state, question, { kind: 'close', spelling: verdict.spelling }, ReviewGrade.Hard, random);
    case 'wrong':
      return record(state, question, { kind: 'wrong', given: null }, ReviewGrade.Again, random);
  }
}

/**
 * Whether the text typed so far is the answer's whole name (forgiving only case, accents and
 * punctuation), so it can be accepted as soon as it's typed, without pressing Check. Shorter
 * forms ("Falkland" for "Falkland Islands") and close spellings count only when submitted, so
 * a keyboard suggestion or a half-typed word can never answer for you.
 */
export function isTypedAnswerExact(state: QuizState, text: string): boolean {
  const question = currentQuestion(state);
  if (!question || state.outcome || !text.trim()) return false;
  const matcher = new AnswerMatcher(state.pack.ignoredWords);
  const typed = matcher.full(text);
  return typed.length >= 3 && allNames(question.answer).some((name) => matcher.full(name) === typed);
}

export function answerTapped(state: QuizState, region: Region | null, random: Random = Math.random): [QuizState, Review | null] {
  const question = currentQuestion(state);
  if (!question || state.outcome) return [state, null];
  const correct = region?.id === question.answer.id;
  return record(state, question, correct ? { kind: 'correct' } : { kind: 'wrong', given: region },
    correct ? ReviewGrade.Good : ReviewGrade.Again, random);
}

export function giveUp(state: QuizState, random: Random = Math.random): [QuizState, Review | null] {
  const question = currentQuestion(state);
  if (!question || state.outcome) return [state, null];
  return record(state, question, { kind: 'wrong', given: null }, ReviewGrade.Again, random);
}

/** Reveals progressively more of the answer: first letter, then letter count. */
export function hint(state: QuizState): [QuizState, string | null] {
  const name = currentQuestion(state)?.answer.name;
  if (!name || state.outcome) return [state, null];
  const hintLevel = Math.min(state.hintLevel + 1, 2);
  const [first, ...rest] = Array.from(name);
  const masked = rest.map((character) => (character.toLowerCase() !== character.toUpperCase() ? '_' : character)).join(' ');
  return [{ ...state, hintLevel }, hintLevel === 1 ? t('Starts with “{first}”', { first }) : `${first} ${masked}`];
}

export function advance(state: QuizState, now = Date.now(), random: Random = Math.random): QuizState {
  if (!state.outcome) return state;
  let next: QuizState = { ...state, outcome: null, hintLevel: 0, guesses: [], index: state.index + 1 };
  if (state.config.isSprint) {
    if (state.deadline != null && now >= state.deadline) next = { ...next, isFinished: true };
    else if (next.index >= next.questions.length) next = makeQuestions(next, null, now, random);
  } else if (next.index >= next.questions.length) {
    next = { ...next, isFinished: true };
  }
  return next;
}

/** Call periodically during a sprint to end the round when time runs out. */
export function tick(state: QuizState, now = Date.now()): QuizState {
  if (state.deadline == null || state.isFinished || now < state.deadline) return state;
  return { ...state, isFinished: true };
}

export const finish = (state: QuizState): QuizState => ({ ...state, isFinished: true });

/** Sorts regions by nicheness (difficulty as a fallback), most mainstream first. */
export function byNicheness(a: Region, b: Region): number {
  return compareTuples([a.niche ?? a.difficulty * 30, a.name], [b.niche ?? b.difficulty * 30, b.name]);
}
