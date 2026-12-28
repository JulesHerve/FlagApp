import { StyleSheet, View } from 'react-native';

import { catalog } from '@/data/catalog';
import { t } from '@/i18n';
import { nichePacks, NICHES } from '@/lib/niches';

import { Chip } from './Specimen';

/** Niches with at least one pack in this build. */
const READY = new Set(Object.entries(nichePacks(catalog)).filter(([, packs]) => packs.length > 0).map(([id]) => id));

/** The niche chips: tap to follow or unfollow. Niches without packs yet are shown but disabled. */
export function NichePicker({ selected, onChange }: { selected: readonly string[]; onChange: (ids: string[]) => void }) {
  return (
    <View style={styles.wrap}>
      {NICHES.map((niche) => {
        const isOn = selected.includes(niche.id);
        const soon = niche.comingSoon || !READY.has(niche.id);
        return (
          <Chip
            key={niche.id}
            label={soon ? t('{title} · soon', { title: niche.title }) : niche.title}
            selected={isOn}
            check
            disabled={soon}
            onPress={() => onChange(isOn ? selected.filter((id) => id !== niche.id) : [...selected, niche.id])}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
