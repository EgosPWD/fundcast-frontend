import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import type { PredictionItem, PredictionPage } from '@/api/types';
import ValidateScreen from '@/app/(app)/validate';
import type { Session } from '@/auth/session';

const mockSession: { current: Partial<Session> } = { current: {} };

jest.mock('@/auth/session', () => ({
  useSession: () => mockSession.current,
}));

const fetchMock = jest.fn();

function item(overrides: Partial<PredictionItem> = {}): PredictionItem {
  return {
    id: 104,
    user_id: 7,
    model_version_id: 5,
    input: {
      year: 2025,
      announced_date: '2025-03-14',
      founded_year: 2021,
      stage: 'Seed',
      sector: 'Fintech',
      country: 'Chile',
      company_domain: 'acme.io',
      city: null,
      investor_count: null,
      lead_investor: null,
      news_mentions: null,
      news_source: null,
      prev_rounds: null,
      prev_amount_usd: null,
    },
    estimated_amount_usd: 2000000,
    estimated_log10: 6.3,
    actual_amount_usd: null,
    validated_at: null,
    created_at: '2026-12-08T19:10:00Z',
    ...overrides,
  };
}

function page(items: PredictionItem[]): PredictionPage {
  return { items, total: items.length, page: 1, size: 20 };
}

function respond(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

const amountInput = () => screen.getByLabelText('Monto real (USD) de la predicción 104');
const openPending = async () =>
  fireEvent.press(await screen.findByRole('button', { name: 'Validar valor real de la predicción 104' }));
const saveButton = () => screen.getByRole('button', { name: 'Guardar valor real de la predicción 104' });

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  mockSession.current = { token: 'tok-123', isAdmin: false };
});

it('lists each prediction with the AI result and an empty real result', async () => {
  fetchMock.mockResolvedValueOnce(respond(page([item()])));
  await render(<ValidateScreen />);

  expect(await screen.findByText('acme.io')).toBeTruthy();
  expect(screen.getByText('Seed · Fintech · Chile · ronda 14/03/2025')).toBeTruthy();
  expect(screen.getByText('US$ 2,000,000')).toBeTruthy();
  expect(screen.getByText('Sin validar')).toBeTruthy();
});

it('sends the real amount with PATCH and shows it next to the AI result', async () => {
  fetchMock
    .mockResolvedValueOnce(respond(page([item()])))
    .mockResolvedValueOnce(
      respond(item({ actual_amount_usd: 1750000, validated_at: '2026-12-08T20:00:00Z' })),
    );
  await render(<ValidateScreen />);

  await openPending();
  await fireEvent.changeText(await screen.findByLabelText('Monto real (USD) de la predicción 104'), '1750000');
  await fireEvent.press(saveButton());

  expect(await screen.findByText('US$ 1,750,000')).toBeTruthy();
  const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
  expect(url).toMatch(/\/predictions\/104\/actual$/);
  expect(init.method).toBe('PATCH');
  expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok-123');
  expect(JSON.parse(init.body as string)).toEqual({ actual_amount_usd: 1750000 });
  expect(screen.getByText('US$ 2,000,000')).toBeTruthy();
});

