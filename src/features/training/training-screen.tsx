import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useSession } from '@/auth/session';
import { PageTitle } from '@/components/page-title';
import { Stepper } from '@/components/stepper';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useMetrics } from '@/features/metrics/use-metrics';
import { reloadActiveModel } from '@/hooks/use-active-model';

import { RetrainSection } from './retrain-section';
import { ModelStatusCard, ProgressCard, RealDataCard } from './side-cards';
import { UploadSection } from './upload-section';

const STEPS = ['Cargar datos', 'Reentrenar'];
/** Two columns need more room than the shell's sidebar breakpoint leaves; below it they stack. */
const SCREEN_MAX_WIDTH = 1200;

/** Admin-only screen (the tab is guarded; the API also answers 403 to other roles). */
export function TrainingScreen() {
  const { token } = useSession();
  const metrics = useMetrics();
  const [uploaded, setUploaded] = useState(false);
  const [retraining, setRetraining] = useState(false);

  function handleRetrained() {
    // Refresh the shell badge/sidebar and the "Estado del modelo" card.
    reloadActiveModel();
    metrics.reload();
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <PageTitle
          title="Entrenamiento del modelo"
          subtitle="Carga nuevos datos y entrena una nueva versión en dos pasos."
        />
        <Stepper steps={STEPS} activeIndex={uploaded ? 1 : 0} />
        <View style={styles.columns}>
          <View style={styles.main} testID="training-main-column">
            <UploadSection token={token} onUploaded={() => setUploaded(true)} />
            <RetrainSection
              token={token}
              onBusyChange={setRetraining}
              onRetrained={handleRetrained}
            />
          </View>
          <View style={styles.side} testID="training-side-column">
            <ModelStatusCard active={metrics.data?.active ?? null} />
            <ProgressCard retraining={retraining} />
            <RealDataCard />
          </View>
        </View>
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
    maxWidth: SCREEN_MAX_WIDTH,
    alignSelf: 'center',
  },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start' },
  // flexShrink: React Native defaults to 0, so on a phone a 480 basis would overflow instead of fitting.
  main: { flexGrow: 2, flexShrink: 1, flexBasis: 480, minWidth: 0, gap: Spacing.four },
  side: { flexGrow: 1, flexShrink: 1, flexBasis: 300, minWidth: 0, gap: Spacing.four },
});
