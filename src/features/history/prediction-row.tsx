import { Pressable, StyleSheet, View } from 'react-native';

import type { PredictionItem } from '@/api/types';
import { Amount } from '@/components/amount';
import { Badge } from '@/components/badge';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { formatDateTime } from './format-date';

interface RowProps {
  item: PredictionItem;
  showUser: boolean;
  selected: boolean;
  onSelect: () => void;
}

/** Narrow-screen stacked row: domain, key inputs and amount; the selected one gets an accent border. */
export function PredictionRow({ item, showUser, selected, onSelect }: RowProps) {
  const theme = useTheme();
  const { input } = item;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver detalle de la predicción ${item.id}`}
      accessibilityState={{ selected }}
      onPress={onSelect}
      style={[
        styles.row,
        { borderBottomColor: theme.border, borderLeftColor: selected ? theme.accent : 'transparent' },
        selected && { backgroundColor: theme.accentSoft },
      ]}>
      <View style={styles.text}>
        <ThemedText type="smallBold">{input.company_domain ?? '—'}</ThemedText>
        <ThemedText type="mono" themeColor="textSecondary" style={styles.date}>
          {formatDateTime(item.created_at)}
        </ThemedText>
        <Badge label={input.stage} />
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {`${input.sector} · ${input.country}`}
        </ThemedText>
        {showUser ? (
          <ThemedText type="small" themeColor="textSecondary">
            {`Usuario ${item.user_id}`}
          </ThemedText>
        ) : null}
      </View>
      <Amount value={item.estimated_amount_usd} format="compact" size="large" themeColor="accent" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderBottomWidth: 1,
    borderLeftWidth: 3,
  },
  text: { flex: 1, gap: Spacing.one },
  date: { fontSize: 12, lineHeight: 16 },
});
