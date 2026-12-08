import { Tabs } from 'expo-router';
import { useWindowDimensions } from 'react-native';

import { AppHeader, Sidebar, WIDE_BREAKPOINT } from '@/components/app-shell';
import { useSession } from '@/auth/session';
import { useActiveModel } from '@/hooks/use-active-model';
import { useTheme } from '@/hooks/use-theme';

export default function AppLayout() {
  const { isAdmin, signOut } = useSession();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { version } = useActiveModel();
  const wide = width >= WIDE_BREAKPOINT;
  const roleLabel = isAdmin ? 'Administrador' : 'Usuario';
  const handleSignOut = () => void signOut();

  return (
    <Tabs
      tabBar={
        wide
          ? (props) => <Sidebar {...props} version={version} roleLabel={roleLabel} onSignOut={handleSignOut} />
          : undefined
      }
      screenOptions={{
        // The shell header shows the "Fundcast / <screen>" breadcrumb; each screen renders its own title.
        header: ({ options }) => (
          <AppHeader
            title={typeof options.title === 'string' ? options.title : ''}
            version={version}
            onSignOut={wide ? undefined : handleSignOut}
          />
        ),
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarLabelStyle: { fontWeight: '600', fontSize: 12 },
        tabBarStyle: { backgroundColor: theme.background, borderTopWidth: 1, borderTopColor: theme.border },
        sceneStyle: { backgroundColor: theme.background },
      }}>
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="predict" options={{ title: 'Predecir' }} />
      <Tabs.Screen name="history" options={{ title: 'Historial' }} />
      <Tabs.Screen name="validate" options={{ title: 'Validar' }} />
      <Tabs.Screen name="metrics" options={{ title: 'Métricas' }} />
      <Tabs.Protected guard={isAdmin}>
        <Tabs.Screen name="training" options={{ title: 'Entrenamiento' }} />
      </Tabs.Protected>
    </Tabs>
  );
}