it.each(['', 'abc', '0', '-5', '0x10', '1e6', '1.250.000', '12,50'])('rejects %p without calling the API', async (raw) => {
  fetchMock.mockResolvedValueOnce(respond(page([item()])));
  await render(<ValidateScreen />);

  await openPending();
  await fireEvent.changeText(await screen.findByLabelText('Monto real (USD) de la predicción 104'), raw);
  await fireEvent.press(saveButton());

  expect(await screen.findByText('El monto real debe ser un número mayor que 0.')).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('shows the API detail when the save fails', async () => {
  fetchMock
    .mockResolvedValueOnce(respond(page([item()])))
    .mockResolvedValueOnce(respond({ detail: 'Prediction 104 not found' }, 404));
  await render(<ValidateScreen />);

  await openPending();
  await fireEvent.changeText(await screen.findByLabelText('Monto real (USD) de la predicción 104'), '900000');
  await fireEvent.press(saveButton());

  expect(await screen.findByText('Prediction 104 not found')).toBeTruthy();
  expect(screen.getByText('Sin validar')).toBeTruthy();
});

describe('a prediction that already has its real amount', () => {
  const editButton = () => screen.getByRole('button', { name: 'Editar valor real de la predicción 104' });

  it('shows the amount read-only with a pencil button to edit it', async () => {
    fetchMock.mockResolvedValueOnce(respond(page([item({ actual_amount_usd: 3000000 })])));
    await render(<ValidateScreen />);

    expect(await screen.findByText('US$ 3,000,000')).toBeTruthy();
    expect(editButton()).toBeTruthy();
    expect(screen.getByText('Editar')).toBeTruthy();
    expect(screen.queryByLabelText('Monto real (USD) de la predicción 104')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Guardar valor real de la predicción 104' })).toBeNull();
  });

  it('becomes read-only right after it is saved', async () => {
    fetchMock
      .mockResolvedValueOnce(respond(page([item()])))
      .mockResolvedValueOnce(respond(item({ actual_amount_usd: 1750000 })));
    await render(<ValidateScreen />);

    await openPending();
  await fireEvent.changeText(await screen.findByLabelText('Monto real (USD) de la predicción 104'), '1750000');
    await fireEvent.press(saveButton());

    expect(await screen.findByRole('button', { name: 'Editar valor real de la predicción 104' })).toBeTruthy();
    expect(screen.queryByLabelText('Monto real (USD) de la predicción 104')).toBeNull();
  });

  it('edits the saved amount with the pencil and saves the new one', async () => {
    fetchMock
      .mockResolvedValueOnce(respond(page([item({ actual_amount_usd: 3000000 })])))
      .mockResolvedValueOnce(respond(item({ actual_amount_usd: 3200000 })));
    await render(<ValidateScreen />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Editar valor real de la predicción 104' }));
    expect(amountInput().props.value).toBe('3000000');
    await fireEvent.changeText(amountInput(), '3200000');
    await fireEvent.press(saveButton());

    expect(await screen.findByText('US$ 3,200,000')).toBeTruthy();
    const [, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({ actual_amount_usd: 3200000 });
    expect(editButton()).toBeTruthy();
  });

  it('cancels an edit without calling the API', async () => {
    fetchMock.mockResolvedValueOnce(respond(page([item({ actual_amount_usd: 3000000 })])));
    await render(<ValidateScreen />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Editar valor real de la predicción 104' }));
    await fireEvent.changeText(amountInput(), 'abc');
    await fireEvent.press(saveButton());
    expect(await screen.findByText('El monto real debe ser un número mayor que 0.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar edición de la predicción 104' }));

    expect(screen.getByText('US$ 3,000,000')).toBeTruthy();
    expect(screen.queryByText('El monto real debe ser un número mayor que 0.')).toBeNull();
    expect(screen.queryByLabelText('Monto real (USD) de la predicción 104')).toBeNull();
    await fireEvent.press(editButton());
    expect(amountInput().props.value).toBe('3000000');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

it('explains the empty state', async () => {
  fetchMock.mockResolvedValueOnce(respond(page([])));
  await render(<ValidateScreen />);

  expect(await screen.findByText('Todavía no hay predicciones para validar.')).toBeTruthy();
});

it.each([
  ['1,250,000', 1250000],
  ['1250000', 1250000],
  ['1250000.50', 1250000.5],
  [' 900,000 ', 900000],
])('reads %p as %p and sends it', async (raw, expected) => {
  fetchMock
    .mockResolvedValueOnce(respond(page([item()])))
    .mockResolvedValueOnce(respond(item({ actual_amount_usd: expected })));
  await render(<ValidateScreen />);

  await openPending();
  await fireEvent.changeText(await screen.findByLabelText('Monto real (USD) de la predicción 104'), raw);
  await fireEvent.press(saveButton());

  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  const [, init] = fetchMock.mock.calls[1] as [string, RequestInit];
  expect(JSON.parse(init.body as string)).toEqual({ actual_amount_usd: expected });
});

it('names each save button after its prediction', async () => {
  fetchMock.mockResolvedValueOnce(respond(page([item(), item({ id: 105 })])));
  await render(<ValidateScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Validar valor real de la predicción 104' }));

  expect(await screen.findByRole('button', { name: 'Guardar valor real de la predicción 104' })).toBeTruthy();
  expect(screen.getByText('Guardar monto')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Validar valor real de la predicción 105' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Validar valor real de la predicción 105' }));
  expect(await screen.findByRole('button', { name: 'Guardar valor real de la predicción 105' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Guardar valor real de la predicción 104' })).toBeNull();
});

it('shows the redesigned header without the mock-up label', async () => {
  fetchMock.mockResolvedValueOnce(respond(page([item()])));
  await render(<ValidateScreen />);

  expect(await screen.findByText('Validar predicciones')).toBeTruthy();
  expect(screen.getByText('Registra el monto real para comparar la estimación.')).toBeTruthy();
  expect(screen.getByText('Actualizar')).toBeTruthy();
  expect(screen.getByText('1 resultados')).toBeTruthy();
  expect(screen.getByText('Página 1 de 1')).toBeTruthy();
  expect(screen.queryByText('Datos de ejemplo')).toBeNull();
});

it('shows the absolute difference |real - AI| and a dash while pending', async () => {
  fetchMock.mockResolvedValueOnce(
    respond(page([item({ actual_amount_usd: 1500000 }), item({ id: 105 })])),
  );
  await render(<ValidateScreen />);

  expect(await screen.findByText('US$ 500,000')).toBeTruthy();
  expect(screen.getByText('—')).toBeTruthy();
  expect(screen.getByText('Sin validar')).toBeTruthy();
});

it('selecting a row opens the editor with the row subtitle and the original-estimate note', async () => {
  fetchMock.mockResolvedValueOnce(respond(page([item()])));
  await render(<ValidateScreen />);

  expect(screen.queryByText('Validar monto real')).toBeNull();
  await openPending();

  expect(await screen.findByText('Validar monto real')).toBeTruthy();
  expect(screen.getByText('acme.io · Seed · 14/03/2025')).toBeTruthy();
  expect(screen.getByText('US$')).toBeTruthy();
  expect(screen.getByText('No se modificará la estimación original')).toBeTruthy();
  expect(screen.getByText('Cancelar')).toBeTruthy();
});

describe('wide screens', () => {
  beforeEach(() => Dimensions.set({ window: { width: 1280, height: 800, scale: 1, fontScale: 1 } }));
  afterEach(async () => {
    await act(async () => Dimensions.set({ window: { width: 750, height: 1334, scale: 2, fontScale: 2 } }));
  });

  it('renders the table columns and the side panel titled "Editar monto real" for a validated row', async () => {
    fetchMock.mockResolvedValueOnce(respond(page([item({ actual_amount_usd: 3000000 })])));
    await render(<ValidateScreen />);

    expect(await screen.findByText('Empresa y ronda')).toBeTruthy();
    expect(screen.getByText('Diferencia absoluta')).toBeTruthy();
    expect(screen.getByText('US$ 1,000,000')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Editar valor real de la predicción 104' }));

    expect(await screen.findByText('Editar monto real')).toBeTruthy();
    expect(screen.getByText('acme.io · Seed · 14/03/2025')).toBeTruthy();
  });
});
