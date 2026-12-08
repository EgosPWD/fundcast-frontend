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

// Plain digits or comma-grouped thousands (as the app shows amounts: 1,250,000), with an
// optional decimal point. Rejects what Number() would silently reinterpret (0x10, 1e6).
const AMOUNT = /^(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/;

/** Parses the typed amount; null when it is not a positive number in that format. */
export function parseActualAmount(raw: string): number | null {
  const text = raw.trim();
  if (!AMOUNT.test(text)) return null;
  const value = Number(text.replaceAll(',', ''));
  return value > 0 ? value : null;
}
