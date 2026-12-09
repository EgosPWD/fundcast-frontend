import { barFraction, checkCriteria, criteriaMessage, formatCount, formatDateUtc, formatMetric, formatPercentEs, maeFactor, trainingSource } from '@/features/metrics/format';

const OK = { mae_log: 0.35, r2: 0.62, rmse_log: 0.5, mdape: 0.5, coverage: 0.5 };

describe('metrics format helpers', () => {
  it('uses comma decimals and dot thousands', () => {
    expect(formatMetric(0.61532)).toBe('0,615');
    expect(formatPercentEs(0.5314)).toBe('53,1 %');
    expect(formatCount(12759)).toBe('12.759');
    expect(maeFactor(0.349)).toBe('2,2');
  });

  it('describes the data source', () => {
    expect(trainingSource(2)).toBe('Archivo #2');
    expect(trainingSource(null)).toBe('—');
    expect(formatDateUtc('2026-12-08T21:54:00Z')).toBe('08/12/2026 21:54 UTC');
  });

  it('builds the acceptance message from the real criteria', () => {
    expect(criteriaMessage(checkCriteria(OK))).toMatch(/^Cumple los criterios/);
    expect(criteriaMessage(checkCriteria({ ...OK, r2: 0.5 }))).toBe('No cumple el criterio de R² (mínimo 0,55).');
    expect(criteriaMessage(checkCriteria({ ...OK, mae_log: 0.5 }))).toBe('No cumple el criterio de MAE_log (máximo 0,40).');
  });

  it('clamps the bar fraction to 0..1', () => {
    expect(barFraction(0.4, 0.8)).toBe(0.5);
    expect(barFraction(2, 1)).toBe(1);
    expect(barFraction(-1, 1)).toBe(0);
  });
});
