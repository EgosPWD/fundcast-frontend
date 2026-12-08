import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge } from '@/components/badge';
import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Window width (px) from which the sidebar replaces the bottom tabs. */
export const WIDE_BREAKPOINT = 900;
export const SIDEBAR_WIDTH = 240;

const NAV_ITEMS: Record<string, { title: string; icon: IconName }> = {
  predict: { title: 'Predecir', icon: 'predict' },
  history: { title: 'Historial', icon: 'history' },
  validate: { title: 'Validar', icon: 'validate' },
  metrics: { title: 'Métricas', icon: 'metrics' },
  training: { title: 'Entrenamiento', icon: 'training' },
};

interface SignOutButtonProps {
  onPress: () => void;
  /** Show the icon next to the text (sidebar) instead of a text-only link (header). */
  withIcon?: boolean;
}

export function SignOutButton({ onPress, withIcon }: SignOutButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Cerrar sesión"
      onPress={onPress}
      style={[styles.signOut, withIcon && styles.signOutRow]}>
      {withIcon ? <Icon name="logout" /> : null}
      <ThemedText type={withIcon ? 'small' : 'link'} themeColor={withIcon ? 'textSecondary' : undefined}>
        Salir
      </ThemedText>
    </Pressable>
  );
}

interface AppHeaderProps {
  title: string;
  version: number | null;
  /** Sign-out lives in the header only when there is no sidebar. */
  onSignOut?: () => void;
}

/** Top bar: "Fundcast / <screen>" breadcrumb on the left, active model badge on the right. */
export function AppHeader({ title, version, onSignOut }: AppHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.header,
        { backgroundColor: theme.background, borderBottomColor: theme.border, paddingTop: insets.top },
      ]}>
      <View style={styles.headerRow}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.breadcrumb} numberOfLines={1}>
          {`Fundcast / ${title}`}
        </ThemedText>
        <View style={styles.headerRight}>
          {version !== null ? <Badge label={`Modelo v${version}`} /> : null}
          {onSignOut ? <SignOutButton onPress={onSignOut} /> : null}
        </View>
      </View>
    </View>
  );
}

interface SidebarProps extends BottomTabBarProps {
  version: number | null;
  roleLabel: string;
  onSignOut: () => void;
}

/** Left navigation for wide screens: brand, nav items, active model, role and sign-out. */
export function Sidebar({ state, navigateToTab, version, roleLabel, onSignOut }: SidebarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.sidebar,
        { backgroundColor: theme.background, borderRightColor: theme.border, paddingTop: insets.top + Spacing.three },
      ]}>
      <View style={styles.brand}>
        <View style={[styles.mark, { backgroundColor: theme.accent }]}>
          <Icon name="metrics" size={16} color="accentText" />
        </View>
        <ThemedText type="subtitle" style={styles.brandName}>
          Fundcast
        </ThemedText>
      </View>

      <View style={styles.nav} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const item = NAV_ITEMS[route.name];
          if (!item) return null;
          const focused = state.index === index;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={item.title}
              accessibilityState={{ selected: focused }}
              onPress={() => navigateToTab(route.key)}
              style={[styles.navItem, focused && { backgroundColor: theme.accentSoft }]}>
              <Icon name={item.icon} color={focused ? 'accent' : 'textSecondary'} />
              <ThemedText type="small" style={{ color: focused ? theme.accent : theme.textSecondary, fontWeight: 600 }}>
                {item.title}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.footer, { borderTopColor: theme.border, paddingBottom: insets.bottom + Spacing.three }]}>
        <View style={[styles.modelPill, { borderColor: theme.border }]}>
          <ThemedText type="small" style={styles.modelText}>
            {version !== null ? `Modelo activo / v${version}` : 'Sin modelo activo'}
          </ThemedText>
        </View>
        <View style={styles.role}>
          <Icon name="user" />
          <ThemedText type="small" themeColor="textSecondary">
            {roleLabel}
          </ThemedText>
        </View>
        <SignOutButton onPress={onSignOut} withIcon />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { borderBottomWidth: 1 },
  headerRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  breadcrumb: { flex: 1, fontWeight: 500 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  sidebar: { width: SIDEBAR_WIDTH, borderRightWidth: 1, paddingHorizontal: Spacing.three },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.two, marginBottom: Spacing.four },
  mark: { width: 32, height: 32, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  brandName: { fontSize: 20, lineHeight: 26 },
  nav: { flex: 1, gap: Spacing.one },
  navItem: {
    minHeight: TouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
  },
  footer: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.two },
  modelPill: { borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  modelText: { fontWeight: 600 },
  role: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, minHeight: TouchTarget },
  signOut: { paddingHorizontal: Spacing.three, minHeight: TouchTarget, justifyContent: 'center' },
  signOutRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: Spacing.three },
});
