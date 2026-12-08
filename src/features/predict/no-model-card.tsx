import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ADMIN_STEPS = [
  '1. En Entrenamiento, sube un CSV con rondas de financiación.',
  '2. Pulsa Reentrenar para crear la primera versión del modelo.',
  '3. Vuelve a Predecir: el formulario se carga solo.',
];

interface NoModelCardProps {
  isAdmin: boolean;
  onGoToTraining: () => void;
}

/** First start: the database is empty, so there is no model to predict with yet. */
export function NoModelCard({ isAdmin, onGoToTraining }: NoModelCardProps) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="subtitle" accessibilityRole="header">
        Todavía no hay un modelo entrenado
      </ThemedText>
      {isAdmin ? (
        <>
          <ThemedText themeColor="textSecondary">Para empezar:</ThemedText>
          <View style={styles.steps}>
            {ADMIN_STEPS.map((step) => (
              <ThemedText key={step}>{step}</ThemedText>
            ))}
          </View>
          <Button label="Ir a Entrenamiento" onPress={onGoToTraining} />
        </>
      ) : (
        <ThemedText themeColor="textSecondary">
          Un administrador debe subir un CSV y entrenar el modelo. Cuando esté listo, esta pantalla se cargará sola.
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 520,
    gap: Spacing.three,
    padding: Spacing.four,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  steps: { gap: Spacing.two },
});
