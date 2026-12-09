import { fireEvent, render, screen, within } from '@testing-library/react-native';

import type { MetricsResponse, ModelVersionResponse } from '@/api/types';
import type { Session } from '@/auth/session';
import { MetricsScreen } from '@/features/metrics/metrics-screen';

const mockSession = { token: 'test-token' };

jest.mock('@/auth/session', () => ({
  useSession: () => mockSession as unknown as Session,
}));

const PARAMS = {
  model__max_iter: 400,
  model__learning_rate: 0.03,
  model__max_leaf_nodes: 31,
  model__min_samples_leaf: 40,
};

function version(overrides: Partial<ModelVersionResponse> = {}): ModelVersionResponse {
  return {
    version: 5,
    is_active: true,
    metrics: {
      mae_log: 0.3504000849081716,
      r2: 0.6153281477285513,
      rmse_log: 0.4947583569525877,
      mdape: 0.529405315722175,
      coverage: 0.4727272727272727,
    },
    n_train: 12758,
    n_test: 3190,
    params: PARAMS,
    training_file_id: 4,
    created_at: '2026-11-22T19:03:15.398299Z',
    ...overrides,
  };
}

const ACTIVE = version();
const OLDER = version({
  version: 4,
  is_active: false,
  metrics: { mae_log: 0.41, r2: 0.58, rmse_log: 0.52, mdape: 0.6, coverage: 0.4 },
  n_train: 12000,
  training_file_id: null,
  created_at: '2026-11-20T08:00:00Z',
});

type FetchArgs = [string, RequestInit];

