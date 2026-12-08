import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import type { PredictionItem } from '@/api/types';
import { WIDE_BREAKPOINT } from '@/components/app-shell';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { InfoBanner } from '@/components/info-banner';
import { Notice } from '@/components/notice';
import { PageTitle } from '@/components/page-title';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePredictionHistory } from '@/features/history/use-prediction-history';
import { useTheme } from '@/hooks/use-theme';

import { ValidateEditor } from './validate-editor';
import { ValidateRow } from './validate-row';
import { ValidateTable } from './validate-table';

/** Fill by hand the real amount of each prediction (optional); only real amounts are trained on. */
export function ValidateScreen() {
  const history = usePredictionHistory();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // Rows saved in this session: the PATCH response replaces the row without reloading the page.
  const [saved, setSaved] = useState<Record<number, PredictionItem>>({});

  const items = (history.data?.items ?? []).map((item) => saved[item.id] ?? item);
  const selected = items.find((item) => item.id === selectedId) ?? null;

  const editor = selected ? (
    <ValidateEditor
      key={selected.id}
      item={selected}
      onSaved={(item) => {
        setSaved((prev) => ({ ...prev, [item.id]: item }));
        setSelectedId(null);
      }}
      onCancel={() => setSelectedId(null)}
    />
  ) : null;

  const list =
    items.length === 0 ? (
      history.error ? null : (
        <View style={styles.empty}>
          <ThemedText type="smallBold">Todavía no hay predicciones para validar.</ThemedText>
        </View>
      )
    ) : wide ? (
      <ValidateTable items={items} selectedId={selectedId} onSelect={setSelectedId} />
    ) : (
      items.map((item) => (
        <ValidateRow key={item.id} item={item} selected={item.id === selectedId} onSelect={() => setSelectedId(item.id)}>
          {editor}
        </ValidateRow>
      ))
    );

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PageTitle
          title="Validar predicciones"
          subtitle="Registra el monto real para comparar la estimación."
          actions={
            <View style={styles.refresh}>
              <Icon name="refresh" color="text" />
              <Button label="Actualizar" variant="secondary" fullWidth={false} disabled={history.loading} onPress={history.refresh} />
            </View>
          }
        />
        <InfoBanner message="El monto real es opcional. El modelo se reentrena solo con montos reales, nunca con estimaciones de la IA." />

        {history.error ? <Notice tone="error" message={history.error} /> : null}

        {history.loading && !history.data ? (
          <ActivityIndicator accessibilityLabel="Cargando predicciones" color={theme.accent} />
        ) : (
          <View style={wide ? styles.wideLayout : undefined}>
            <View style={[styles.table, { borderColor: theme.border, backgroundColor: theme.backgroundElement }, wide && styles.tableWide]}>
              {list}
              <View style={[styles.footer, { borderTopColor: theme.border }]}>
                <ThemedText type="small" themeColor="textSecondary">{`${history.data?.total ?? 0} resultados`}</ThemedText>
                <View style={styles.pager}>
                  <ThemedText type="small" themeColor="textSecondary">{`Página ${history.page} de ${history.totalPages}`}</ThemedText>
                  <Button
                    label="‹"
                    accessibilityLabel="Anterior"
                    variant="secondary"
                    fullWidth={false}
                    disabled={!history.hasPrevious || history.loading}
                    onPress={history.previous}
                  />
                  <Button
                    label="›"
                    accessibilityLabel="Siguiente"
                    variant="secondary"
                    fullWidth={false}
                    disabled={!history.hasNext || history.loading}
                    onPress={history.next}
                  />
                </View>
              </View>
            </View>
            {wide && editor ? <View style={styles.panel}>{editor}</View> : null}
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth * 1.6,
    alignSelf: 'center',
  },
  refresh: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  wideLayout: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  table: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  tableWide: { flex: 1 },
  panel: { width: 340 },
  empty: { padding: Spacing.five },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.three,
    borderTopWidth: 1,
    padding: Spacing.three,
  },
  pager: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
