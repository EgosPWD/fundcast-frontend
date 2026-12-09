import { StyleSheet, View } from 'react-native';

import type { PredictionItem } from '@/api/types';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatUsd } from '@/lib/format';

import { actionLabels, differenceText, realText, roundMeta } from './present';

const COLUMNS = {
  company: { flex: 3 },
  estimate: { flex: 2, alignItems: 'flex-end' },
  real: { flex: 2, alignItems: 'flex-end' },
  difference: { flex: 2, alignItems: 'flex-end' },
  action: { flex: 1.3, alignItems: 'flex-end' },
} as const;

function HeaderCell({ label, column }: { label: string; column: keyof typeof COLUMNS }) {
  return (
    <View style={COLUMNS[column]}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

interface ValidateTableProps {
  items: PredictionItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

/** Wide-screen table: header plus one row per prediction (the card around it is the caller's). */
export function ValidateTable({ items, selectedId, onSelect }: ValidateTableProps) {
  const theme = useTheme();
  return (
    <View>
      <View style={[styles.row, styles.header, { borderBottomColor: theme.border, borderLeftColor: 'transparent' }]}>
        <HeaderCell label="Empresa y ronda" column="company" />
        <HeaderCell label="Estimación de la IA" column="estimate" />
        <HeaderCell label="Monto real" column="real" />
        <HeaderCell label="Diferencia absoluta" column="difference" />
        <HeaderCell label="Acción" column="action" />
      </View>
      {items.map((item) => (
        <View
          key={item.id}
          style={[
            styles.row,
            {
              borderBottomColor: theme.border,
              borderLeftColor: item.id === selectedId ? theme.accent : 'transparent',
            },
          ]}>
          <View style={[COLUMNS.company, styles.company]}>
            <ThemedText type="smallBold">{item.input.company_domain}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {roundMeta(item)}
            </ThemedText>
          </View>
          <View style={COLUMNS.estimate}>
            <ThemedText type="small">{formatUsd(item.estimated_amount_usd)}</ThemedText>
          </View>
          <View style={COLUMNS.real}>
            <ThemedText
              type={item.actual_amount_usd == null ? 'small' : 'smallBold'}
              themeColor={item.actual_amount_usd == null ? 'textSecondary' : 'text'}>
              {realText(item)}
            </ThemedText>
          </View>
          <View style={COLUMNS.difference}>
            <ThemedText type="small">{differenceText(item)}</ThemedText>
          </View>
          <View style={COLUMNS.action}>
            <Button {...actionLabels(item)} variant="secondary" fullWidth={false} onPress={() => onSelect(item.id)} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderBottomWidth: 1,
    borderLeftWidth: 3,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  header: { paddingVertical: Spacing.two },
  company: { gap: Spacing.half },
});
