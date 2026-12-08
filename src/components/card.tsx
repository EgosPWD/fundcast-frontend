import { StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface CardProps extends ViewProps {
  title?: string;
  subtitle?: string;
  /** Trailing slot in the card header (badge, button...). */
  right?: React.ReactNode;
  children?: React.ReactNode;
}

/** Bordered, rounded surface with an optional title row. */
export function Card({ title, subtitle, right, children, style, ...rest }: CardProps) {
  const theme = useTheme();
  const hasHeader = Boolean(title || subtitle || right);
  return (
    <View
      style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }, style]}
      {...rest}>
      {hasHeader ? (
        <View style={styles.header}>
          <View style={styles.titles}>
            {title ? (
              <ThemedText type="default" style={styles.title} accessibilityRole="header">
                {title}
              </ThemedText>
            ) : null}
            {subtitle ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.subtitle}>
                {subtitle}
              </ThemedText>
            ) : null}
          </View>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.four, gap: Spacing.three },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.three },
  titles: { flex: 1, gap: Spacing.one },
  title: { fontWeight: 700, fontSize: 18, lineHeight: 24 },
  subtitle: { fontWeight: 400 },
});
