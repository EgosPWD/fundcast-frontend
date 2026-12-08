/** Display helpers for the model metrics screen. */
import type { MetricsSchema } from '@/api/types';

/** Acceptance criteria of the course project (stored by the backend as `criterios`). */
export const ACCEPTANCE = { minR2: 0.55, maxMaeLog: 0.4 } as const;

export interface CriteriaResult {
  r2: boolean;
  maeLog: boolean;
}

export function checkCriteria(metrics: MetricsSchema): CriteriaResult {
  return { r2: metrics.r2 >= ACCEPTANCE.minR2, maeLog: metrics.mae_log <= ACCEPTANCE.maxMaeLog };
}

/** Spanish decimal comma: 0.615 -> "0,615". */
function comma(text: string): string {
  return text.replace('.', ',');
}

/** Log-scale metrics and R² with three decimals and decimal comma: 0.61532 -> "0,615". */
export function formatMetric(value: number): string {
  return comma(value.toFixed(3));
}

/** Exact value shown in the criteria table: 0.61872 -> "0,6187". */
export function formatCriterion(value: number): string {
  return comma(value.toFixed(4));
}

/** A fixed threshold or axis label with two decimals: 0.55 -> "0,55". */
export function formatThreshold(value: number): string {
  return comma(value.toFixed(2));
}

/** The API sends mdape and coverage as fractions: 0.531 -> "53,1 %". */
export function formatPercentEs(fraction: number): string {
  return `${comma((fraction * 100).toFixed(1))} %`;
}

/** Row counts with thousands dots: 12758 -> "12.758". */
export function formatCount(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** How many times the estimate deviates on average: MAE_log 0.350 -> "2,2". */
export function maeFactor(maeLog: number): string {
  return comma((10 ** maeLog).toFixed(1));
}

/** Position of a value on a bar from 0 to `max`, clamped to 0..1. */
export function barFraction(value: number, max: number): number {
  return Math.min(1, Math.max(0, value / max));
}

/** Banner text computed from the real criteria; never assumes they pass. */
export function criteriaMessage(criteria: CriteriaResult): string {
  const r2 = `R² (mínimo ${formatThreshold(ACCEPTANCE.minR2)})`;
  const mae = `MAE_log (máximo ${formatThreshold(ACCEPTANCE.maxMaeLog)})`;
  if (criteria.r2 && criteria.maeLog) {
    return 'Cumple los criterios de aceptación. Esto no garantiza precisión en cada estimación.';
  }
  if (!criteria.r2 && !criteria.maeLog) return `No cumple los criterios de ${r2} y ${mae}.`;
  return `No cumple el criterio de ${criteria.r2 ? mae : r2}.`;
}

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}

/** ISO timestamp shown in UTC so every viewer reads the same value: "22/11/2026 19:03 UTC". */
export function formatDateUtc(iso: string | null | undefined): string {
  if (!iso) return 'Sin fecha';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;
  return `${day} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
}

/** Which upload the version was trained with; "—" when the API reports none. */
export function trainingSource(trainingFileId: number | null | undefined): string {
  return trainingFileId == null ? '—' : `Archivo #${trainingFileId}`;
}

export function formatParam(value: unknown): string {
  return typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value);
}
