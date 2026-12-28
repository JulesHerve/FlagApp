import { useSyncExternalStore } from 'react';

/**
 * The app's languages. The code is written in English, and English text is the key: `t('Next')`
 * looks up "Next" in the chosen language's file (ui/<language>.json) and shows the English if
 * it isn't there. A test (__tests__/i18n.test.ts) finds every text in the code and checks that
 * each language has it. Names, notes and pack titles are translated in src/data/translate.ts.
 */
export type Language = 'en' | 'fr' | 'es' | 'de' | 'pt';
/** What's chosen in Account & settings: a language, or whichever the phone is set to. */
export type LanguageSetting = 'system' | Language;

/** Each language, called what its speakers call it. */
export const LANGUAGES: { id: Language; title: string; locale: string }[] = [
  { id: 'en', title: 'English', locale: 'en-GB' },
  { id: 'fr', title: 'Français', locale: 'fr-FR' },
  { id: 'es', title: 'Español', locale: 'es' },
  { id: 'de', title: 'Deutsch', locale: 'de-DE' },
  { id: 'pt', title: 'Português (Brasil)', locale: 'pt-BR' },
];

export type Params = Record<string, string | number>;
type Dictionary = Record<string, string | [one: string, other: string]>;

 
const dictionaries: Record<Language, () => Dictionary> = {
  en: () => ({}),
  fr: () => require('./ui/fr.json') as Dictionary,
  es: () => require('./ui/es.json') as Dictionary,
  de: () => require('./ui/de.json') as Dictionary,
  pt: () => require('./ui/pt.json') as Dictionary,
};
 

const fill = (text: string, params?: Params) =>
  params ? text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match)) : text;

/** "Hard|flashcard" is "Hard", with a note to tell it from other uses that translate differently. */
const withoutContext = (text: string) => text.split('|')[0];

/** French and Portuguese say "0 drapeau"; the others "0 flags". */
const isSingular = (language: Language, count: number) =>
  language === 'fr' || language === 'pt' ? Math.abs(count) < 2 : count === 1;

/** Numbers as the language writes them: 3,516 or 3 516 or 3.516. */
export function groupDigits(value: number, separator = SEPARATORS[current]): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}
const SEPARATORS: Record<Language, string> = { en: ',', fr: '\u202f', es: '.', de: '.', pt: '.' };

export interface Translate {
  /** Translates a text, filling in its {placeholders}. */
  (text: string, params?: Params): string;
  /** The singular or plural of a text for `count`, which also fills in {n}. */
  n(one: string, other: string, count: number, params?: Params): string;
}

function translator(language: Language): Translate {
  const dictionary = dictionaries[language]();
  const translate = ((text, params) => {
    const found = dictionary[text];
    return fill(typeof found === 'string' ? found : withoutContext(text), params);
  }) as Translate;
  translate.n = (one, other, count, params) => {
    const found = dictionary[one];
    const [singular, plural] = Array.isArray(found) ? found : [one, other];
    return fill(isSingular(language, count) ? singular : plural, { n: groupDigits(count, SEPARATORS[language]), ...params });
  };
  return translate;
}

let current: Language = 'en';
const translators: Partial<Record<Language, Translate>> = {};
const translatorFor = (language: Language) => (translators[language] ??= translator(language));

/**
 * Translates into the chosen language. For screens (which start afresh when the language
 * changes, see keyedByLanguage) and for code outside React. What's drawn around the screens,
 * such as tab bars and navigation titles, uses `useT` instead, to change on the spot.
 */
export const t = ((text, params) => translatorFor(current)(text, params)) as Translate;
t.n = (one, other, count, params) => translatorFor(current).n(one, other, count, params);

/** Marks an English text for translation later, with `t(text)`. */
export const msg = (text: string) => text;

const listeners = new Set<() => void>();
export function onLanguageChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const language = (): Language => current;
/** For dates and sorting: "pt-BR". */
export const locale = (): string => LANGUAGES.find(({ id }) => id === current)!.locale;

/** Changes the language everywhere. The setting itself is kept in the store. */
export function applyLanguage(next: Language): void {
  if (next === current) return;
  current = next;
  listeners.forEach((listener) => listener());
}

export const useLanguage = (): Language => useSyncExternalStore(onLanguageChange, language, language);
/** `t` for what's drawn around the screens: a new function in each language, so it's never out of date. */
export const useT = (): Translate => translatorFor(useLanguage());

/** Settles a setting: "system" is the first of the phone's languages that the app has, or English. */
export function resolveLanguage(setting: LanguageSetting, deviceLanguages: readonly (string | null | undefined)[]): Language {
  if (setting !== 'system') return LANGUAGES.some(({ id }) => id === setting) ? setting : 'en';
  for (const code of deviceLanguages) {
    const match = LANGUAGES.find(({ id }) => id === code?.toLowerCase().split(/[-_]/)[0]);
    if (match) return match.id;
  }
  return 'en';
}
