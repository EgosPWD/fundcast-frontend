import { StyleSheet, Text, View } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type IconName =
  | 'predict'
  | 'history'
  | 'validate'
  | 'metrics'
  | 'training'
  | 'user'
  | 'logout'
  | 'refresh'
  | 'plus'
  | 'info'
  | 'upload'
  | 'clock'
  | 'shield'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'arrow-right';

const GLYPHS: Record<Exclude<IconName, 'info'>, string> = {
  predict: '▦',
  history: '↺',
  validate: '✓',
  metrics: '▥',
  training: '⟳',
  user: '●',
  logout: '⇥',
  refresh: '↻',
  plus: '+',
  upload: '↑',
  clock: '◷',
  shield: '◈',
  'chevron-down': '⌄',
  'chevron-left': '‹',
  'chevron-right': '›',
  'arrow-right': '→',
};

interface IconProps {
  name: IconName;
  size?: number;
  color?: ThemeColor;
  testID?: string;
}

/** Decorative icon (glyph or plain View). Always hidden from screen readers: pair it with a text label. */
export function Icon({ name, size = 18, color = 'textSecondary', testID }: IconProps) {
  const theme = useTheme();
  const tint = theme[color];
  const hidden = {
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
    'aria-hidden': true,
  } as const;

  if (name === 'info') {
    return (
      <View
        {...hidden}
        testID={testID}
        style={[
          styles.box,
          { width: size, height: size, borderRadius: size / 2, borderWidth: 1.5, borderColor: tint },
        ]}>
        <Text style={{ color: tint, fontSize: size * 0.6, lineHeight: size * 0.8, fontWeight: '700' }}>i</Text>
      </View>
    );
  }

  return (
    <View {...hidden} testID={testID} style={[styles.box, { width: size, height: size }]}>
      <Text style={{ color: tint, fontSize: size, lineHeight: size * 1.1, textAlign: 'center' }}>
        {GLYPHS[name]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
