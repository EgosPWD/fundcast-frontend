import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePredictionHistory } from '@/features/history/use-prediction-history';
import { useTheme } from '@/hooks/use-theme';

import { ValidateRow } from './validate-row';

/** Fill by hand the real amount of each prediction (optional); only real amounts are trained on. */
export function ValidateScreen() {
  const history = usePredictionHistory();
  const theme = useTheme();
  const items = history.data?.items ?? [];

  return (
    <ThemedView style={styles.container}>
      <PageHeader
        title="Validar predicciones"
        subtitle="Llenar el monto real es opcional. El modelo se reentrena solo con montos reales, nunca con lo que predijo la IA."
        action={<Button label="Actualizar" variant="secondary" disabled={history.loading} onPress={history.refresh} />}
      />

      {history.error ? <Notice tone="error" message={history.error} /> : null}

      {history.loading && !history.data ? (
        <ActivityIndicator accessibilityLabel="Cargando predicciones" color={theme.accent} />
      ) : (
        <FlatList
          data={items}
          // A new page brings new rows: the key resets each row's typed amount.
          keyExtractor={(item) => `${item.id}-${item.actual_amount_usd ?? ''}`}
          renderItem={({ item }) => <ValidateRow item={item} />}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            history.error ? undefined : (
              <View style={styles.empty}>
                <ThemedText type="smallBold">Todavía no hay predicciones para validar.</ThemedText>
              </View>
            )
          }
        />
      )}

      <ThemedView style={[styles.pager, { borderTopColor: theme.border }]}>
        <Button
          label="Anterior"
          variant="secondary"
          disabled={!history.hasPrevious || history.loading}
          onPress={history.previous}
        />
        <ThemedText type="mono">{`Página ${history.page} de ${history.totalPages}`}</ThemedText>
        <Button
          label="Siguiente"
          variant="secondary"
          disabled={!history.hasNext || history.loading}
          onPress={history.next}
        />
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  list: { flexGrow: 1 },
  empty: { paddingVertical: Spacing.five },
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    borderTopWidth: 1,
    paddingTop: Spacing.three,
  },
});
