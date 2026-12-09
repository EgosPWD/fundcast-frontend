import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import PredictScreen from '@/app/(app)/predict';

const mockSession = { token: 'jwt-token', isAdmin: false };
const mockPush = jest.fn();
const mockFocus: { current: (() => void) | null } = { current: null };

jest.mock('@/auth/session', () => ({
  useSession: () => mockSession,
}));

// The screen reloads its options every time the tab gains focus; tests trigger focus by hand.
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    useRouter: () => ({ push: mockPush }),
    useFocusEffect: (effect: () => void | (() => void)) => {
      useEffect(() => {
        mockFocus.current = () => void effect();
        return effect();
      }, [effect]);
    },
  };
});

beforeEach(() => {
  mockSession.isAdmin = false;
  mockPush.mockClear();
});

const options = {
  sectors: ['AI', 'Fintech', 'Healthtech'],
  stages: ['Seed', 'Series A', 'Undisclosed'],
  countries: ['Finland', 'Germany', 'United States'],
  cities_by_country: { Finland: ['Helsinki'], Germany: ['Berlin'], 'United States': ['New York', 'Austin'] },
  lead_investors: ['Sequoia Capital', 'Y Combinator'],
  news_sources: ['techcrunch.com', 'sifted.eu'],
  model_version: 3,
};

const contractBody = {
  year: 2025,
  announced_date: '2025-03-14',
  founded_year: 2021,
  stage: 'Seed',
  sector: 'Fintech',
  country: 'United States',
  city: 'New York',
  investor_count: 3,
  lead_investor: 'Y Combinator',
  news_mentions: 2,
  news_source: 'techcrunch.com',
  company_domain: 'acme.io',
  prev_rounds: 1,
  prev_amount_usd: 1500000,
};

const contractResponse = {
  prediction_id: 12,
  estimated_amount_usd: 4150000,
  estimated_log10: 6.62,
  range_usd: [2100000, 8200000],
  model_version: 3,
  warning: null,
  warnings: [],
};

type Reply = { status: number; body: unknown };

