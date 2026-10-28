import { StyleSheet, View } from 'react-native';

import { NICHES } from '@/lib/niches';

import { Chip } from './Specimen';

/** The niche chips: tap to follow or unfollow. Coming-soon niches are shown but disabled. */
export function NichePicker({ selected, onChange }: { selected: readonly string[]; onChange: (ids: string[]) => void }) {
  return (
    <View style={styles.wrap}>
      {NICHES.map((niche) => {
        const isOn = selected.includes(niche.id);
        return (
          <Chip
            key={niche.id}
            label={niche.comingSoon ? `${niche.title} · soon` : niche.title}
            selected={isOn}
            check
            disabled={niche.comingSoon}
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
