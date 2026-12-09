import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { PredictionItem, PredictionPage } from '@/api/types';
import HistoryScreen from '@/app/(app)/history';
import type { Session } from '@/auth/session';
import { formatDate, formatDateTime } from '@/features/history/format-date';

const mockSession: { current: Partial<Session> } = { current: {} };

jest.mock('@/auth/session', () => ({
  useSession: () => mockSession.current,
}));

const mockPush = jest.fn();
const mockLayout = { table: false, sideDetail: false };

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('@/features/history/use-layout-mode', () => ({
  useLayoutMode: () => mockLayout,
}));

const fetchMock = jest.fn();

function item(overrides: Partial<PredictionItem> = {}): PredictionItem {
  return {
    id: 104,
    user_id: 7,
    model_version_id: 5,
    input: {
      year: 2026,
      announced_date: '2026-02-10',
      founded_year: 2018,
      stage: 'Series B',
      sector: 'Life Sciences',
      country: 'India',
      city: 'Bengaluru',
      investor_count: 5,
      lead_investor: 'Growx Ventures',
      news_mentions: 1,
      news_source: null,
      company_domain: '4basecare.com',
      prev_rounds: null,
      prev_amount_usd: null,
    },
    estimated_amount_usd: 19814810.89,
    estimated_log10: 7.297,
    actual_amount_usd: null,
    validated_at: null,
    created_at: '2026-11-22T19:10:00Z',
    ...overrides,
  };
}

function page(items: PredictionItem[], total: number, pageNumber = 1): PredictionPage {
  return { items, total, page: pageNumber, size: 20 };
}

function respond(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function requestedUrl(call: number): URL {
  return new URL(fetchMock.mock.calls[call][0] as string);
}

beforeEach(() => {
  fetchMock.mockReset();
  mockPush.mockReset();
  mockLayout.table = false;
  mockLayout.sideDetail = false;
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  mockSession.current = { token: 'tok-123', isAdmin: false };
});

it('requests page 1 with size 20 and the Bearer token', async () => {
  fetchMock.mockResolvedValue(respond(page([item()], 1)));
  await render(<HistoryScreen />);

  await screen.findByText('Detalle de predicción');
  const url = requestedUrl(0);
  expect(url.pathname).toBe('/predictions');
  expect(url.searchParams.get('page')).toBe('1');
  expect(url.searchParams.get('size')).toBe('20');
  expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer tok-123');
});

it('renders each stacked row with domain, stage, sector, country, date and estimate', async () => {
  fetchMock.mockResolvedValue(respond(page([item()], 1)));
  await render(<HistoryScreen />);

  // Domain: row, detail subtitle and the sent data of the selected detail.
  expect(await screen.findAllByText('4basecare.com')).toHaveLength(3);
  expect(screen.getAllByText('Series B').length).toBeGreaterThan(0);
  expect(screen.getByText('Life Sciences · India')).toBeTruthy();
  expect(screen.getByText('US$ 19.81 M')).toBeTruthy();
  expect(screen.getAllByText(formatDateTime('2026-11-22T19:10:00Z')).length).toBeGreaterThan(0);
});

it('shows the detail of the first row by default, with the honest model label and the sent inputs', async () => {
  fetchMock.mockResolvedValue(respond(page([item()], 1)));
  await render(<HistoryScreen />);

  expect(await screen.findByText('Detalle de predicción')).toBeTruthy();
  expect(screen.getByText('Modelo #5')).toBeTruthy();
  expect(screen.getByText('US$ 19,814,811')).toBeTruthy();
  expect(screen.getByText('Datos enviados')).toBeTruthy();
  expect(screen.getByText('Bengaluru')).toBeTruthy();
  expect(screen.getByText('Growx Ventures')).toBeTruthy();
  expect(screen.getByText('2018')).toBeTruthy();
  // Fecha de la ronda: once in the summary and once in the sent data.
  expect(screen.getAllByText(formatDate('2026-02-10'))).toHaveLength(2);
  // Null inputs (news_source, prev_rounds, prev_amount_usd) are not listed.
  expect(screen.queryByText('Fuente de prensa')).toBeNull();
  expect(screen.queryByText('Rondas anteriores')).toBeNull();
  expect(screen.queryByText('Monto anterior (USD)')).toBeNull();
  expect(screen.getByText('Sin validar')).toBeTruthy();
});

it('selecting another row updates the detail', async () => {
  fetchMock.mockResolvedValue(
    respond(
      page(
        [
          item({ id: 1 }),
          item({
            id: 2,
            model_version_id: 9,
            estimated_amount_usd: 3000000,
            input: { ...item().input, company_domain: 'other.io', city: 'Pune' },
          }),
        ],
        2,
      ),
    ),
  );
  await render(<HistoryScreen />);

  await screen.findByText('Bengaluru');
  expect(screen.getByText('Modelo #5')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: /Ver detalle de la predicción 2/ }));

  expect(screen.getByText('Modelo #9')).toBeTruthy();
  expect(screen.getByText('Pune')).toBeTruthy();
  expect(screen.queryByText('Bengaluru')).toBeNull();
  expect(screen.getByText('US$ 3,000,000')).toBeTruthy();
});

