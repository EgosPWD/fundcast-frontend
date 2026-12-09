import { StyleSheet, View } from 'react-native';

import type { PredictionItem } from '@/api/types';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatUsd } from '@/lib/format';

import { actionLabels, differenceText, realText, roundMeta } from './present';

interface ValidateRowProps {
  item: PredictionItem;
  selected: boolean;
  onSelect: () => void;
  /** Inline editor rendered under the row while it is selected. */
  children?: React.ReactNode;
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.line}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type={strong ? 'smallBold' : 'small'}>{value}</ThemedText>
    </View>
  );
}

/** Stacked (narrow screen) version of one table row. */
export function ValidateRow({ item, selected, onSelect, children }: ValidateRowProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.row,
        { borderBottomColor: theme.border, borderLeftColor: selected ? theme.accent : 'transparent' },
      ]}>
      <ThemedText type="smallBold">{item.input.company_domain}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {roundMeta(item)}
      </ThemedText>
      <Line label="Estimación de la IA" value={formatUsd(item.estimated_amount_usd)} />
      <Line label="Monto real" value={realText(item)} strong={item.actual_amount_usd != null} />
      <Line label="Diferencia absoluta" value={differenceText(item)} />
      <View style={styles.action}>
        <Button {...actionLabels(item)} variant="secondary" fullWidth={false} onPress={onSelect} />
      </View>
      {selected ? children : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    borderBottomWidth: 1,
    borderLeftWidth: 3,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    gap: Spacing.one,
  },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three },
  action: { flexDirection: 'row', paddingTop: Spacing.two },
});
