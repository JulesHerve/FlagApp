import ts from 'typescript';

import { keyedByLanguage } from '@/components/KeyedByLanguage';
import { catalogEntries } from '@/data/catalog';
import { packLoaders } from '@/data/generated/packs';
import { translatePack } from '@/data/translate';
import { allNames, isQuizzable } from '@/data/regions';
import { AnswerMatcher } from '@/lib/answerMatcher';

import { applyLanguage, groupDigits, LANGUAGES, resolveLanguage, t, type Language } from '..';

// Node's fs, for reading the source (the app's TypeScript setup has no Node types).
declare const __dirname: string;
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs') as { readFileSync: (path: string, encoding: 'utf8') => string; readdirSync: (path: string, options: { recursive: true }) => string[] };
const src = `${__dirname}/../..`;
const widget = `${src}/../targets/widget`;
const read = (path: string) => JSON.parse(fs.readFileSync(path, 'utf8'));

const OTHERS = LANGUAGES.map(({ id }) => id).filter((id) => id !== 'en');
type Text = string | [string, string];
const ui = Object.fromEntries(OTHERS.map((id) => [id, read(`${src}/i18n/ui/${id}.json`) as Record<string, Text>]));

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

/** Every text given to t, t.n and msg in the code, and any t() that runs before a language is chosen. */
function textsInCode() {
  const texts = new Map<string, string | null>();
  const tooEarly: string[] = [];
  const files = fs.readdirSync(src, { recursive: true }).filter((file) => /\.tsx?$/.test(file) && !/__tests__|generated|^i18n/.test(file));
  for (const file of files) {
    const source = ts.createSourceFile(file, fs.readFileSync(`${src}/${file}`, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (node: ts.Node, inFunction: boolean) => {
      if (ts.isCallExpression(node)) {
        const called = node.expression.getText();
        const [first, second] = node.arguments;
        if (['t', 't.n', 'msg'].includes(called)) {
          if (called !== 'msg' && !inFunction) tooEarly.push(`${file}: ${node.getText()}`);
          if (ts.isStringLiteralLike(first)) texts.set(first.text, called === 't.n' && ts.isStringLiteralLike(second) ? second.text : (texts.get(first.text) ?? null));
        }
      }
      ts.forEachChild(node, (child) => visit(child, inFunction || ts.isFunctionLike(node)));
    };
    visit(source, false);
  }
  return { texts, tooEarly };
}

const { texts, tooEarly } = textsInCode();

afterEach(() => applyLanguage('en'));

test('texts are translated when they are shown, not when the app loads', () => {
  expect(texts.size).toBeGreaterThan(500);
  expect(tooEarly).toEqual([]);
});

test.each(OTHERS)('every text in the code is in %s, with its placeholders', (id) => {
  const found = ui[id];
  expect([...texts.keys()].filter((text) => !(text in found))).toEqual([]);
  // Nothing left over from texts that have gone.
  expect(Object.keys(found).filter((text) => !texts.has(text))).toEqual([]);
  for (const [english, other] of texts) {
    const text = found[english];
    expect(Array.isArray(text)).toBe(other !== null);
    if (typeof text === 'string') expect([english, placeholders(text)]).toEqual([english, placeholders(english)]);
    // A singular can leave out the number ("un día").
    else expect([english, placeholders(text[1])]).toEqual([english, placeholders(other!)]);
  }
});

/** Flags in a pack whose names are the same once articles, "Region of" and so on are left out. */
function clashes(id: Language): string[] {
  applyLanguage(id);
  const found: string[] = [];
  for (const { id: packID, available } of catalogEntries) {
    if (!available) continue;
    // Its own copy, so the other tests' packs stay in English.
    const pack = translatePack(JSON.parse(JSON.stringify(packLoaders[packID]())));
    const matcher = new AnswerMatcher(pack.ignoredWords);
    const taken = new Map<string, string>();
    for (const region of pack.regions.filter(isQuizzable)) {
      const english = region.answers?.[0] ?? region.name;
      const name = matcher.normalize(region.name);
      expect(name).toBeTruthy();
      expect(allNames(region)).toContain(english);
      if (taken.has(name)) found.push(`${packID}: ${taken.get(name)} / ${english}`);
      taken.set(name, english);
    }
  }
  return found;
}

test.each(OTHERS)('names in %s are as easy to tell apart when typed as in English', (id) => {
  // Two flags of one island, and two of one king: either name is a fair answer.
  const fair = ['extinct-states: Tavolara / Tavolaran Republic', "royal-standards: King of Thailand / King of Thailand (King's Standard)"];
  const inEnglish = [...clashes('en'), ...fair];
  expect(clashes(id).filter((clash) => !inEnglish.includes(clash))).toEqual([]);
});

test('the screen layout uses no hooks: the stack calls it once per open screen', () => {
  // A hook throws outside a component.
  expect(keyedByLanguage({ children: null as never, route: { name: 'quiz' } })).toBeTruthy();
});

test('the phone’s language is used until one is chosen', () => {
  expect(resolveLanguage('system', ['pt-PT', 'en-GB'])).toBe('pt');
  expect(resolveLanguage('system', ['ja-JP', 'de-AT'])).toBe('de');
  expect(resolveLanguage('system', ['ja-JP', null])).toBe('en');
  expect(resolveLanguage('es', ['fr-FR'])).toBe('es');
});

test('plurals and numbers follow the language', () => {
  const text = (id: Language, count: number) => {
    applyLanguage(id);
    return t.n('{n}-day streak', '{n}-day streak', count);
  };
  expect(text('en', 1)).toBe('1-day streak');
  expect(text('fr', 0)).not.toContain('jours');
  expect(text('fr', 2)).toContain('jours');
  expect(text('de', 0)).toContain('Tage');
  expect(groupDigits(3516, '.')).toBe('3.516');
});

describe.each(OTHERS)('the widgets in %s', (id) => {
  const words = read(`${widget}/assets/words-${id}.json`) as { words: Record<string, string>; names: Record<string, string>; facts: Record<string, [string, string, string]> };

  test('have every text in the Swift', () => {
    const swift = ['DailyStreak', 'FlagOfTheDay', 'FavouriteFlags', 'FlagFacts'].map((file) => fs.readFileSync(`${widget}/${file}.swift`, 'utf8')).join('\n');
    const said = [...swift.matchAll(/Words\.say\(([^\n]*)/g)].flatMap(([, line]) => {
      const literals = line.match(/^(?:[\w. =]+\? )?("[^"]+")(?: : ("[^"]+"))?/);
      return literals ? literals.slice(1).filter(Boolean).map((text) => text.slice(1, -1)) : [];
    });
    expect(said.length).toBeGreaterThan(12);
    expect(said.filter((text) => !(text in words.words))).toEqual([]);
    for (const [english, text] of Object.entries(words.words)) expect(placeholders(text)).toEqual(placeholders(english));
    expect(words.words.SMTWTFS).toHaveLength(7);
  });

  test('have every flag, with a fact that fits', () => {
    const { flags } = read(`${widget}/assets/facts.json`) as { flags: { asset: string; of: string }[] };
    expect(Object.keys(words.facts).sort()).toEqual(flags.map((flag) => flag.asset).sort());
    for (const flag of flags) {
      const [name, of, fact] = words.facts[flag.asset];
      expect(name).toBeTruthy();
      expect(Boolean(of)).toBe(Boolean(flag.of));
      expect(fact.replace(/\u00ad/g, '').length).toBeGreaterThan(5);
      expect(fact.replace(/\u00ad/g, '').length).toBeLessThanOrEqual(92);
    }
    const daily = read(`${widget}/assets/flags.json`) as { flags: { image: string }[] };
    expect(daily.flags.filter((flag) => !words.names[flag.image])).toEqual([]);
  });
});
