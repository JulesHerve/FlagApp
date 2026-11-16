import {
  advance, answerChoice, answerTapped, answerTyped, answeredCount, correctCount, createQuiz, currentQuestion, isTypedAnswerExact,
  answerHunt, defaultQuizConfig, giveUp, HUNT_TILES, huntSuggestions, huntTilesShown, mistakes, pickOptions, pickRegions, SPRINT_DURATION_MS, tick,
} from '../quiz';
import { seededRandom } from '../random';
import { initialReviewState, ReviewGrade } from '../srs';
import { makePack, makeRegion } from './helpers';

const now = 1_700_000_000_000;

describe('question picker', () => {
  test('due regions come before new, and new before later', () => {
    const regions = ['A', 'B', 'C', 'D'].map((id) => makeRegion(id));
    const states = {
      A: { ...initialReviewState(now), due: now + 86_400_000, lastReviewed: now },
      B: { ...initialReviewState(now), due: now - 60_000, lastReviewed: now },
    };
    const picked = pickRegions(regions, states, 2, now, seededRandom(1n)).map((r) => r.id);
    expect(picked).toHaveLength(2);
    expect(picked).toContain('B');
    expect(picked).not.toContain('A');
  });

  test('new regions come easiest first', () => {
    const regions = [makeRegion('HARD', { difficulty: 3 }), makeRegion('EASY', { difficulty: 1 }), makeRegion('MID')];
    expect(pickRegions(regions, {}, 1, now, seededRandom(7n)).map((r) => r.id)).toEqual(['EASY']);
  });

  test('a null count returns everything', () => {
    const regions = Array.from({ length: 30 }, (_, i) => makeRegion(`R${i}`));
    expect(pickRegions(regions, {}, null, now, seededRandom(3n))).toHaveLength(30);
  });

  test('options contain the answer and are distinct', () => {
    const regions = Array.from({ length: 10 }, (_, i) => makeRegion(`R${i}`));
    const random = seededRandom(42n);
    for (const answer of regions) {
      const options = pickOptions(answer, regions, 4, random);
      expect(options).toHaveLength(4);
      expect(options).toContain(answer);
      expect(new Set(options.map((o) => o.name)).size).toBe(4);
    }
  });

  test('options with a small pool', () => {
    const regions = [makeRegion('A'), makeRegion('B')];
    expect(new Set(pickOptions(regions[0], regions, 4, seededRandom(5n)).map((r) => r.id))).toEqual(new Set(['A', 'B']));
  });
});

describe('quiz session', () => {
  const regions = ['France', 'Germany', 'Italy', 'Spain', 'Portugal'].map((id) => makeRegion(id));
  const pack = makePack(regions);

  test('a correct choice scores and is reviewed as good', () => {
    let state = createQuiz(pack, regions, defaultQuizConfig({ questionCount: 3 }), {}, now);
    const question = currentQuestion(state)!;
    expect(question.options).toHaveLength(4);
    const [next, reviewed] = answerChoice(state, question.answer);
    state = next;
    expect(state.outcome).toEqual({ kind: 'correct' });
    expect(correctCount(state)).toBe(1);
    expect(state.streak).toBe(1);
    expect(reviewed?.grade).toBe(ReviewGrade.Good);
  });

  test('a wrong answer is retried, but only the first attempt counts', () => {
    let state = createQuiz(pack, regions, defaultQuizConfig({ mode: 'typeName', questionCount: 1 }), {}, now);
    const answer = currentQuestion(state)!.answer;
    const grades: ReviewGrade[] = [];
    let reviewed;
    [state, reviewed] = answerTyped(state, 'Atlantis');
    if (reviewed) grades.push(reviewed.grade);
    expect(state.outcome).toEqual({ kind: 'wrong', given: null });
    state = advance(state, now);
    expect(state.isFinished).toBe(false);
    expect(currentQuestion(state)!.isRetry).toBe(true);
    expect(currentQuestion(state)!.answer).toBe(answer);
    [state, reviewed] = answerTyped(state, answer.name);
    if (reviewed) grades.push(reviewed.grade);
    state = advance(state, now);
    expect(state.isFinished).toBe(true);
    expect(correctCount(state)).toBe(0);
    expect(answeredCount(state)).toBe(1);
    expect(grades).toEqual([ReviewGrade.Again]);
    expect(mistakes(state)).toEqual([answer]);
  });

  test('an answer is accepted as soon as it is typed exactly', () => {
    const state = createQuiz(pack, regions, defaultQuizConfig({ mode: 'typeName', questionCount: 1 }), {}, now);
    const name = currentQuestion(state)!.answer.name;
    expect(isTypedAnswerExact(state, name.slice(0, 2))).toBe(false);
    expect(isTypedAnswerExact(state, name.slice(0, -1))).toBe(false);
    expect(isTypedAnswerExact(state, name.toLowerCase())).toBe(true);
    expect(isTypedAnswerExact(state, '')).toBe(false);
  });

  test('a typo is close and graded hard', () => {
    let state = createQuiz(pack, regions, defaultQuizConfig({ mode: 'typeName', questionCount: 5 }), {}, now);
    while (currentQuestion(state) && currentQuestion(state)!.answer.name.length < 6) {
      [state] = giveUp(state);
      state = advance(state, now);
    }
    const answer = currentQuestion(state)!.answer;
    const [next, reviewed] = answerTyped(state, answer.name.slice(0, -1));
    expect(next.outcome).toEqual({ kind: 'close', spelling: answer.name });
    expect(reviewed?.grade).toBe(ReviewGrade.Hard);
  });

  test('map taps', () => {
    let state = createQuiz(pack, regions, defaultQuizConfig({ mode: 'findOnMap', questionCount: 2 }), {}, now);
    const answer = currentQuestion(state)!.answer;
    expect(currentQuestion(state)!.options).toHaveLength(0);
    const wrongRegion = regions.find((r) => r !== answer)!;
    [state] = answerTapped(state, wrongRegion);
    expect(state.outcome).toEqual({ kind: 'wrong', given: wrongRegion });
    expect(state.streak).toBe(0);
  });

  test('a sprint ends at its deadline and refills questions', () => {
    let state = createQuiz(pack, regions, defaultQuizConfig({ isSprint: true }), {}, now);
    for (let i = 0; i < 12; i++) {
      [state] = answerChoice(state, currentQuestion(state)!.answer);
      state = advance(state, now + 1000);
    }
    expect(state.isFinished).toBe(false);
    expect(state.questions.length).toBeGreaterThanOrEqual(12);
    state = tick(state, now + SPRINT_DURATION_MS + 1000);
    expect(state.isFinished).toBe(true);
    expect(correctCount(state)).toBe(12);
  });

  test('regions without a flag are never asked', () => {
    const withBlank = [...regions, makeRegion('Blank', { flag: {} }), makeRegion('Shared', { excludeFromQuiz: true })];
    const state = createQuiz(makePack(withBlank), withBlank, defaultQuizConfig({ questionCount: null }), {}, now);
    const asked = state.questions.map((q) => q.answer.id);
    expect(asked).not.toContain('Blank');
    expect(asked).not.toContain('Shared');
    expect(state.questions.flatMap((q) => q.options).map((o) => o.id)).not.toContain('Blank');
  });
});

