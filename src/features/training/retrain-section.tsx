import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ApiError } from '@/api/client';
import type { RetrainResponse } from '@/api/types';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatPercent } from '@/lib/format';

import { ActionButton } from './action-button';
import { retrainModel } from './api';
import { ErrorText, StatRow } from './stat-row';

function retrainErrorMessage(e: unknown): string {
  if (!(e instanceof ApiError)) return 'No se pudo reentrenar el modelo. Inténtalo de nuevo.';
  if (e.status === 409) return 'Ya hay un reentrenamiento en curso. Espera a que termine.';
  return e.detail;
}

function ActivationBadge({ activated }: { activated: boolean }) {
  const theme = useTheme();
  return (
    <View
      accessibilityLabel={activated ? 'Versión activada' : 'Versión inactiva'}
      style={[styles.badge, { backgroundColor: activated ? theme.accent : theme.warning }]}>
      <ThemedText type="label" style={{ color: activated ? theme.accentText : theme.background }}>
        {activated ? 'Activada' : 'Inactiva'}
      </ThemedText>
    </View>
  );
}

interface RetrainSectionProps {
  token: string | null;
  /** Reports the in-flight state so the screen can show it in the "Progreso" card. */
  onBusyChange?: (busy: boolean) => void;
  /** Called after a retrain answered successfully (activated or not). */
  onRetrained?: () => void;
}

export function RetrainSection({ token, onBusyChange, onRetrained }: RetrainSectionProps) {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RetrainResponse | null>(null);

  async function retrain() {
    setError(null);
    setBusy(true);
    onBusyChange?.(true);
    try {
      setResult(await retrainModel(token));
      onRetrained?.();
    } catch (e) {
      setResult(null);
      setError(retrainErrorMessage(e));
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return (
    <Card title="2. Reentrenar">
      <ThemedText type="small" themeColor="textSecondary">
        Se usan todas las rondas cargadas con una nueva partición 80/20.
      </ThemedText>
      <View style={styles.actionRow}>
        <ActionButton label="Reentrenar modelo" busy={busy} onPress={() => void retrain()} />
        <View style={styles.note}>
          <Icon name="clock" color="textSecondary" />
          <ThemedText type="small" themeColor="textSecondary">
            Puede tardar unos 20 segundos
          </ThemedText>
        </View>
      </View>
      <View style={[styles.rule, { borderColor: theme.border, backgroundColor: theme.background }]}>
        <View style={[styles.code, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="mono">MAE_log nuevo ≤ MAE_log activo + 0,01</ThemedText>
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          La versión nueva se activa solo si MAE_log nuevo ≤ MAE_log activo + 0,01. Si no cumple,
          queda inactiva y la API mantiene la versión activa.
        </ThemedText>
      </View>
      {error ? <ErrorText message={error} /> : null}
      {result ? (
        <ThemedView type="backgroundElement" style={styles.result}>
          <View style={styles.header}>
            <ThemedText type="smallBold">{`Versión ${result.version}`}</ThemedText>
            <ActivationBadge activated={result.activated} />
          </View>
          <StatRow label="R²" value={result.metrics.r2.toFixed(3)} />
          <StatRow label="MAE_log" value={result.metrics.mae_log.toFixed(3)} />
          <StatRow label="MdAPE" value={formatPercent(result.metrics.mdape)} />
          <StatRow label="Cobertura ±50 %" value={formatPercent(result.metrics.coverage)} />
          <StatRow label="Filas entrenamiento / prueba" value={`${result.n_train} / ${result.n_test}`} />
          {result.message ? (
            <ThemedText type="small" themeColor="textSecondary">
              {result.message}
            </ThemedText>
          ) : null}
        </ThemedView>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  actionRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three },
  note: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  rule: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.three, gap: Spacing.three },
  code: { borderWidth: 1, borderRadius: Radius.sm, padding: Spacing.three },
  result: { borderRadius: Radius.md, padding: Spacing.three, gap: Spacing.two },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { borderRadius: Radius.sm, paddingHorizontal: Spacing.two, paddingVertical: Spacing.half },
});