function mockFetch(responses: { status: number; body: unknown }[]) {
  const fetchMock = jest.fn(async (..._args: FetchArgs) => {
    const next = responses.length > 1 ? responses.shift()! : responses[0];
    return {
      ok: next.status >= 200 && next.status < 300,
      status: next.status,
      json: async () => next.body,
    };
  });
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

function ok(body: MetricsResponse) {
  return { status: 200, body };
}

beforeEach(() => jest.clearAllMocks());

it('requests GET /metrics with the Bearer token', async () => {
  const fetchMock = mockFetch([ok({ active: ACTIVE, versions: [ACTIVE] })]);
  await render(<MetricsScreen />);

  await screen.findByText('Modelo v5');
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toMatch(/\/metrics$/);
  expect(init.method).toBe('GET');
  expect((init.headers as Record<string, string>).Authorization).toBe('Bearer test-token');
});

it('shows the model badge, the title and no placeholder label', async () => {
  mockFetch([ok({ active: ACTIVE, versions: [ACTIVE] })]);
  await render(<MetricsScreen />);

  expect(await screen.findByText('Modelo v5')).toBeTruthy();
  expect(screen.getByText('Métricas del modelo')).toBeTruthy();
  expect(screen.getByText('Evalúa el desempeño y consulta las versiones del modelo.')).toBeTruthy();
  expect(screen.queryByText('Datos de ejemplo')).toBeNull();
});

it('shows the active version with formatted metrics, sizes, source and params', async () => {
  mockFetch([ok({ active: ACTIVE, versions: [ACTIVE, OLDER] })]);
  await render(<MetricsScreen />);

  const card = within(await screen.findByLabelText('Modelo activo'));
  expect(card.getByText('0,615')).toBeTruthy();
  expect(card.getByText('0,350')).toBeTruthy();
  expect(card.getByText('0,495')).toBeTruthy();
  expect(card.getByText('52,9 %')).toBeTruthy();
  expect(card.getByText('47,3 %')).toBeTruthy();
  expect(card.getByText('12.758 filas')).toBeTruthy();
  expect(card.getByText('3.190 filas')).toBeTruthy();
  expect(card.getByText('Archivo #4')).toBeTruthy();
  expect(card.getByText('22/11/2026 19:03 UTC')).toBeTruthy();
});

it('computes the MAE_log factor from the metric', async () => {
  const other = version({ metrics: { ...ACTIVE.metrics, mae_log: 0.3 } });
  mockFetch([ok({ active: other, versions: [other] })]);
  await render(<MetricsScreen />);

  // 10^0.3 = 1.995 -> "2,0"
  expect(
    await screen.findByText('Error absoluto medio en escala log10; equivale aproximadamente a un factor de 2,0.'),
  ).toBeTruthy();
});

it('shows the pass banner, the thresholds and the pass badges for the real numbers', async () => {
  mockFetch([ok({ active: ACTIVE, versions: [ACTIVE] })]);
  await render(<MetricsScreen />);

  expect(
    await screen.findByText('Cumple los criterios de aceptación. Esto no garantiza precisión en cada estimación.'),
  ).toBeTruthy();
  const card = within(screen.getByLabelText('Modelo activo'));
  expect(card.getAllByText('Cumple el umbral')).toHaveLength(2);
  expect(card.getByText('Mínimo ≥ 0,55')).toBeTruthy();
  expect(card.getByText('Máximo ≤ 0,40')).toBeTruthy();
  expect(card.getByText('R² ≥ 0,55')).toBeTruthy();
  expect(card.getByText('0,6153')).toBeTruthy();
  expect(card.getByText('MAE_log ≤ 0,40')).toBeTruthy();
  expect(card.getByText('0,3504')).toBeTruthy();
  expect(card.getAllByText('Cumple')).toHaveLength(2);
  expect(card.queryByText('No cumple')).toBeNull();
});

it('names the failing criterion and shows fail badges when the metrics fall short', async () => {
  const weak = version({ metrics: { ...ACTIVE.metrics, r2: 0.5, mae_log: 0.3 } });
  mockFetch([ok({ active: weak, versions: [weak] })]);
  await render(<MetricsScreen />);

  expect(await screen.findByText('No cumple el criterio de R² (mínimo 0,55).')).toBeTruthy();
  expect(screen.queryByText(/^Cumple los criterios/)).toBeNull();
  const card = within(screen.getByLabelText('Modelo activo'));
  expect(card.getByText('0,5000')).toBeTruthy();
  // one failing criterion: one "No cumple" card badge and one table badge; the other one passes
  expect(card.getAllByText('No cumple')).toHaveLength(2);
  expect(card.getAllByText('Cumple el umbral')).toHaveLength(1);
  expect(card.getAllByText('Cumple')).toHaveLength(1);
});

it('names both criteria in the banner when both fail', async () => {
  const weak = version({ metrics: { ...ACTIVE.metrics, r2: 0.5, mae_log: 0.45 } });
  mockFetch([ok({ active: weak, versions: [weak] })]);
  await render(<MetricsScreen />);

  expect(
    await screen.findByText('No cumple los criterios de R² (mínimo 0,55) y MAE_log (máximo 0,40).'),
  ).toBeTruthy();
});

it('names the MAE_log criterion in the banner when only it fails', async () => {
  const weak = version({ metrics: { ...ACTIVE.metrics, mae_log: 0.45 } });
  mockFetch([ok({ active: weak, versions: [weak] })]);
  await render(<MetricsScreen />);

  expect(await screen.findByText('No cumple el criterio de MAE_log (máximo 0,40).')).toBeTruthy();
});

it('renders the threshold comparison bars with their labels', async () => {
  mockFetch([ok({ active: ACTIVE, versions: [ACTIVE] })]);
  await render(<MetricsScreen />);

  const card = within(await screen.findByLabelText('Comparación frente a umbrales'));
  expect(card.getByText('Umbral mínimo: ≥ 0,55')).toBeTruthy();
  expect(card.getByText('Observado: 0,615')).toBeTruthy();
  expect(card.getByText('Umbral máximo: ≤ 0,40')).toBeTruthy();
  expect(card.getByText('Observado: 0,350')).toBeTruthy();
  expect(card.getByText('1,00')).toBeTruthy();
  expect(card.getByText('0,80')).toBeTruthy();
});

it('renders every version in the history with its state', async () => {
  mockFetch([ok({ active: ACTIVE, versions: [ACTIVE, OLDER] })]);
  await render(<MetricsScreen />);

  const newest = within(await screen.findByLabelText('Versión 5 del historial'));
  expect(newest.getByText('Activa')).toBeTruthy();
  expect(newest.getByText('0,615')).toBeTruthy();
  expect(newest.getByText('0,350')).toBeTruthy();
  expect(newest.getByText('12.758 filas')).toBeTruthy();

  const older = within(screen.getByLabelText('Versión 4 del historial'));
  expect(older.queryByText('Activa')).toBeNull();
  expect(older.getByText('Inactiva')).toBeTruthy();
  expect(older.getByText('0,580')).toBeTruthy();
  expect(older.getByText('0,410')).toBeTruthy();
  expect(older.getByText('12.000 filas')).toBeTruthy();
  expect(older.getByText('20/11/2026 08:00 UTC')).toBeTruthy();
  expect(screen.getByText('Mayor R² es mejor · Menor MAE es mejor')).toBeTruthy();
});

it('shows a dash as the data source when training_file_id is null', async () => {
  mockFetch([ok({ active: OLDER, versions: [OLDER] })]);
  await render(<MetricsScreen />);

  const card = within(await screen.findByLabelText('Modelo activo'));
  expect(card.getByText('—')).toBeTruthy();
  expect(card.queryByText(/^Archivo #/)).toBeNull();
});

it('shows one tile per hyperparameter, open by default, and collapses them on press', async () => {
  mockFetch([ok({ active: ACTIVE, versions: [ACTIVE] })]);
  await render(<MetricsScreen />);

  const card = within(await screen.findByLabelText('Detalle de hiperparámetros'));
  expect(card.getByText('model__max_iter')).toBeTruthy();
  expect(card.getByText('400')).toBeTruthy();
  expect(card.getByText('model__learning_rate')).toBeTruthy();
  expect(card.getByText('0.03')).toBeTruthy();
  expect(card.getByText('model__max_leaf_nodes')).toBeTruthy();
  expect(card.getByText('31')).toBeTruthy();
  expect(card.getByText('model__min_samples_leaf')).toBeTruthy();
  expect(card.getByText('40')).toBeTruthy();

  await fireEvent.press(card.getByRole('button', { name: 'Hiperparámetros' }));
  expect(screen.queryByText('model__max_iter')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Hiperparámetros' }));
  expect(screen.getByText('model__max_iter')).toBeTruthy();
});

it('shows a message when there is no active model and still renders the history', async () => {
  mockFetch([ok({ active: null, versions: [OLDER] })]);
  await render(<MetricsScreen />);

  expect(await screen.findByText('Todavía no hay un modelo activo.')).toBeTruthy();
  expect(screen.queryByLabelText('Modelo activo')).toBeNull();
  expect(screen.getByLabelText('Versión 4 del historial')).toBeTruthy();
  expect(screen.queryByText(/^Modelo v/)).toBeNull();
});

it('shows the API detail when the request fails', async () => {
  mockFetch([{ status: 403, body: { detail: 'Not enough permissions' } }]);
  await render(<MetricsScreen />);

  expect(await screen.findByText('Not enough permissions')).toBeTruthy();
});

it('reloads the metrics when "Actualizar" is pressed', async () => {
  const fetchMock = mockFetch([
    ok({ active: OLDER, versions: [OLDER] }),
    ok({ active: ACTIVE, versions: [ACTIVE, OLDER] }),
  ]);
  await render(<MetricsScreen />);

  await screen.findByText('Modelo v4');
  await fireEvent.press(screen.getByRole('button', { name: 'Actualizar' }));

  expect(await screen.findByText('Modelo v5')).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('shows four decimals next to each criterion, so a borderline miss is not confusing', async () => {
  const borderline = version({ metrics: { ...ACTIVE.metrics, r2: 0.5497, mae_log: 0.4004 } });
  mockFetch([ok({ active: borderline, versions: [borderline] })]);
  await render(<MetricsScreen />);

  const card = within(await screen.findByLabelText('Modelo activo'));
  expect(card.getByText('0,5497')).toBeTruthy();
  expect(card.getByText('0,4004')).toBeTruthy();
  expect(card.getAllByText('No cumple')).toHaveLength(4);
});

it('clears the previous error while retrying with "Actualizar"', async () => {
  let release!: (value: unknown) => void;
  const fetchMock = jest
    .fn()
    .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({ detail: 'Servicio no disponible' }) })
    .mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  await render(<MetricsScreen />);
  expect(await screen.findByText('Servicio no disponible')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Actualizar' }));

  expect(screen.queryByText('Servicio no disponible')).toBeNull();
  release({ ok: true, status: 200, json: async () => ({ active: ACTIVE, versions: [ACTIVE] }) });
  expect(await screen.findByText('Modelo v5')).toBeTruthy();
});

it('describes MdAPE as a percentage error', async () => {
  mockFetch([ok({ active: ACTIVE, versions: [ACTIVE] })]);
  await render(<MetricsScreen />);

  expect(await screen.findByText('Error porcentual absoluto mediano sobre el monto en USD.')).toBeTruthy();
});
