import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { ModelVersionResponse } from '@/api/types';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { KeyValueList } from '@/components/key-value-list';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { formatCount, formatMetric } from '@/features/metrics/format';
import { useTheme } from '@/hooks/use-theme';

const PROGRESS_STEPS = ['Preparar datos', 'Entrenar', 'Evaluar', 'Decidir activación'];

/** "Estado del modelo": the active version as `GET /metrics` reports it. */
export function ModelStatusCard({ active }: { active: ModelVersionResponse | null }) {
  return (
    <Card title="Estado del modelo">
      {active ? (
        <KeyValueList
          items={[
            { label: 'Modelo activo', value: `v${active.version}` },
            { label: 'MAE_log', value: formatMetric(active.metrics.mae_log) },
            { label: 'R²', value: formatMetric(active.metrics.r2) },
            {
              label: 'Datos',
              value: active.training_file_id == null ? '—' : `Archivo #${active.training_file_id}`,
            },
            { label: 'Entrenamiento', value: `${formatCount(active.n_train)} filas` },
            { label: 'Prueba', value: `${formatCount(active.n_test)} filas` },
          ]}
        />
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Sin modelo activo
        </ThemedText>
      )}
    </Card>
  );
}

/** Explanatory steps of a retrain. The API answers once, so no per-step progress is simulated. */
export function ProgressCard({ retraining }: { retraining: boolean }) {
  const theme = useTheme();
  return (
    <Card
      title="Progreso"
      subtitle={retraining ? undefined : 'El progreso aparecerá al iniciar'}>
      {retraining ? (
        <View style={styles.row}>
          <ActivityIndicator color={theme.accent} />
          <ThemedText type="small">Reentrenando…</ThemedText>
        </View>
      ) : null}
      <View style={styles.list}>
        {PROGRESS_STEPS.map((step) => (
          <View key={step} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: theme.border }]} />
            <ThemedText type="small" themeColor="textSecondary">
              {step}
            </ThemedText>
          </View>
        ))}
      </View>
    </Card>
  );
}

export function RealDataCard() {
  return (
    <Card>
      <View style={styles.row}>
        <Icon name="shield" size={20} color="accent" />
        <ThemedText type="default" style={styles.heading} accessibilityRole="header">
          Solo datos reales
        </ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Las estimaciones generadas por IA nunca se utilizan como objetivos reales de entrenamiento.
      </ThemedText>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  list: { gap: Spacing.three },
  dot: { width: 8, height: 8, borderRadius: Radius.pill },
  heading: { fontWeight: 700 },
});
