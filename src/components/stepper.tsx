import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface StepperProps {
  steps: string[];
  /** Zero-based index of the active step. */
  activeIndex: number;
}

/** Numbered steps joined by hairlines; the active one is filled with the accent color. */
export function Stepper({ steps, activeIndex }: StepperProps) {
  const theme = useTheme();
  return (
    <View style={styles.row} accessibilityRole="list">
      {steps.map((step, index) => {
        const active = index === activeIndex;
        return (
          <View
            key={step}
            accessible
            accessibilityRole="text"
            accessibilityLabel={`Paso ${index + 1}: ${step}${active ? ', actual' : ''}`}
            style={styles.step}>
            <View
              style={[
                styles.circle,
                active
                  ? { backgroundColor: theme.accent, borderColor: theme.accent }
                  : { backgroundColor: 'transparent', borderColor: theme.border },
              ]}>
              <ThemedText
                type="smallBold"
                style={{ color: active ? theme.accentText : theme.textSecondary }}>
                {index + 1}
              </ThemedText>
            </View>
            <ThemedText type="small" style={{ color: active ? theme.text : theme.textSecondary, fontWeight: active ? 700 : 500 }}>
              {step}
            </ThemedText>
            {index < steps.length - 1 ? <View style={[styles.line, { backgroundColor: theme.border }]} /> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', rowGap: Spacing.two },
  step: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  circle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: { width: 32, height: 1, marginHorizontal: Spacing.two },
});
