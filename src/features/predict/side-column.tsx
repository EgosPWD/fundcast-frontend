import { StyleSheet, View } from 'react-native';

import type { PredictResponse } from '@/api/types';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { KeyValueList } from '@/components/key-value-list';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ResultCard } from './result-card';

const EMPTY = '—';

interface RoundSummaryProps {
  domain: string;
  country: string;
  stage: string;
  year: string;
  modelVersion: number;
}

/** Live recap of the key inputs and the model that will answer. */
export function RoundSummaryCard({ domain, country, stage, year, modelVersion }: RoundSummaryProps) {
  return (
    <Card title="Resumen de la ronda" accessibilityLabel="Resumen de la ronda">
      <KeyValueList
        items={[
          { label: 'Dominio', value: domain.trim() || EMPTY },
          { label: 'País', value: country || EMPTY },
          { label: 'Etapa', value: stage || EMPTY },
          { label: 'Año', value: year || EMPTY },
          { label: 'Modelo activo', value: `v${modelVersion}`, valueColor: 'accent' },
        ]}
      />
    </Card>
  );
}

/** Placeholder until there is an estimate, then the estimate itself. */
export function ResultSlot({ result }: { result: PredictResponse | null }) {
  if (result) return <ResultCard result={result} />;
  return (
    <Card style={styles.empty}>
      <Icon name="predict" size={24} color="textSecondary" />
      <ThemedText type="default" themeColor="textSecondary" style={styles.emptyText}>
        Tu estimación aparecerá aquí
      </ThemedText>
    </Card>
  );
}

export function BeforeEstimateCard() {
  const theme = useTheme();
  return (
    <Card title="Antes de estimar">
      <ThemedText type="small" themeColor="textSecondary" style={styles.body}>
        El resultado es una estimación estadística basada en rondas históricas comparables y no constituye un monto
        garantizado ni una oferta de inversión.
      </ThemedText>
      <View style={[styles.divider, { backgroundColor: theme.border }]} />
      <ThemedText type="small" themeColor="accent" style={styles.body}>
        Los campos opcionales aportan contexto adicional.
      </ThemedText>
    </Card>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.six },
  emptyText: { textAlign: 'center' },
  body: { fontWeight: 400, lineHeight: 22 },
  divider: { height: 1 },
});