describe('flag hunt and typed answers', () => {
  const regions = ['A', 'B', 'C', 'D', 'E'].map((id) => makeRegion(id, { name: `Place ${id}`, flag: { asset: `X/${id}` } }));
  const pack = makePack(regions);

  test('each wrong guess turns over another tile, until the sixth', () => {
    let state = createQuiz(pack, regions, defaultQuizConfig({ mode: 'hunt', questionCount: 1, retryMistakes: false }), {}, now, seededRandom(3n));
    const question = currentQuestion(state)!;
    expect([...question.tileOrder].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    expect(huntTilesShown(state)).toBe(1);
    const wrong = regions.find((r) => r.id !== question.answer.id)!.name;
    for (let i = 1; i < HUNT_TILES; i++) {
      [state] = answerHunt(state, wrong);
      expect(state.outcome).toBeNull();
      expect(huntTilesShown(state)).toBe(i + 1);
    }
    const [last, review] = answerHunt(state, wrong);
    expect(last.outcome?.kind).toBe('wrong');
    expect(review!.grade).toBe(ReviewGrade.Again);
  });

  test('naming it early is a good review, late is hard', () => {
    let state = createQuiz(pack, regions, defaultQuizConfig({ mode: 'hunt', questionCount: 1 }), {}, now, seededRandom(4n));
    const answer = currentQuestion(state)!.answer.name;
    const [early, goodReview] = answerHunt(state, answer);
    expect(early.outcome?.kind).toBe('correct');
    expect(goodReview!.grade).toBe(ReviewGrade.Good);
    const wrong = regions.find((r) => r.name !== answer)!.name;
    for (let i = 0; i < 3; i++) [state] = answerHunt(state, wrong);
    expect(answerHunt(state, answer)[1]!.grade).toBe(ReviewGrade.Hard);
  });

  test('suggestions come from the pack', () => {
    const state = createQuiz(pack, regions, defaultQuizConfig({ mode: 'hunt', questionCount: 1 }), {}, now, seededRandom(5n));
    expect(huntSuggestions(state, 'place')).toHaveLength(5);
    expect(huntSuggestions(state, 'place c')).toEqual(['Place C']);
  });

  test('typing part of a name never answers by itself', () => {
    const islands = makeRegion('FK', { name: 'Falkland Islands' });
    const state = createQuiz(makePack([islands, regions[1]], ['islands']), [islands],
      defaultQuizConfig({ mode: 'typeName', questionCount: 1 }), {}, now, seededRandom(1n));
    expect(isTypedAnswerExact(state, 'Is')).toBe(false);
    expect(isTypedAnswerExact(state, 'Falkland')).toBe(false);
    expect(isTypedAnswerExact(state, 'falkland islands')).toBe(true);
    expect(answerTyped(state, 'Falkland')[0].outcome?.kind).toBe('correct');
  });
});
