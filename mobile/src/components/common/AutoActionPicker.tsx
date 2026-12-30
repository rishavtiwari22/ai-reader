import { StyleSheet, View } from 'react-native';
import { Chip } from '@/components/ui/Chip';
import { AUTO_ACTIONS, setPreferences, usePreferences, type AutoAction } from '@/store/preferences';
import { SectionTitle } from './SectionTitle';

/** What the AI does by itself after a page is scanned. */
export function AutoActionPicker() {
  const { autoAction } = usePreferences();
  return (
    <View>
      <SectionTitle>After scanning, automatically</SectionTitle>
      <View style={styles.chips}>
        {(Object.keys(AUTO_ACTIONS) as AutoAction[]).map((key) => (
          <Chip key={key} label={AUTO_ACTIONS[key].label} selected={autoAction === key} onPress={() => setPreferences({ autoAction: key })} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } });
