import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface InfoBannerProps {
  message: string;
}

/** Bordered row with an info icon and a short explanatory text. */
export function InfoBanner({ message }: InfoBannerProps) {
  const theme = useTheme();
  return (
    <View style={[styles.banner, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
      <Icon name="info" color="textSecondary" />
      <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
        {message}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  text: { flex: 1, fontWeight: 400 },
});
