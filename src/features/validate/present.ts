import type { PredictionItem } from '@/api/types';
import { formatUsd } from '@/lib/format';

/** "2019-06-18" -> "18/06/2019" (string split: no timezone shifts). Unknown shapes pass through. */
export function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : iso;
}

/** "stage · sector · country · ronda dd/mm/yyyy" */
export function roundMeta(item: PredictionItem): string {
  const { stage, sector, country, announced_date } = item.input;
  return `${stage} · ${sector} · ${country} · ronda ${formatDate(announced_date)}`;
}

/** "domain · stage · dd/mm/yyyy" (editor subtitle) */
export function editorSubtitle(item: PredictionItem): string {
  const { company_domain, stage, announced_date } = item.input;
  return `${company_domain} · ${stage} · ${formatDate(announced_date)}`;
}

export function realText(item: PredictionItem): string {
  return item.actual_amount_usd == null ? 'Sin validar' : formatUsd(item.actual_amount_usd);
}

/** |real - AI|, or an em dash while there is no real amount. */
export function differenceText(item: PredictionItem): string {
  if (item.actual_amount_usd == null) return '—';
  return formatUsd(Math.abs(item.actual_amount_usd - item.estimated_amount_usd));
}

export function actionLabels(item: PredictionItem) {
  return item.actual_amount_usd == null
    ? { label: 'Validar', accessibilityLabel: `Validar valor real de la predicción ${item.id}` }
    : { label: 'Editar', accessibilityLabel: `Editar valor real de la predicción ${item.id}` };
}
