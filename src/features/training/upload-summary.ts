import type { TrainingFileResponse } from '@/api/types';

type UploadCounts = Pick<
  TrainingFileResponse,
  'rows' | 'rows_inserted' | 'rows_duplicated' | 'rows_rejected'
>;

/** The load summary the course asks for, built from the POST /training-files counters. */
export function uploadSummary(counts: UploadCounts): string {
  return [
    `Se enviaron ${counts.rows} filas.`,
    `Se cargaron exitosamente ${counts.rows_inserted} filas.`,
    // A backend older than the row-by-row load does not send this counter.
    `${counts.rows_duplicated ?? 0} filas no fueron cargadas por duplicidad.`,
    `${counts.rows_rejected} filas eran inválidas.`,
  ].join(' ');
}
