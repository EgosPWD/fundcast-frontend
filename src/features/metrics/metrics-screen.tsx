import { ActivityIndicator, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Badge } from '@/components/badge';
import { Button } from '@/components/button';
import { WIDE_BREAKPOINT } from '@/components/app-shell';
import { Icon } from '@/components/icon';
import { InfoBanner } from '@/components/info-banner';
import { Notice } from '@/components/notice';
import { PageTitle } from '@/components/page-title';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { checkCriteria, criteriaMessage } from './format';
import {
  AcceptanceCriteria,
  Hyperparameters,
  MetricCards,
  ThresholdComparison,
  TrainingData,
  VersionHistory,
} from './metric-sections';
import { useMetrics } from './use-metrics';

const WIDE_CONTENT_WIDTH = 1280;

export function MetricsScreen() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  const { data, error, loading, reload } = useMetrics();
  const active = data?.active ?? null;

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <PageTitle
          title="Métricas del modelo"
          subtitle="Evalúa el desempeño y consulta las versiones del modelo."
          actions={
            <>
              {active ? <Badge label={`Modelo v${active.version}`} tone="accent" /> : null}
              <View style={styles.refresh}>
                <Icon name="refresh" color="text" />
                <Button label="Actualizar" variant="secondary" disabled={loading} onPress={reload} />
              </View>
            </>
          }
        />

        {loading ? <ActivityIndicator accessibilityLabel="Cargando métricas" color={theme.accent} /> : null}
        {error ? <Notice tone="error" message={error} /> : null}

        {data ? (
          <>
            {active ? (
              <View accessibilityLabel="Modelo activo" style={styles.stack}>
                <InfoBanner message={criteriaMessage(checkCriteria(active.metrics))} />
                <MetricCards model={active} wide={wide} />
                <View style={[styles.stack, wide && styles.rowWide]}>
                  <View style={wide ? styles.twoThirds : undefined}>
                    <ThresholdComparison model={active} />
                  </View>
                  <View style={wide ? styles.oneThird : undefined}>
                    <TrainingData model={active} />
                  </View>
                </View>
                <AcceptanceCriteria model={active} wide={wide} />
              </View>
            ) : (
              <ThemedText>Todavía no hay un modelo activo.</ThemedText>
            )}
            <VersionHistory versions={data.versions} wide={wide} />
            {active ? <Hyperparameters params={active.params} /> : null}
          </>
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
    width: '100%',
    maxWidth: WIDE_CONTENT_WIDTH,
    alignSelf: 'center',
  },
  stack: { gap: Spacing.four },
  rowWide: { flexDirection: 'row', alignItems: 'stretch' },
  twoThirds: { flex: 2 },
  oneThird: { flex: 1 },
  refresh: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
});
