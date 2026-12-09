import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface CollapsibleGroupProps {
  title: string;
  children: React.ReactNode;
}

/** Bordered group that hides its fields until the header is pressed. Starts collapsed. */
export function CollapsibleGroup({ title, children }: CollapsibleGroupProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.group, { borderColor: theme.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={styles.header}>
        <ThemedText type="default" style={styles.title}>
          {title}
        </ThemedText>
        <Icon name={open ? 'chevron-down' : 'chevron-right'} size={20} color="text" />
      </Pressable>
      {open ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderWidth: 1, borderRadius: Radius.md },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    minHeight: 48,
  },
  title: { fontWeight: 600 },
  body: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: Spacing.three },
});
