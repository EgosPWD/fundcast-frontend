import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  busy?: boolean;
  disabled?: boolean;
  /** Stretch to the container width (default for primary). */
  fullWidth?: boolean;
  /** Screen-reader name when the visible label repeats on screen; defaults to `label`. */
  accessibilityLabel?: string;
  /** Decorative icon drawn before the label, inside the button. */
  icon?: IconName;
}

/** The single button of the app: emerald primary, outlined secondary. Ignores presses while busy. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  busy = false,
  disabled = false,
  fullWidth,
  accessibilityLabel,
  icon,
}: ButtonProps) {
  const theme = useTheme();
  const inactive = busy || disabled;
  const primary = variant === 'primary';
  const stretch = fullWidth ?? primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      style={[
        styles.button,
        stretch && styles.stretch,
        primary
          ? { backgroundColor: theme.accent }
          : { backgroundColor: 'transparent', borderColor: theme.border, borderWidth: 1 },
        { opacity: disabled && !busy ? 0.4 : busy ? 0.7 : 1 },
      ]}>
      {busy ? (
        <ActivityIndicator color={primary ? theme.accentText : theme.text} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Icon name={icon} color={primary ? 'accentText' : 'text'} testID={`button-icon-${icon}`} />
          ) : null}
          <ThemedText type="smallBold" style={{ color: primary ? theme.accentText : theme.text }}>
            {label}
          </ThemedText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TouchTarget + 4,
    minWidth: TouchTarget,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stretch: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
