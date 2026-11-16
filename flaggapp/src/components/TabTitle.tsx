import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Display } from './Specimen';

/** A tab's title, drawn in the page itself (as in the mockups) rather than in a navigation bar. */
export function TabTitle({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.row}>
      <Display style={styles.title}>{title}</Display>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  title: { flex: 1, fontSize: 36, lineHeight: 40, letterSpacing: -1 },
  right: { flexDirection: 'row', gap: 8 },
});
