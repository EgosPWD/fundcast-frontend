import type { DocumentPickerAsset } from 'expo-document-picker';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import type { View } from 'react-native';

import { DropZoneFrame, type DropZoneProps } from './drop-zone-frame';

/** Web: the dashed zone also accepts a CSV dragged from the file explorer. */
export function DropZone({ onDropFile, children }: DropZoneProps) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    const node = ref.current as unknown as HTMLElement | null;
    if (!node) return;
    const onDragOver = (event: DragEvent) => {
      event.preventDefault();
      setOver(true);
    };
    const onDragLeave = () => setOver(false);
    const onDrop = (event: DragEvent) => {
      event.preventDefault();
      setOver(false);
      const file = event.dataTransfer?.files[0];
      if (!file) return;
      const asset: DocumentPickerAsset = {
        uri: URL.createObjectURL(file),
        name: file.name,
        size: file.size,
        mimeType: file.type || 'text/csv',
        lastModified: file.lastModified,
        file,
      };
      onDropFile(asset);
    };
    node.addEventListener('dragover', onDragOver);
    node.addEventListener('dragleave', onDragLeave);
    node.addEventListener('drop', onDrop);
    return () => {
      node.removeEventListener('dragover', onDragOver);
      node.removeEventListener('dragleave', onDragLeave);
      node.removeEventListener('drop', onDrop);
    };
  }, [onDropFile]);

  return (
    <DropZoneFrame ref={ref} highlighted={over}>
      {children}
    </DropZoneFrame>
  );
}
