import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ModelVersionResponse } from '@/api/types';
import { Badge } from '@/components/badge';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { KeyValueList } from '@/components/key-value-list';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import {
  ACCEPTANCE,
  barFraction,
  checkCriteria,
  formatCount,
  formatCriterion,
  formatDateUtc,
  formatMetric,
  formatParam,
  formatPercentEs,
  formatThreshold,
  maeFactor,
  trainingSource,
} from './format';

interface LayoutProps {
  wide: boolean;
}

interface MetricCardProps {
  label: string;
  value: string;
  help: string;
  /** Threshold line and pass/fail verdict; omit for metrics without criterion. */
  target?: string;
  met?: boolean;
}

function MetricCard({ label, value, help, target, met }: MetricCardProps) {
  const theme = useTheme();
  return (
    <Card style={styles.metricCard}>
      <View style={styles.metricHead}>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        {met === undefined ? null : <Badge label={met ? 'Cumple el umbral' : 'No cumple'} tone={met ? 'accent' : 'neutral'} />}
      </View>
      <ThemedText type="subtitle" style={styles.metricValue}>
        {value}
      </ThemedText>
      {target ? (
        <ThemedText type="small" themeColor="textSecondary">
          {target}
        </ThemedText>
      ) : null}
      <View style={[styles.divider, { borderTopColor: theme.border }]} />
      <ThemedText type="small" themeColor="textSecondary" style={styles.help}>
        {help}
      </ThemedText>
    </Card>
  );
}

export function MetricCards({ model, wide }: LayoutProps & { model: ModelVersionResponse }) {
  const { metrics } = model;
  const criteria = checkCriteria(metrics);
  return (
    <View style={[styles.grid, wide && styles.gridWide]}>
      <MetricCard
        label="R²"
        value={formatMetric(metrics.r2)}
        target={`Mínimo ≥ ${formatThreshold(ACCEPTANCE.minR2)}`}
        met={criteria.r2}
        help="Variación del log10 del monto explicada por el modelo."
      />
      <MetricCard
        label="MAE_log"
        value={formatMetric(metrics.mae_log)}
        target={`Máximo ≤ ${formatThreshold(ACCEPTANCE.maxMaeLog)}`}
        met={criteria.maeLog}
        help={`Error absoluto medio en escala log10; equivale aproximadamente a un factor de ${maeFactor(metrics.mae_log)}.`}
      />
      <MetricCard
        label="RMSE_log"
        value={formatMetric(metrics.rmse_log)}
        help="Penaliza más los errores grandes en escala log10."
      />
      <MetricCard
        label="MdAPE"
        value={formatPercentEs(metrics.mdape)}
        help="Error porcentual absoluto mediano sobre el monto en USD."
      />
      <MetricCard
        label="Cobertura ±50 %"
        value={formatPercentEs(metrics.coverage)}
        help="Estimaciones dentro de ±50 % del monto real."
      />
    </View>
  );
}

interface ThresholdBarProps {
  label: string;
  hint: string;
  thresholdLabel: string;
  observed: number;
  threshold: number;
  max: number;
  met: boolean;
}

function ThresholdBar({ label, hint, thresholdLabel, observed, threshold, max, met }: ThresholdBarProps) {
  const theme = useTheme();
  const fill = met ? theme.accent : theme.danger;
  return (
    <View style={styles.bar}>
      <View style={styles.barHead}>
        <ThemedText type="small">
          {label}
          <ThemedText type="small" themeColor="textSecondary">{`  (${hint})`}</ThemedText>
        </ThemedText>
        <View style={styles.barLabels}>
          <ThemedText type="small" themeColor="textSecondary">
            {thresholdLabel}
          </ThemedText>
          <ThemedText type="smallBold" style={{ color: fill }}>{`Observado: ${formatMetric(observed)}`}</ThemedText>
        </View>
      </View>
      <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
        <View style={[styles.fill, { backgroundColor: fill, width: `${barFraction(observed, max) * 100}%` }]} />
        <View style={[styles.marker, { backgroundColor: theme.text, left: `${barFraction(threshold, max) * 100}%` }]} />
      </View>
      <View style={styles.barScale}>
        <ThemedText type="small" themeColor="textSecondary">
          {formatThreshold(0)}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">{`${formatThreshold(threshold)} (Umbral)`}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {formatThreshold(max)}
        </ThemedText>
      </View>
    </View>
  );
}

