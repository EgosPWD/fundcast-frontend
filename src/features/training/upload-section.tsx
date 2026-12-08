import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { ApiError } from '@/api/client';
import type { TrainingFileResponse } from '@/api/types';
import { Section } from '@/components/section';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';

import { ActionButton } from './action-button';
import { uploadTrainingFile, validateCsvAsset } from './api';
import { ErrorText, StatRow } from './stat-row';
import { uploadSummary } from './upload-summary';

const CSV_TYPES = ['text/csv', 'text/comma-separated-values', 'application/csv'];

export function UploadSection({ token }: { token: string | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrainingFileResponse | null>(null);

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
    const asset = picked.assets[0];
    const invalid = validateCsvAsset(asset);
    if (invalid) {
      setError(invalid);
      setResult(null);
      return;
    }
    setError(null);
    // The previous summary belongs to the previous file: hide it while this one uploads.
    setResult(null);
    setBusy(true);
    try {
      setResult(await uploadTrainingFile(asset, token));
    } catch (e) {
      setResult(null);
      setError(e instanceof ApiError ? e.detail : 'No se pudo subir el archivo. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section
      index="1"
      title="Subir CSV"
      description="Sube un CSV (máximo 20 MB) con las columnas del dataset. Cada fila se revisa: las nuevas se guardan en la base de datos, las duplicadas y las inválidas no. Reentrena el modelo para usar las nuevas.">
      <ActionButton
        label="Seleccionar y subir CSV"
        busy={busy}
        onPress={() => void pickAndUpload()}
      />
      {error ? <ErrorText message={error} /> : null}
      {result ? (
        <ThemedView type="backgroundElement" style={styles.result}>
          <ThemedText type="smallBold">{result.filename}</ThemedText>
          <ThemedText>{uploadSummary(result)}</ThemedText>
          <StatRow label="Filas enviadas" value={String(result.rows)} />
          <StatRow label="Filas cargadas" value={String(result.rows_inserted)} />
          <StatRow label="Filas duplicadas" value={String(result.rows_duplicated ?? 0)} />
          <StatRow label="Filas inválidas" value={String(result.rows_rejected)} />
          <ThemedText type="small" themeColor="textSecondary">
            Una fila es duplicada si su round_id o su contenido ya está en la base o se repite en el
            archivo. Es inválida si le falta un dato obligatorio o tiene un valor que no se puede leer
            (fecha, número, año de fundación posterior al año de la ronda).
          </ThemedText>
        </ThemedView>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  result: { borderRadius: Radius.md, padding: Spacing.three, gap: Spacing.two },
});
