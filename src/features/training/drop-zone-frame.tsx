import type { DocumentPickerAsset } from 'expo-document-picker';
import type { ComponentRef, Ref } from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Shared by drop-zone.tsx and drop-zone.web.tsx. It lives in its own module because, on web,
// './drop-zone' resolves to drop-zone.web.tsx itself.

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