export function ThresholdComparison({ model }: { model: ModelVersionResponse }) {
  const { metrics } = model;
  const criteria = checkCriteria(metrics);
  return (
    <Card
      accessibilityLabel="Comparación frente a umbrales"
      title="Comparación frente a umbrales"
      subtitle="Desempeño observado respecto a los criterios mínimos y máximos establecidos.">
      <ThresholdBar
        label="R²"
        hint="Mayor es mejor"
        thresholdLabel={`Umbral mínimo: ≥ ${formatThreshold(ACCEPTANCE.minR2)}`}
        observed={metrics.r2}
        threshold={ACCEPTANCE.minR2}
        max={1}
        met={criteria.r2}
      />
      <ThresholdBar
        label="MAE_log"
        hint="Menor es mejor"
        thresholdLabel={`Umbral máximo: ≤ ${formatThreshold(ACCEPTANCE.maxMaeLog)}`}
        observed={metrics.mae_log}
        threshold={ACCEPTANCE.maxMaeLog}
        max={0.8}
        met={criteria.maeLog}
      />
    </Card>
  );
}

export function TrainingData({ model }: { model: ModelVersionResponse }) {
  return (
    <Card title="Datos del entrenamiento" subtitle="Partición y metadatos de la versión activa.">
      <KeyValueList
        items={[
          { label: 'Entrenamiento', value: `${formatCount(model.n_train)} filas` },
          { label: 'Prueba', value: `${formatCount(model.n_test)} filas` },
          { label: 'Datos', value: trainingSource(model.training_file_id) },
          { label: 'Creado', value: formatDateUtc(model.created_at) },
        ]}
      />
    </Card>
  );
}

function CriterionRow({ label, value, met, wide }: LayoutProps & { label: string; value: number; met: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.tableRow, { borderTopColor: theme.border }]}>
      <ThemedText type="default" style={styles.cellGrow}>
        {label}
      </ThemedText>
      <View style={styles.cellValue}>
        {wide ? null : (
          <ThemedText type="small" themeColor="textSecondary">
            Valor observado
          </ThemedText>
        )}
        <ThemedText type="mono">{formatCriterion(value)}</ThemedText>
      </View>
      <View style={styles.cellStatus}>
        <Badge label={met ? 'Cumple' : 'No cumple'} tone={met ? 'accent' : 'neutral'} />
      </View>
    </View>
  );
}

export function AcceptanceCriteria({ model, wide }: LayoutProps & { model: ModelVersionResponse }) {
  const theme = useTheme();
  const { metrics } = model;
  const criteria = checkCriteria(metrics);
  return (
    <Card title="Criterios de aceptación">
      <View>
        {wide ? (
          <View style={styles.tableHead}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.cellGrow}>
              Criterio
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.cellValue}>
              Valor observado
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.cellStatus}>
              Estado
            </ThemedText>
          </View>
        ) : null}
        <CriterionRow
          wide={wide}
          label={`R² ≥ ${formatThreshold(ACCEPTANCE.minR2)}`}
          value={metrics.r2}
          met={criteria.r2}
        />
        <CriterionRow
          wide={wide}
          label={`MAE_log ≤ ${formatThreshold(ACCEPTANCE.maxMaeLog)}`}
          value={metrics.mae_log}
          met={criteria.maeLog}
        />
      </View>
      <View style={[styles.divider, { borderTopColor: theme.border }]} />
      <ThemedText type="small" themeColor="textSecondary">
        Cumplir los umbrales de aceptación evalúa el desempeño global del modelo y no garantiza precisión en cada
        estimación individual.
      </ThemedText>
    </Card>
  );
}

function VersionRow({ model, wide }: LayoutProps & { model: ModelVersionResponse }) {
  const theme = useTheme();
  const cell = (caption: string, text: string, flex: object, align?: 'right') => (
    <View style={[flex, align && styles.alignEnd]}>
      {wide ? null : (
        <ThemedText type="small" themeColor="textSecondary">
          {caption}
        </ThemedText>
      )}
      <ThemedText type="mono" themeColor={model.is_active ? 'text' : 'textSecondary'}>
        {text}
      </ThemedText>
    </View>
  );
  const badge = <Badge label={model.is_active ? 'Activa' : 'Inactiva'} tone={model.is_active ? 'success' : 'neutral'} />;
  return (
    <View
      accessibilityLabel={`Versión ${model.version} del historial`}
      style={[styles.versionRow, wide && styles.versionRowWide, { borderTopColor: theme.border }]}>
      {wide ? (
        <>
          <ThemedText type="mono" style={[styles.versionTag, styles.colVersion]}>{`v${model.version}`}</ThemedText>
          <View style={styles.colState}>{badge}</View>
        </>
      ) : (
        <View style={styles.versionHead}>
          <ThemedText type="mono" style={styles.versionTag}>{`v${model.version}`}</ThemedText>
          {badge}
        </View>
      )}
      {cell('R²', formatMetric(model.metrics.r2), styles.colNumber, wide ? 'right' : undefined)}
      {cell('MAE_log', formatMetric(model.metrics.mae_log), styles.colNumber, wide ? 'right' : undefined)}
      {cell('Filas de entrenamiento', `${formatCount(model.n_train)} filas`, styles.colRows, wide ? 'right' : undefined)}
      {cell('Fecha de creación', formatDateUtc(model.created_at), styles.colDate, wide ? 'right' : undefined)}
    </View>
  );
}