/** GET /options always succeeds; POST /predict answers with `predict`. */
function mockApi(predict: Reply = { status: 200, body: contractResponse }, optionsBody: unknown = options) {
  const fetchMock = jest.fn(async (url: string, init: RequestInit) => {
    const reply = url.endsWith('/options') && init.method === 'GET' ? { status: 200, body: optionsBody } : predict;
    return { ok: reply.status >= 200 && reply.status < 300, status: reply.status, json: async () => reply.body };
  });
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

async function pick(label: string, query: string, value: string) {
  await fireEvent.press(await screen.findByRole('button', { name: label }));
  await fireEvent.changeText(screen.getByLabelText(`Buscar: ${label}`), query);
  await fireEvent.press(screen.getByRole('button', { name: value }));
}

async function fillRequired(stage = 'Seed') {
  await pick('Año de la ronda', '2025', '2025');
  await pick('Año de fundación', '2021', '2021');
  await pick('Etapa', stage.slice(0, 3), stage);
  await pick('Sector', 'fin', 'Fintech');
  await pick('País', 'united', 'United States');
  await fireEvent.changeText(screen.getByLabelText('Fecha de la ronda'), '2025-03-14');
  await fireEvent.changeText(screen.getByLabelText('Dominio de la empresa'), 'acme.io');
}

/** The optional fields live in two collapsed groups: open both before touching them. */
async function openGroups() {
  await fireEvent.press(await screen.findByRole('button', { name: 'Ubicación e inversores' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ronda anterior' }));
}

const submit = () => fireEvent.press(screen.getByRole('button', { name: 'Generar estimación' }));

it('loads the options with the token and filters the picker as the user types', async () => {
  const fetchMock = mockApi();
  await render(<PredictScreen />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Sector' }));
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringMatching(/\/options$/),
    expect.objectContaining({ method: 'GET', headers: { Authorization: 'Bearer jwt-token' } }),
  );
  expect(screen.getByRole('button', { name: 'AI' })).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Buscar: Sector'), 'fin');

  expect(screen.getByRole('button', { name: 'Fintech' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'AI' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Healthtech' })).toBeNull();
});

it('sends the contract example with the Bearer token and shows the result card', async () => {
  const fetchMock = mockApi();
  await render(<PredictScreen />);

  await fillRequired();
  await openGroups();
  await pick('Ciudad', 'new', 'New York');
  await fireEvent.changeText(screen.getByLabelText('Número de inversores'), '3');
  await pick('Inversor líder', 'y c', 'Y Combinator');
  await fireEvent.changeText(screen.getByLabelText('Menciones en prensa'), '2');
  await pick('Fuente de la noticia', 'tech', 'techcrunch.com');
  await fireEvent.changeText(screen.getByLabelText('Dominio de la empresa'), 'acme.io');
  await fireEvent.changeText(screen.getByLabelText('Rondas anteriores'), '1');
  await fireEvent.changeText(screen.getByLabelText('Monto de la ronda anterior (USD)'), '1500000');
  await submit();

  expect(await screen.findByText('US$ 4.15 M')).toBeTruthy();
  const [url, init] = fetchMock.mock.calls.find(([, call]) => call.method === 'POST')!;
  expect(url).toMatch(/\/predict$/);
  expect(init.headers).toEqual({ Authorization: 'Bearer jwt-token', 'Content-Type': 'application/json' });
  expect(JSON.parse(init.body as string)).toEqual(contractBody);

  expect(screen.getByText('US$ 4,150,000')).toBeTruthy();
  expect(screen.getByText('US$ 2,100,000 – US$ 8,200,000')).toBeTruthy();
  expect(screen.getByText('6.62')).toBeTruthy();
  expect(screen.getByText('Versión 3')).toBeTruthy();
  expect(screen.queryByLabelText('Aviso del modelo')).toBeNull();
});

it('shows the warning the API returns', async () => {
  const warning = 'La etapa "Undisclosed" tiene más error (MdAPE ≈ 71 %).';
  mockApi({ status: 200, body: { ...contractResponse, warning } });
  await render(<PredictScreen />);

  await fillRequired('Undisclosed');
  await submit();

  expect(await screen.findByText(warning)).toBeTruthy();
});

it('offers founded years only up to the round year and resets an out-of-range one', async () => {
  mockApi();
  await render(<PredictScreen />);

  await pick('Año de la ronda', '2025', '2025');
  await fireEvent.press(screen.getByRole('button', { name: 'Año de fundación' }));
  expect(screen.queryByRole('button', { name: '2026' })).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Buscar: Año de fundación'), '2000');
  expect(screen.getByRole('button', { name: '2000' })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Buscar: Año de fundación'), '');
  await fireEvent.press(screen.getByRole('button', { name: '2025' }));
  expect(screen.getByRole('button', { name: 'Año de fundación' }).props.accessibilityHint).toBe('Valor actual: 2025');

  await pick('Año de la ronda', '2022', '2022');

  expect(screen.getByRole('button', { name: 'Año de fundación' }).props.accessibilityHint).toBe('Sin elegir');
});

it('offers round years 2019 to 2026 only', async () => {
  mockApi();
  await render(<PredictScreen />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Año de la ronda' }));

  expect(screen.getByRole('button', { name: '2019' })).toBeTruthy();
  expect(screen.getByRole('button', { name: '2026' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: '2018' })).toBeNull();
});

it('does not call the API when a client-side check fails', async () => {
  const fetchMock = mockApi();
  await render(<PredictScreen />);

  await pick('Año de la ronda', '2025', '2025');
  await submit();

  expect(await screen.findByText('Completa el campo obligatorio: Fecha de la ronda.')).toBeTruthy();
  expect(fetchMock.mock.calls.some(([, init]) => init.method === 'POST')).toBe(false);
});

it('disables the city until a country is chosen, lists its cities and clears it when the country changes', async () => {
  mockApi();
  await render(<PredictScreen />);
  await openGroups();

  const city = await screen.findByRole('button', { name: 'Ciudad' });
  expect(city.props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));

  await pick('País', 'united', 'United States');
  await fireEvent.press(screen.getByRole('button', { name: 'Ciudad' }));
  expect(screen.getByRole('button', { name: 'Austin' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Berlin' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Austin' }));
  expect(screen.getByRole('button', { name: 'Ciudad' }).props.accessibilityHint).toBe('Valor actual: Austin');

  await pick('País', 'germ', 'Germany');

  expect(screen.getByRole('button', { name: 'Ciudad' }).props.accessibilityHint).toBe('Sin elegir');
});

it('defaults investors and mentions to 1 and omits the previous amount while prev_rounds is 0', async () => {
  const fetchMock = mockApi();
  await render(<PredictScreen />);
  await fillRequired();
  await openGroups();

  expect(screen.getByLabelText('Número de inversores').props.value).toBe('1');
  expect(screen.getByLabelText('Menciones en prensa').props.value).toBe('1');
  expect(screen.queryByLabelText('Monto de la ronda anterior (USD)')).toBeNull();

  await fireEvent.changeText(screen.getByLabelText('Rondas anteriores'), '2');
  await fireEvent.changeText(screen.getByLabelText('Monto de la ronda anterior (USD)'), '500000');
  await fireEvent.changeText(screen.getByLabelText('Rondas anteriores'), '0');
  expect(screen.queryByLabelText('Monto de la ronda anterior (USD)')).toBeNull();
  await submit();

  await screen.findByText('US$ 4.15 M');
  const post = fetchMock.mock.calls.find(([, call]) => call.method === 'POST')!;
  const body = JSON.parse(post[1].body as string);
  expect(body).toEqual(expect.objectContaining({ investor_count: 1, news_mentions: 1, prev_rounds: 0 }));
  expect(body).not.toHaveProperty('prev_amount_usd');
});

it('accepts a free-text lead investor and sends null-equivalent (omitted) news source for "Otra"', async () => {
  const fetchMock = mockApi();
  await render(<PredictScreen />);
  await fillRequired();
  await openGroups();

  await fireEvent.press(screen.getByRole('button', { name: 'Inversor líder' }));
  await fireEvent.changeText(screen.getByLabelText('Buscar: Inversor líder'), 'Nuevo Fondo');
  await fireEvent.press(screen.getByRole('button', { name: 'Usar "Nuevo Fondo"' }));
  await pick('Fuente de la noticia', 'tech', 'techcrunch.com');
  await fireEvent.press(screen.getByRole('button', { name: 'Fuente de la noticia' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Otra / no está en la lista' }));
  await submit();

  await screen.findByText('US$ 4.15 M');
  const post = fetchMock.mock.calls.find(([, call]) => call.method === 'POST')!;
  const body = JSON.parse(post[1].body as string);
  expect(body.lead_investor).toBe('Nuevo Fondo');
  expect(body).not.toHaveProperty('news_source');
});

it('offers the existing investor, not free text, when the typed name differs only in case', async () => {
  mockApi();
  await render(<PredictScreen />);
  await openGroups();

  await fireEvent.press(await screen.findByRole('button', { name: 'Inversor líder' }));
  await fireEvent.changeText(screen.getByLabelText('Buscar: Inversor líder'), 'y combinator');

  expect(screen.getByRole('button', { name: 'Y Combinator' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Usar "y combinator"' })).toBeNull();
});

it('renders the form with options from a backend without the new lists', async () => {
  const { sectors, stages, countries } = options;
  mockApi(undefined, { sectors, stages, countries });
  await render(<PredictScreen />);
  await fillRequired();
  await openGroups();

  await fireEvent.press(screen.getByRole('button', { name: 'Inversor líder' }));
  expect(screen.getByLabelText('Buscar: Inversor líder')).toBeTruthy();
});

it('caps the rendered results of a very large list', async () => {
  const many = Array.from({ length: 8000 }, (_, i) => `Fund ${i}`);
  const fetchMock = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ ...options, lead_investors: many }),
  }));
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  await render(<PredictScreen />);
  await openGroups();

  await fireEvent.press(await screen.findByRole('button', { name: 'Inversor líder' }));

  expect(screen.getAllByRole('button', { name: /^Fund / }).length).toBeLessThanOrEqual(50);
  expect(screen.getByText(/Mostrando los primeros 50/)).toBeTruthy();
});

it('shows a hint that the company domain history overrides the manual previous round', async () => {
  mockApi();
  await render(<PredictScreen />);

  expect(await screen.findByText(/si el dominio existe en los datos, se usa su historial/i)).toBeTruthy();
});

it('lists every warning the API returns', async () => {
  const warnings = [
    { code: 'unknown_category', field: 'news_source', value: 'x.com' },
    { code: 'unknown_category', field: 'city', value: 'Gotham' },
  ];
  mockApi({ status: 200, body: { ...contractResponse, warnings } });
  await render(<PredictScreen />);

  await fillRequired();
  await submit();

  expect(
    await screen.findByText(
      'Fuente de prensa: "x.com" no aparece en los datos de entrenamiento; el modelo lo trata como valor desconocido.',
    ),
  ).toBeTruthy();
  expect(
    screen.getByText(
      'Ciudad: "Gotham" no aparece en los datos de entrenamiento; el modelo lo trata como valor desconocido.',
    ),
  ).toBeTruthy();
});

it('shows the detail of a 422 from the API', async () => {
  mockApi({ status: 422, body: { detail: 'company_age cannot be negative' } });
  await render(<PredictScreen />);

  await fillRequired();
  await submit();

  expect(await screen.findByText('company_age cannot be negative')).toBeTruthy();
});

it('explains a 503 as no active model', async () => {
  mockApi({ status: 503, body: { detail: 'No active model version' } });
  await render(<PredictScreen />);

  await fillRequired();
  await submit();

  expect(await screen.findByText('No hay un modelo activo todavía. Un administrador debe subir un CSV y reentrenar el modelo.')).toBeTruthy();
});

it('hides the previous result when the form changes or fails validation', async () => {
  mockApi();
  await render(<PredictScreen />);
  await fillRequired();
  await openGroups();
  await submit();
  expect(await screen.findByText('US$ 4.15 M')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Número de inversores'), '5');

  expect(screen.queryByText('US$ 4.15 M')).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Número de inversores'), 'x');
  await submit();
  expect(screen.queryByText('US$ 4.15 M')).toBeNull();
});

describe('first start, before any model exists', () => {
  /** GET /options answers with each reply in turn (the last one repeats). */
  function mockOptions(...replies: Reply[]) {
    let call = 0;
    globalThis.fetch = jest.fn(async () => {
      const reply = replies[Math.min(call++, replies.length - 1)];
      return { ok: reply.status < 300, status: reply.status, json: async () => reply.body };
    }) as unknown as typeof fetch;
  }
  // The exact detail of ModelNotAvailableError in the API.
  const noModel = { status: 503, body: { detail: 'No active model version' } };

  it('guides an admin through the first training and opens the Training tab', async () => {
    mockSession.isAdmin = true;
    mockOptions(noModel);
    await render(<PredictScreen />);

    expect(await screen.findByText('Todavía no hay un modelo entrenado')).toBeTruthy();
    expect(screen.getByText('1. En Entrenamiento, sube un CSV con rondas de financiación.')).toBeTruthy();
    expect(screen.getByText('2. Pulsa Reentrenar para crear la primera versión del modelo.')).toBeTruthy();
    expect(screen.getByText('3. Vuelve a Predecir: el formulario se carga solo.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Ir a Entrenamiento' }));
    expect(mockPush).toHaveBeenCalledWith('/training');
  });

  it('tells a user to wait for an administrator, with no link to Training', async () => {
    mockOptions(noModel);
    await render(<PredictScreen />);

    expect(await screen.findByText('Todavía no hay un modelo entrenado')).toBeTruthy();
    expect(
      screen.getByText('Un administrador debe subir un CSV y entrenar el modelo. Cuando esté listo, vuelve a esta pestaña o pulsa Reintentar.'),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ir a Entrenamiento' })).toBeNull();
  });

  it('loads the form when the tab is focused again after the first training', async () => {
    mockSession.isAdmin = true;
    mockOptions(noModel, { status: 200, body: options });
    await render(<PredictScreen />);
    expect(await screen.findByText('Todavía no hay un modelo entrenado')).toBeTruthy();

    await act(async () => mockFocus.current?.());

    expect(await screen.findByLabelText('Dominio de la empresa')).toBeTruthy();
    expect(screen.queryByText('Todavía no hay un modelo entrenado')).toBeNull();
  });

  it('loads the form from Reintentar on the card, without leaving the tab', async () => {
    mockOptions(noModel, { status: 200, body: options });
    await render(<PredictScreen />);
    expect(await screen.findByText('Todavía no hay un modelo entrenado')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByLabelText('Dominio de la empresa')).toBeTruthy();
  });

  it('keeps the loaded form when a refetch on focus fails', async () => {
    mockOptions({ status: 200, body: options }, { status: 500, body: { detail: 'Database unavailable' } });
    await render(<PredictScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Dominio de la empresa'), 'acme.io');

    await act(async () => mockFocus.current?.());

    expect(screen.getByLabelText('Dominio de la empresa').props.value).toBe('acme.io');
    expect(screen.queryByText('Database unavailable')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull();
  });

  it('treats a 503 without the no-model detail as an outage, with a retry button', async () => {
    mockSession.isAdmin = true;
    mockOptions({ status: 503, body: { detail: 'Service Unavailable' } }, { status: 200, body: options });
    await render(<PredictScreen />);

    expect(await screen.findByText('El servicio no está disponible. Inténtalo de nuevo en unos segundos.')).toBeTruthy();
    expect(screen.queryByText('Todavía no hay un modelo entrenado')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ir a Entrenamiento' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByLabelText('Dominio de la empresa')).toBeTruthy();
  });

  it('keeps showing other errors with a retry button', async () => {
    mockOptions({ status: 500, body: { detail: 'Database unavailable' } }, { status: 200, body: options });
    await render(<PredictScreen />);

    expect(await screen.findByText('Database unavailable')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByLabelText('Dominio de la empresa')).toBeTruthy();
  });
});

it('clears the round date when the round year changes to another year', async () => {
  mockApi();
  await render(<PredictScreen />);
  await pick('Año de la ronda', '2025', '2025');
  await fireEvent.changeText(screen.getByLabelText('Fecha de la ronda'), '2025-03-14');

  await pick('Año de la ronda', '2025', '2025');
  expect(screen.getByLabelText('Fecha de la ronda').props.value).toBe('2025-03-14');

  await pick('Año de la ronda', '2022', '2022');
  expect(screen.getByLabelText('Fecha de la ronda').props.value).toBe('');
});

describe('redesigned screen', () => {
  it('shows the new title, the stepper and no sample-data badge', async () => {
    mockApi();
    await render(<PredictScreen />);

    expect(await screen.findByText('Estimar una ronda')).toBeTruthy();
    expect(screen.getByText('Completa los datos de la empresa para obtener una estimación.')).toBeTruthy();
    expect(screen.getByLabelText('Paso 1: Empresa, actual')).toBeTruthy();
    expect(screen.getByText('Campos obligatorios marcados con *')).toBeTruthy();
    expect(screen.queryByText('Datos de ejemplo')).toBeNull();
    expect(screen.getByText('Tu estimación aparecerá aquí')).toBeTruthy();
    expect(screen.getByText('Antes de estimar')).toBeTruthy();
    expect(screen.getByText('Los campos opcionales aportan contexto adicional.')).toBeTruthy();
  });

  it('moves the active step to the first incomplete section', async () => {
    mockApi();
    await render(<PredictScreen />);
    await fillRequired();

    expect(screen.getByLabelText('Paso 3: Datos adicionales, actual')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Dominio de la empresa'), '');
    expect(screen.getByLabelText('Paso 1: Empresa, actual')).toBeTruthy();
  });

  it('opens the collapsible groups and shows their fields', async () => {
    mockApi();
    await render(<PredictScreen />);

    const location = await screen.findByRole('button', { name: 'Ubicación e inversores' });
    expect(location.props.accessibilityState).toEqual(expect.objectContaining({ expanded: false }));
    expect(screen.queryByLabelText('Número de inversores')).toBeNull();
    expect(screen.queryByLabelText('Rondas anteriores')).toBeNull();

    await fireEvent.press(location);
    expect(screen.getByRole('button', { name: 'Ubicación e inversores' }).props.accessibilityState).toEqual(
      expect.objectContaining({ expanded: true }),
    );
    expect(screen.getByLabelText('Número de inversores')).toBeTruthy();
    expect(screen.getByLabelText('Menciones en prensa')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ciudad' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Ronda anterior' }));
    expect(screen.getByLabelText('Rondas anteriores')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Ubicación e inversores' }));
    expect(screen.queryByLabelText('Número de inversores')).toBeNull();
  });

  it('summarizes the typed domain, country, stage, year and the active model version', async () => {
    mockApi();
    await render(<PredictScreen />);
    await screen.findByLabelText('Dominio de la empresa');

    const summary = screen.getByLabelText('Resumen de la ronda');
    expect(within(summary).getAllByText('—')).toHaveLength(4);
    expect(within(summary).getByText('v3')).toBeTruthy();

    await fillRequired();

    expect(within(summary).getByText('acme.io')).toBeTruthy();
    expect(within(summary).getByText('United States')).toBeTruthy();
    expect(within(summary).getByText('Seed')).toBeTruthy();
    expect(within(summary).getByText('2025')).toBeTruthy();
    expect(within(summary).queryByText('—')).toBeNull();
  });

  it('Limpiar resets the form and hides the result', async () => {
    mockApi();
    await render(<PredictScreen />);
    await fillRequired();
    await openGroups();
    await fireEvent.changeText(screen.getByLabelText('Número de inversores'), '7');
    await submit();
    expect(await screen.findByText('US$ 4.15 M')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Limpiar' }));

    expect(screen.queryByText('US$ 4.15 M')).toBeNull();
    expect(screen.getByText('Tu estimación aparecerá aquí')).toBeTruthy();
    expect(screen.getByLabelText('Dominio de la empresa').props.value).toBe('');
    expect(screen.getByLabelText('Fecha de la ronda').props.value).toBe('');
    expect(screen.getByLabelText('Número de inversores').props.value).toBe('1');
    expect(screen.getByRole('button', { name: 'Etapa' }).props.accessibilityHint).toBe('Sin elegir');
  });

  it('disables Limpiar while the estimate is being computed', async () => {
    let answer: (reply: Reply) => void = () => {};
    globalThis.fetch = jest.fn(async (url: string, init: RequestInit) => {
      const reply =
        url.endsWith('/options') && init.method === 'GET'
          ? { status: 200, body: options }
          : await new Promise<Reply>((resolve) => (answer = resolve));
      return { ok: reply.status < 300, status: reply.status, json: async () => reply.body };
    }) as unknown as typeof fetch;
    await render(<PredictScreen />);
    await fillRequired();
    await submit();

    expect(screen.getByRole('button', { name: 'Limpiar' })).toBeDisabled();

    await act(async () => answer({ status: 200, body: contractResponse }));
    expect(await screen.findByText('US$ 4.15 M')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Limpiar' })).toBeEnabled();
  });

  it('Limpiar also clears a validation error', async () => {
    mockApi();
    await render(<PredictScreen />);
    await screen.findByLabelText('Dominio de la empresa');
    await submit();
    expect(await screen.findByText(/Completa el campo obligatorio/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Limpiar' }));

    expect(screen.queryByText(/Completa el campo obligatorio/)).toBeNull();
  });
});
