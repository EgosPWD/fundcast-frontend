import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

interface PageTitleProps {
  title: string;
  subtitle?: string;
  /** Optional trailing actions (buttons, badges). */
  actions?: React.ReactNode;
}

/** Large page title with a muted subtitle and optional right-hand actions. */
export function PageTitle({ title, subtitle, actions }: PageTitleProps) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <ThemedText type="title" accessibilityRole="header">
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="default" themeColor="textSecondary" style={styles.subtitle}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.three, flexWrap: 'wrap' },
  text: { flex: 1, minWidth: 240, gap: Spacing.two },
  subtitle: { fontWeight: 400 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