export function VersionHistory({ versions, wide }: LayoutProps & { versions: ModelVersionResponse[] }) {
  return (
    <Card
      title="Historial de versiones"
      right={
        <ThemedText type="small" themeColor="textSecondary">
          Mayor R² es mejor · Menor MAE es mejor
        </ThemedText>
      }>
      {versions.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No hay versiones registradas.
        </ThemedText>
      ) : (
        <View>
          {wide ? (
            <View style={[styles.versionRow, styles.versionRowWide, styles.tableHead]}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.colVersion}>
                Versión
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.colState}>
                Estado
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={[styles.colNumber, styles.textEnd]}>
                R²
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={[styles.colNumber, styles.textEnd]}>
                MAE_log
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={[styles.colRows, styles.textEnd]}>
                Filas de entrenamiento
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={[styles.colDate, styles.textEnd]}>
                Fecha de creación
              </ThemedText>
            </View>
          ) : null}
          {versions.map((model) => (
            <VersionRow key={model.version} model={model} wide={wide} />
          ))}
        </View>
      )}
    </Card>
  );
}

export function Hyperparameters({ params }: { params: ModelVersionResponse['params'] }) {
  const theme = useTheme();
  const [open, setOpen] = useState(true);
  return (
    <Card accessibilityLabel="Detalle de hiperparámetros">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Hiperparámetros"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.collapseHead}>
        <ThemedText type="default" style={styles.collapseTitle}>
          Hiperparámetros
        </ThemedText>
        <View style={open ? styles.chevronOpen : undefined}>
          <Icon name="chevron-down" />
        </View>
      </Pressable>
      {open ? (
        <View style={styles.tiles}>
          {Object.entries(params).map(([key, value]) => (
            <View key={key} style={[styles.paramTile, { borderColor: theme.border, backgroundColor: theme.background }]}>
              <ThemedText type="code" themeColor="textSecondary">
                {key}
              </ThemedText>
              <ThemedText type="smallBold">{formatParam(value)}</ThemedText>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  grid: { gap: Spacing.three },
  gridWide: { flexDirection: 'row' },
  metricCard: { flex: 1, gap: Spacing.two },
  metricHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  metricValue: { fontVariant: ['tabular-nums'] },
  help: { fontWeight: 400 },
  divider: { borderTopWidth: 1, marginVertical: Spacing.one },
  bar: { gap: Spacing.two },
  barHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  barLabels: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  track: { height: 8, borderRadius: Radius.pill, overflow: 'hidden', justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: Radius.pill },
  marker: { position: 'absolute', top: 0, bottom: 0, width: 2 },
  barScale: { flexDirection: 'row', justifyContent: 'space-between' },
  tableHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingBottom: Spacing.two },
  tableRow: { borderTopWidth: 1, paddingVertical: Spacing.three, gap: Spacing.two },
  cellGrow: { flex: 2 },
  cellValue: { flex: 1, gap: Spacing.half },
  cellStatus: { flex: 1, alignItems: 'flex-start' },
  versionRow: { borderTopWidth: 1, paddingVertical: Spacing.three, gap: Spacing.two },
  versionRowWide: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  versionHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  versionTag: { fontWeight: 700 },
  colVersion: { flex: 1 },
  colState: { flex: 1 },
  colNumber: { flex: 1 },
  colRows: { flex: 2 },
  colDate: { flex: 2 },
  alignEnd: { alignItems: 'flex-end' },
  textEnd: { textAlign: 'right' },
  collapseHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 },
  collapseTitle: { fontWeight: 700, fontSize: 18, lineHeight: 24 },
  chevronOpen: { transform: [{ rotate: '180deg' }] },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  paramTile: {
    flexGrow: 1,
    flexBasis: 200,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: Spacing.one,
  },
});
