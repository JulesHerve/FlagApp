import { AnswerMatcher, levenshtein } from '../answerMatcher';

const matcher = new AnswerMatcher();
const exact = { kind: 'exact' };
const wrong = { kind: 'wrong' };
const close = (spelling: string) => ({ kind: 'close', spelling });

test('exact match ignores case, accents and punctuation', () => {
  expect(matcher.check("cote d'ivoire", ["Côte d'Ivoire"])).toEqual(exact);
  expect(matcher.check('  SAO TOME & PRINCIPE ', ['São Tomé and Príncipe'])).toEqual(exact);
  expect(matcher.check('hokkaido', ['Hokkaidō'])).toEqual(exact);
  expect(matcher.check('lodz', ['Łódź'])).toEqual(exact);
});

test('articles and saint abbreviations', () => {
  expect(matcher.check('Bahamas', ['The Bahamas'])).toEqual(exact);
  expect(matcher.check('St Lucia', ['Saint Lucia'])).toEqual(exact);
  expect(matcher.check('st. kitts and nevis', ['Saint Kitts and Nevis'])).toEqual(exact);
});

test('aliases match', () => {
  expect(matcher.check('Ivory Coast', ["Côte d'Ivoire", 'Ivory Coast'])).toEqual(exact);
});

test('small typos are close and return the canonical spelling', () => {
  expect(matcher.check('Phillipines', ['Philippines'])).toEqual(close('Philippines'));
  expect(matcher.check('Kazakstan', ['Kazakhstan'])).toEqual(close('Kazakhstan'));
});

test('short names need exact spelling', () => {
  expect(matcher.check('Pero', ['Peru'])).toEqual(wrong);
  expect(matcher.check('Iran', ['Iraq'])).toEqual(wrong);
});

test('wrong answers', () => {
  expect(matcher.check('Austria', ['Australia'])).toEqual(wrong);
  expect(matcher.check('', ['France'])).toEqual(wrong);
});

test('naming another region is wrong even if close', () => {
  expect(matcher.check('Gambia', ['Zambia'])).toEqual(close('Zambia'));
  expect(matcher.check('Gambia', ['Zambia'], ['The Gambia'])).toEqual(wrong);
  expect(matcher.check('Zambia', ['Zambia'], ['The Gambia'])).toEqual(exact);
});

test('ignored words are dropped', () => {
  const japan = new AnswerMatcher(['prefecture', 'ken', 'to']);
  expect(japan.check('Aichi Prefecture', ['Aichi'])).toEqual(exact);
  expect(japan.check('aichi-ken', ['Aichi'])).toEqual(exact);
  expect(japan.check('Tokyo-to', ['Tokyo'])).toEqual(exact);
});

test('levenshtein', () => {
  expect(levenshtein('kitten', 'sitting')).toBe(3);
  expect(levenshtein('', 'abc')).toBe(3);
  expect(levenshtein('same', 'same')).toBe(0);
});
