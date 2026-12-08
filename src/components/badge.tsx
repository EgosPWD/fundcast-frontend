import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface BadgeProps {
  label: string;
  tone?: 'neutral' | 'accent' | 'success';
}

/** Small pill: neutral (outlined), accent (soft emerald) or success (filled emerald). */
export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const theme = useTheme();
  const palette =
    tone === 'success'
      ? { backgroundColor: theme.accent, borderColor: theme.accent, color: theme.accentText }
      : tone === 'accent'
        ? { backgroundColor: theme.accentSoft, borderColor: theme.accent, color: theme.accent }
        : { backgroundColor: 'transparent', borderColor: theme.border, color: theme.text };
  return (
    <View style={[styles.badge, { backgroundColor: palette.backgroundColor, borderColor: palette.borderColor }]}>
      <ThemedText type="small" numberOfLines={1} style={[styles.text, { color: palette.color }]}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
  text: { fontWeight: 600, fontSize: 13, lineHeight: 18 },
});
