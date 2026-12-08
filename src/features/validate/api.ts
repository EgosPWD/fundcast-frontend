import { apiRequest } from '@/api/client';
import type { PredictionItem } from '@/api/types';

/** Stores the real amount of a prediction; from then on the API trains with it. */
export function saveActualAmount(
  token: string | null,
  predictionId: number,
  actualAmountUsd: number,
): Promise<PredictionItem> {
  return apiRequest<PredictionItem>(`/predictions/${predictionId}/actual`, {
    method: 'PATCH',
    token,
    json: { actual_amount_usd: actualAmountUsd },
  });
}

/** Parses the typed amount; null when it is not a positive, finite number. */
export function parseActualAmount(raw: string): number | null {
  const text = raw.trim();
  if (!text) return null;
  const value = Number(text);
  return Number.isFinite(value) && value > 0 ? value : null;
}
