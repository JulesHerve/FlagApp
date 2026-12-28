import { Fragment, type ReactElement } from 'react';

import { useLanguage } from '@/i18n';

/** Screens that hold screens of their own: those start afresh one by one, so you stay where you were. */
const HOLDERS = new Set(['(tabs)', 'you']);

/** A stack's `screenLayout`: every screen starts afresh in the new language when it changes. */
export function KeyedByLanguage({ children, route }: { children: ReactElement; route: { name: string } }) {
  const language = useLanguage();
  return <Fragment key={HOLDERS.has(route.name) ? 'holder' : language}>{children}</Fragment>;
}
