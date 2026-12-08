import { uploadSummary } from '@/features/training/upload-summary';

describe('uploadSummary', () => {
  it('builds the message the teacher asked for from the API counters', () => {
    expect(
      uploadSummary({ rows: 200, rows_inserted: 120, rows_duplicated: 30, rows_rejected: 50 }),
    ).toBe(
      'Se enviaron 200 filas. Se cargaron exitosamente 120 filas. 30 filas no fueron cargadas por duplicidad. 50 filas eran inválidas.',
    );
  });

  it('keeps the same sentences when a counter is zero', () => {
    expect(
      uploadSummary({ rows: 12136, rows_inserted: 12136, rows_duplicated: 0, rows_rejected: 0 }),
    ).toBe(
      'Se enviaron 12136 filas. Se cargaron exitosamente 12136 filas. 0 filas no fueron cargadas por duplicidad. 0 filas eran inválidas.',
    );
  });
});

it('counts a missing duplicated counter as 0 (backend without rows_duplicated)', () => {
  const older = { rows: 10, rows_inserted: 8, rows_rejected: 2 } as Parameters<typeof uploadSummary>[0];

  expect(uploadSummary(older)).toBe(
    'Se enviaron 10 filas. Se cargaron exitosamente 8 filas. 0 filas no fueron cargadas por duplicidad. 2 filas eran inválidas.',
  );
});
