import type { DocumentPickerAsset } from 'expo-document-picker';
import type { ComponentRef, Ref } from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface DropZoneProps {
  /** Called with a file dropped on the zone (web only; native shows just the button). */
  onDropFile: (asset: DocumentPickerAsset) => void;
  children: React.ReactNode;
}

interface DropZoneFrameProps {
  highlighted?: boolean;
  ref?: Ref<ComponentRef<typeof View>>;
  children: React.ReactNode;
}

/** Dashed container of the upload step; shared by the native and web drop zones. */
export function DropZoneFrame({ highlighted = false, ref, children }: DropZoneFrameProps) {
  const theme = useTheme();
  return (
    <View
      ref={ref}
      style={[
        styles.zone,
        { borderColor: highlighted ? theme.accent : theme.border, backgroundColor: theme.background },
      ]}>
      {children}
    </View>
  );
}

/** Native: no drag and drop, the "Seleccionar CSV" button inside is the only way in. */
export function DropZone({ children }: DropZoneProps) {
  return <DropZoneFrame>{children}</DropZoneFrame>;
}

const styles = StyleSheet.create({
  zone: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.three,
  },
});
