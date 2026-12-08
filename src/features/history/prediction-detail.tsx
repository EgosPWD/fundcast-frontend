import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import type { PredictionItem, PredictRequest } from '@/api/types';
import { Badge } from '@/components/badge';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { KeyValueList } from '@/components/key-value-list';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatUsd } from '@/lib/format';

import { formatDate, formatDateTime } from './format-date';

/** Every field of the sent `PredictRequest`, in the form's order. */
const INPUT_FIELDS: { key: keyof PredictRequest; label: string }[] = [
  { key: 'year', label: 'Año' },
  { key: 'announced_date', label: 'Fecha de la ronda' },
  { key: 'founded_year', label: 'Año de fundación' },
  { key: 'stage', label: 'Etapa' },
  { key: 'sector', label: 'Sector' },
  { key: 'country', label: 'País' },
  { key: 'city', label: 'Ciudad' },
  { key: 'investor_count', label: 'Número de inversores' },
  { key: 'lead_investor', label: 'Inversor líder' },
  { key: 'news_mentions', label: 'Menciones en prensa' },
  { key: 'news_source', label: 'Fuente de prensa' },
  { key: 'company_domain', label: 'Dominio de la empresa' },
  { key: 'prev_rounds', label: 'Rondas anteriores' },
  { key: 'prev_amount_usd', label: 'Monto anterior (USD)' },
];

export function actualLabel(item: PredictionItem): string {
  return item.actual_amount_usd == null ? 'Sin validar' : formatUsd(item.actual_amount_usd);
}

function sentValue(key: keyof PredictRequest, value: string | number): string {
  return key === 'announced_date' ? formatDate(String(value)) : String(value);
}

/** Detail of the selected prediction: result, summary and the non-null inputs that were sent. */
export function PredictionDetail({ item }: { item: PredictionItem }) {
  const theme = useTheme();
  const router = useRouter();
  const { input } = item;
  const sent = INPUT_FIELDS.flatMap(({ key, label }) => {
    const value = input[key];
    return value === null || value === undefined || value === '' ? [] : [{ label, value: sentValue(key, value) }];
  });

  return (
    <Card
      title="Detalle de predicción"
      subtitle={input.company_domain ?? undefined}
      right={<Badge label={`Modelo #${item.model_version_id}`} />}>
      <View style={[styles.block, { borderTopColor: theme.border }]}>
        <ThemedText type="small" themeColor="textSecondary">
          Monto estimado
        </ThemedText>
        <ThemedText type="title" themeColor="accent" style={styles.amount}>
          {formatUsd(item.estimated_amount_usd)}
        </ThemedText>
      </View>

      <KeyValueList
        items={[
          { label: 'Fecha de predicción', value: formatDateTime(item.created_at) },
          { label: 'Fecha de la ronda', value: formatDate(input.announced_date) },
          { label: 'Etapa', value: input.stage },
          { label: 'Sector', value: input.sector },
          { label: 'País', value: input.country },
          { label: 'Resultado real', value: actualLabel(item) },
        ]}
      />

      <View style={[styles.block, { borderTopColor: theme.border }]}>
        <ThemedText type="smallBold">Datos enviados</ThemedText>
        {sent.map(({ label, value }) => (
          <View key={label} style={styles.field}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.fieldLabel}>
              {label}
            </ThemedText>
            <ThemedText type="small" style={styles.fieldValue}>
              {value}
            </ThemedText>
          </View>
        ))}
      </View>

      <View style={[styles.block, { borderTopColor: theme.border }]}>
        <Pressable accessibilityRole="link" onPress={() => router.push('/validate')} style={styles.link}>
          <ThemedText type="smallBold" themeColor="accent">
            Validar monto real
          </ThemedText>
          <Icon name="arrow-right" color="accent" />
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  block: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.one },
  amount: { fontSize: 32, lineHeight: 40 },
  field: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three },
  fieldLabel: { flexShrink: 1 },
  fieldValue: { flexShrink: 1, textAlign: 'right' },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
