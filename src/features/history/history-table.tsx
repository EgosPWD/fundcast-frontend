import { Pressable, StyleSheet, View } from 'react-native';

import type { PredictionItem } from '@/api/types';
import { Badge } from '@/components/badge';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatUsd } from '@/lib/format';

import { formatDateTime } from './format-date';
import { actualLabel } from './prediction-detail';

/** Relative column widths; every cell shrinks (min width 0) so the table never overflows its card. */
const COLUMNS = [
  { title: 'Fecha de predicción', flex: 1.5 },
  { title: 'Empresa / dominio', flex: 1.5 },
  { title: 'Etapa', flex: 1.3 },
  { title: 'Sector', flex: 1.5 },
  { title: 'País', flex: 1 },
  { title: 'Monto estimado', flex: 1.4 },
  { title: 'Resultado real', flex: 1.3 },
];

interface TableProps {
  items: PredictionItem[];
  showUser: boolean;
  selectedId: number | undefined;
  onSelect: (id: number) => void;
}

function Cell({ index, children }: { index: number; children: React.ReactNode }) {
  return <View style={[styles.cell, { flex: COLUMNS[index].flex }]}>{children}</View>;
}

export function HistoryTable({ items, showUser, selectedId, onSelect }: TableProps) {
  const theme = useTheme();
  return (
    <View>
      <View style={[styles.line, styles.headLine, { borderBottomColor: theme.border }]}>
        {COLUMNS.map((column, index) => (
          <Cell key={column.title} index={index}>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2} style={styles.head}>
              {column.title}
            </ThemedText>
          </Cell>
        ))}
      </View>
      {items.map((item) => {
        const selected = item.id === selectedId;
        const { input } = item;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`Ver detalle de la predicción ${item.id}`}
            accessibilityState={{ selected }}
            onPress={() => onSelect(item.id)}
            style={[
              styles.line,
              styles.bodyLine,
              { borderBottomColor: theme.border, borderLeftColor: selected ? theme.accent : 'transparent' },
              selected && { backgroundColor: theme.accentSoft },
            ]}>
            <Cell index={0}>
              <ThemedText type="small" numberOfLines={2}>
                {formatDateTime(item.created_at)}
              </ThemedText>
            </Cell>
            <Cell index={1}>
              <ThemedText type="smallBold" numberOfLines={1}>
                {input.company_domain ?? '—'}
              </ThemedText>
              {showUser ? (
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {`Usuario ${item.user_id}`}
                </ThemedText>
              ) : null}
            </Cell>
            <Cell index={2}>
              <Badge label={input.stage} />
            </Cell>
            <Cell index={3}>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {input.sector}
              </ThemedText>
            </Cell>
            <Cell index={4}>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {input.country}
              </ThemedText>
            </Cell>
            <Cell index={5}>
              <ThemedText type="smallBold" themeColor="accent" numberOfLines={1}>
                {formatUsd(item.estimated_amount_usd)}
              </ThemedText>
            </Cell>
            <Cell index={6}>
              <ThemedText
                type="small"
                themeColor={item.actual_amount_usd == null ? 'textSecondary' : 'text'}
                numberOfLines={1}>
                {actualLabel(item)}
              </ThemedText>
            </Cell>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: 1,
  },
  headLine: { borderLeftWidth: 3, borderLeftColor: 'transparent' },
  bodyLine: { minHeight: 56, paddingVertical: Spacing.two, borderLeftWidth: 3 },
  cell: { minWidth: 0, justifyContent: 'center' },
  head: { fontWeight: 600, paddingVertical: Spacing.three },
});
