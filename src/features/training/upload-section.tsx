import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ApiError } from '@/api/client';
import type { TrainingFileResponse } from '@/api/types';
import { Badge } from '@/components/badge';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { uploadTrainingFile, validateCsvAsset } from './api';
import { DropZone } from './drop-zone';
import { ErrorText, StatRow } from './stat-row';
import { uploadSummary } from './upload-summary';

const CSV_TYPES = ['text/csv', 'text/comma-separated-values', 'application/csv'];

function StatBox({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.statBox, { borderColor: theme.border, backgroundColor: theme.background }]}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="mono" style={styles.statValue}>
        {value}
      </ThemedText>
    </View>
  );
}

interface UploadSectionProps {
  token: string | null;
  /** Called once a file was stored, so the screen can move the stepper to "Reentrenar". */
  onUploaded?: () => void;
}

export function UploadSection({ token, onUploaded }: UploadSectionProps) {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrainingFileResponse | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  async function pickAndUpload() {
    let picked: DocumentPicker.DocumentPickerResult;
    try {
      picked = await DocumentPicker.getDocumentAsync({ type: CSV_TYPES, base64: false });
    } catch {
      // No document provider, another picker already open, unreadable asset...
      setResult(null);
      setError('No se pudo abrir el selector de archivos. Inténtalo de nuevo.');
      return;
    }
    if (picked.canceled) return;
    await upload(picked.assets[0]);
  }

  async function upload(asset: DocumentPicker.DocumentPickerAsset) {
    if (busy) return;
    const invalid = validateCsvAsset(asset);
    if (invalid) {
      setError(invalid);
      setResult(null);
      return;
    }
    setError(null);
    // The previous summary belongs to the previous file: hide it while this one uploads.
    setResult(null);
    setFileName(asset.name);
    setBusy(true);
    try {
      setResult(await uploadTrainingFile(asset, token));
      onUploaded?.();
    } catch (e) {
      setResult(null);
      setError(e instanceof ApiError ? e.detail : 'No se pudo subir el archivo. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      title="1. Cargar datos"
      right={<Badge label={fileName ?? 'Ningún archivo seleccionado'} />}>
      <DropZone onDropFile={(asset) => void upload(asset)}>
        <View style={[styles.iconBox, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
          <Icon name="upload" size={22} color="accent" />
        </View>
        <ThemedText>Arrastra tu archivo CSV aquí</ThemedText>
        <Button
          label="Seleccionar CSV"
          variant="secondary"
          busy={busy}
          onPress={() => void pickAndUpload()}
        />
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
          CSV · Máximo 20 MB · Usa las columnas del dataset
        </ThemedText>
      </DropZone>
      <ThemedText type="small" themeColor="textSecondary">
        Las filas nuevas válidas se guardan. Las duplicadas o inválidas se descartan.
      </ThemedText>
      {error ? <ErrorText message={error} /> : null}
      <View style={[styles.divider, { backgroundColor: theme.border }]} />
      <ThemedText type="small" themeColor="textSecondary">
        {result ? `Resultado de la carga de ${result.filename}` : 'Aquí verás el resultado de la carga'}
      </ThemedText>
      <View style={styles.stats}>
        <StatBox label="Nuevas" value={result ? String(result.rows_inserted) : '—'} />
        <StatBox label="Duplicadas" value={result ? String(result.rows_duplicated ?? 0) : '—'} />
        <StatBox label="Inválidas" value={result ? String(result.rows_rejected) : '—'} />
      </View>
      {result ? (
        <View style={styles.summary}>
          <ThemedText>{uploadSummary(result)}</ThemedText>
          <StatRow label="Filas enviadas" value={String(result.rows)} />
          <ThemedText type="small" themeColor="textSecondary">
            Una fila es duplicada si su round_id o su contenido ya está en la base o se repite en el
            archivo. Es inválida si le falta un dato obligatorio o tiene un valor que no se puede leer
            (fecha, número, año de fundación posterior al año de la ronda).
          </ThemedText>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: { textAlign: 'center' },
  divider: { height: 1 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  statBox: {
    flexGrow: 1,
    flexBasis: 120,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  statValue: { fontSize: 22, lineHeight: 30, fontWeight: 700 },
  summary: { gap: Spacing.two },
});
