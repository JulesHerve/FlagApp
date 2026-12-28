import { Fragment, type ReactElement } from 'react';

import { useLanguage } from '@/i18n';

/** Screens that hold screens of their own: those start afresh one by one, so you stay where you were. */
const HOLDERS = new Set(['(tabs)', 'you']);

/**
 * A stack's `screenLayout`: every screen starts afresh in the new language when it changes.
 * The stack calls this itself, once per open screen, so it can't use hooks (the number of open
 * screens changes): it only makes the component that does.
 */
export const keyedByLanguage = ({ children, route }: { children: ReactElement; route: { name: string } }) => (
  <Keyed holder={HOLDERS.has(route.name)}>{children}</Keyed>
);

function Keyed({ children, holder }: { children: ReactElement; holder: boolean }) {
  const language = useLanguage();
  return <Fragment key={holder ? 'holder' : language}>{children}</Fragment>;
}
