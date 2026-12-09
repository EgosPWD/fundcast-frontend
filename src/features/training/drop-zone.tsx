import { DropZoneFrame, type DropZoneProps } from './drop-zone-frame';

export type { DropZoneProps } from './drop-zone-frame';

/** Native: no drag and drop, the "Seleccionar CSV" button inside is the only way in. */
export function DropZone({ children }: DropZoneProps) {
  return <DropZoneFrame>{children}</DropZoneFrame>;
}