it('shows a table with the seven columns and the detail on wide screens', async () => {
  mockLayout.table = true;
  mockLayout.sideDetail = true;
  fetchMock.mockResolvedValue(respond(page([item(), item({ id: 2, actual_amount_usd: 21000000 })], 2)));
  await render(<HistoryScreen />);

  await screen.findByText('Detalle de predicción');
  for (const title of [
    'Fecha de predicción',
    'Empresa / dominio',
    'Etapa',
    'Sector',
    'País',
    'Monto estimado',
    'Resultado real',
  ]) {
    expect(screen.getAllByText(title).length).toBeGreaterThan(0);
  }
  expect(screen.getByText('2 resultados')).toBeTruthy();
  expect(screen.getAllByText('Sin validar').length).toBeGreaterThan(0);
  expect(screen.getAllByText('US$ 21,000,000').length).toBeGreaterThan(0);
  expect(screen.getAllByText('US$ 19,814,811').length).toBeGreaterThan(0);
});

it('shows "Sin validar" for a pending prediction and no placeholder labels', async () => {
  fetchMock.mockResolvedValue(respond(page([item()], 1)));
  await render(<HistoryScreen />);

  await screen.findByText('Sin validar');
  expect(screen.queryByText('Datos de ejemplo')).toBeNull();
});

it('shows the real amount once someone validated the prediction', async () => {
  fetchMock.mockResolvedValue(respond(page([item({ actual_amount_usd: 21000000 })], 1)));
  await render(<HistoryScreen />);

  expect(await screen.findByText('Resultado real')).toBeTruthy();
  expect(screen.getByText('US$ 21,000,000')).toBeTruthy();
  expect(screen.queryByText('Sin validar')).toBeNull();
});

it('moves to page 2 with "Siguiente" and disables it on the last page', async () => {
  fetchMock
    .mockResolvedValueOnce(respond(page([item({ id: 1 })], 25, 1)))
    .mockResolvedValueOnce(respond(page([item({ id: 2 })], 25, 2)));
  await render(<HistoryScreen />);

  expect(await screen.findByText('Página 1 de 2')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Siguiente' }));

  expect(await screen.findByText('Página 2 de 2')).toBeTruthy();
  expect(requestedUrl(1).searchParams.get('page')).toBe('2');
  expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled();
});

it('disables "Anterior" on page 1', async () => {
  fetchMock.mockResolvedValue(respond(page([item()], 25)));
  await render(<HistoryScreen />);

  await screen.findByText('Página 1 de 2');
  expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled();
});

it('reloads page 1 with "Actualizar"', async () => {
  fetchMock.mockResolvedValue(respond(page([item()], 1)));
  await render(<HistoryScreen />);

  await screen.findByText('Detalle de predicción');
  await fireEvent.press(screen.getByRole('button', { name: 'Actualizar' }));

  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(requestedUrl(1).searchParams.get('page')).toBe('1');
});

it('shows the empty state when there are no predictions', async () => {
  fetchMock.mockResolvedValue(respond(page([], 0)));
  await render(<HistoryScreen />);

  expect(await screen.findByText('Todavía no hay predicciones.')).toBeTruthy();
});

it('shows the API detail when the request fails', async () => {
  fetchMock.mockResolvedValue(respond({ detail: 'Not authenticated' }, 403));
  await render(<HistoryScreen />);

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('Not authenticated');
});

it('shows the user_id of each prediction to an admin', async () => {
  mockSession.current = { token: 'tok-123', isAdmin: true };
  fetchMock.mockResolvedValue(respond(page([item({ user_id: 42 })], 1)));
  await render(<HistoryScreen />);

  expect(await screen.findByText('Usuario 42')).toBeTruthy();
});

it('does not show the user_id to a plain user', async () => {
  fetchMock.mockResolvedValue(respond(page([item({ user_id: 42 })], 1)));
  await render(<HistoryScreen />);

  await screen.findByText('Detalle de predicción');
  expect(screen.queryByText('Usuario 42')).toBeNull();
});

it('keeps the page label consistent with the rows when a page change fails', async () => {
  fetchMock
    .mockResolvedValueOnce(respond(page([item({ id: 1 })], 25, 1)))
    .mockResolvedValueOnce(respond({ detail: 'Error del servidor' }, 500))
    .mockResolvedValueOnce(respond(page([item({ id: 2 })], 25, 2)));
  await render(<HistoryScreen />);
  expect(await screen.findByText('Página 1 de 2')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Siguiente' }));

  expect(await screen.findByText('Error del servidor')).toBeTruthy();
  expect(screen.getByText('Página 1 de 2')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Siguiente' }));
  expect(await screen.findByText('Página 2 de 2')).toBeTruthy();
  expect(requestedUrl(2).searchParams.get('page')).toBe('2');
});

it('"Nueva estimación" goes to /predict', async () => {
  fetchMock.mockResolvedValue(respond(page([item()], 1)));
  await render(<HistoryScreen />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Nueva estimación' }));

  expect(mockPush).toHaveBeenCalledWith('/predict');
});

it('"Validar monto real" goes to /validate', async () => {
  fetchMock.mockResolvedValue(respond(page([item()], 1)));
  await render(<HistoryScreen />);

  await fireEvent.press(await screen.findByRole('link', { name: /Validar monto real/ }));

  expect(mockPush).toHaveBeenCalledWith('/validate');
});
