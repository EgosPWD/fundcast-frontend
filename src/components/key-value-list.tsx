import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface KeyValueItem {
  label: string;
  value: string;
  /** Theme color for the value (e.g. "accent" to highlight the active model). */
  valueColor?: ThemeColor;
}

interface KeyValueListProps {
  items: KeyValueItem[];
}

/** Rows with the label on the left and the value on the right, split by hairlines. */
export function KeyValueList({ items }: KeyValueListProps) {
  const theme = useTheme();
  return (
    <View>
      {items.map((item, index) => (
        <View
          key={`${item.label}-${index}`}
          style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
            {item.label}
          </ThemedText>
          <ThemedText type="default" style={[styles.value, { color: theme[item.valueColor ?? 'text'] }]}>
            {item.value}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  label: { fontWeight: 400 },
  value: { fontWeight: 600, flexShrink: 1, textAlign: 'right' },
});
