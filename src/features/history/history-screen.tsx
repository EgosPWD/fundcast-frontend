import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useSession } from '@/auth/session';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon, type IconName } from '@/components/icon';
import { Notice } from '@/components/notice';
import { PageTitle } from '@/components/page-title';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { HistoryTable } from './history-table';
import { PredictionDetail } from './prediction-detail';
import { PredictionRow } from './prediction-row';
import { useLayoutMode } from './use-layout-mode';
import { usePredictionHistory } from './use-prediction-history';

function ActionButton({
  label,
  icon,
  primary,
  disabled,
  onPress,
}: {
  label: string;
  icon: IconName;
  primary?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.action,
        primary
          ? { backgroundColor: theme.accent }
          : { borderColor: theme.border, borderWidth: 1 },
        { opacity: disabled ? 0.4 : 1 },
      ]}>
      <Icon name={icon} color={primary ? 'accentText' : 'text'} />
      <ThemedText type="smallBold" style={{ color: primary ? theme.accentText : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** S1.b: the caller's previous predictions (all of them for an admin), with input and result. */
export function HistoryScreen() {
  const { isAdmin } = useSession();
  const history = usePredictionHistory();
  const router = useRouter();
  const theme = useTheme();
  const layout = useLayoutMode();
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined);
  const items = history.data?.items ?? [];
  // The first row is selected until the user picks another one that is still on this page.
  const selected = items.find((item) => item.id === selectedId) ?? items[0];

  const footer = (
    <View style={[styles.pager, { borderTopColor: theme.border }]}>
      <ThemedText type="small" themeColor="textSecondary">{`${history.data?.total ?? 0} resultados`}</ThemedText>
      <View style={styles.pagerControls}>
        <ThemedText type="small">{`Página ${history.page} de ${history.totalPages}`}</ThemedText>
        <Button
          label="Anterior"
          variant="secondary"
          disabled={!history.hasPrevious || history.loading}
          onPress={history.previous}
        />
        <Button
          label="Siguiente"
          variant="secondary"
          disabled={!history.hasNext || history.loading}
          onPress={history.next}
        />
      </View>
    </View>
  );

  const empty = history.error ? null : (
    <View style={styles.empty}>
      <ThemedText type="smallBold">Todavía no hay predicciones.</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Cuando estimes el monto de una ronda en la pestaña Predecir, aparecerá aquí.
      </ThemedText>
    </View>
  );

  let list: React.ReactNode;
  if (items.length === 0) {
    list = empty;
  } else if (layout.table) {
    list = (
      <HistoryTable items={items} showUser={isAdmin} selectedId={selected?.id} onSelect={setSelectedId} />
    );
  } else {
    list = items.map((item) => (
      <View key={item.id}>
        <PredictionRow
          item={item}
          showUser={isAdmin}
          selected={item.id === selected?.id}
          onSelect={() => setSelectedId(item.id)}
        />
        {item.id === selected?.id ? (
          <View style={styles.inlineDetail}>
            <PredictionDetail item={item} />
          </View>
        ) : null}
      </View>
    ));
  }

  const listCard = (
    <Card style={styles.listCard}>
      {list}
      {footer}
    </Card>
  );

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={history.loading} onRefresh={history.refresh} />}>
        <PageTitle
          title="Historial de predicciones"
          subtitle="Consulta tus estimaciones anteriores y los datos utilizados."
          actions={
            <>
              <ActionButton label="Actualizar" icon="refresh" disabled={history.loading} onPress={history.refresh} />
              <ActionButton label="Nueva estimación" icon="plus" primary onPress={() => router.push('/predict')} />
            </>
          }
        />

        {history.error ? <Notice tone="error" message={history.error} /> : null}

        {history.loading && !history.data ? (
          <ActivityIndicator accessibilityLabel="Cargando historial" color={theme.accent} />
        ) : layout.table ? (
          <View style={layout.sideDetail ? styles.sideBySide : styles.stacked}>
            <View style={styles.main}>{listCard}</View>
            {selected ? (
              <View style={layout.sideDetail ? styles.side : undefined}>
                <PredictionDetail item={selected} />
              </View>
            ) : null}
          </View>
        ) : (
          listCard
        )}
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
    maxWidth: MaxContentWidth * 2,
    alignSelf: 'center',
  },
  action: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.four,
  },
  listCard: { padding: 0, gap: 0, overflow: 'hidden' },
  sideBySide: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.four },
  stacked: { gap: Spacing.four },
  main: { flex: 1, minWidth: 0 },
  side: { width: 380 },
  inlineDetail: { padding: Spacing.three },
  empty: { padding: Spacing.five, gap: Spacing.one },
  pager: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    borderTopWidth: 1,
    padding: Spacing.three,
  },
  pagerControls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
