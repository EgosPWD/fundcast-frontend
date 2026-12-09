import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { renderRouter } from 'expo-router/testing-library';

import AppLayout from '@/app/(app)/_layout';
import AppIndex from '@/app/(app)/index';
import History from '@/app/(app)/history';
import Validate from '@/app/(app)/validate';
import Metrics from '@/app/(app)/metrics';
import Predict from '@/app/(app)/predict';
import Training from '@/app/(app)/training';
import RootLayout from '@/app/_layout';
import Register from '@/app/register';
import SignIn from '@/app/sign-in';
import type { Session } from '@/auth/session';

const mockSession: { current: Session } = { current: makeSession('signedOut') };

jest.mock('@/auth/session', () => ({
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
  useSession: () => mockSession.current,
}));

function makeSession(status: Session['status'], role: 'user' | 'admin' | null = null): Session {
  return {
    status,
    role,
    token: status === 'signedIn' ? 'token' : null,
    isAdmin: role === 'admin',
    signIn: jest.fn(async () => undefined),
    signUp: jest.fn(async () => undefined),
    signOut: jest.fn(async () => undefined),
  };
}

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();

function optionsBody(version: number) {
  return {
    stages: ['Seed'],
    sectors: ['Fintech'],
    countries: ['Argentina'],
    cities_by_country: {},
    lead_investors: [],
    news_sources: [],
    model_version: version,
  };
}

function mockOptions(status: number, body: unknown) {
  fetchMock.mockResolvedValue({ ok: status < 400, status, json: async () => body });
}

function setWindowWidth(width: number) {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ width, height: 800, scale: 1, fontScale: 1 });
}

beforeEach(() => {
  fetchMock.mockReset();
  mockOptions(503, { detail: 'No hay un modelo activo' });
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterEach(() => {
  jest.restoreAllMocks();
  globalThis.fetch = originalFetch;
});

const routes = {
  _layout: RootLayout,
  'sign-in': SignIn,
  register: Register,
  '(app)/_layout': AppLayout,
  '(app)/index': AppIndex,
  '(app)/predict': Predict,
  '(app)/history': History,
  '(app)/validate': Validate,
  '(app)/metrics': Metrics,
  '(app)/training': Training,
};

it('sends a signed-out visitor to the sign-in screen', async () => {
  mockSession.current = makeSession('signedOut');

  await renderRouter(routes, { initialUrl: '/predict' });

  await waitFor(() => expect(screen).toHavePathname('/sign-in'));
});

it('opens the prediction screen for a signed-in user and hides admin training', async () => {
  mockSession.current = makeSession('signedIn', 'user');

  await renderRouter(routes, { initialUrl: '/' });

  await waitFor(() => expect(screen).toHavePathname('/predict'));
  expect(screen.getByText('Historial')).toBeTruthy();
  expect(screen.getByText('Métricas')).toBeTruthy();
  expect(screen.queryByText('Entrenamiento')).toBeNull();
});

it('does not let a user open the admin training screen by URL', async () => {
  mockSession.current = makeSession('signedIn', 'user');

  await renderRouter(routes, { initialUrl: '/training' });

  await waitFor(() => expect(screen).not.toHavePathname('/training'));
});

it('shows the training tab to an admin', async () => {
  mockSession.current = makeSession('signedIn', 'admin');

  await renderRouter(routes, { initialUrl: '/training' });

  await waitFor(() => expect(screen).toHavePathname('/training'));
  expect(screen.getAllByText('Entrenamiento').length).toBeGreaterThan(0);
});

it('signs out from the app header', async () => {
  mockSession.current = makeSession('signedIn', 'user');
  await renderRouter(routes, { initialUrl: '/predict' });

  await fireEvent.press(await screen.findByLabelText('Cerrar sesión'));

  expect(mockSession.current.signOut).toHaveBeenCalledTimes(1);
});

it('shows the "Fundcast / <screen>" breadcrumb in the app header so the page title appears once', async () => {
  mockSession.current = makeSession('signedIn', 'user');

  await renderRouter(routes, { initialUrl: '/metrics' });

  await waitFor(() => expect(screen).toHavePathname('/metrics'));
  expect(screen.getByText('Fundcast / Métricas')).toBeTruthy();
  expect(screen.getAllByRole('header', { name: 'Métricas del modelo' })).toHaveLength(1);
});

it('draws the sidebar icons in the bottom tab bar on a narrow screen', async () => {
  mockSession.current = makeSession('signedIn', 'admin');

  await renderRouter(routes, { initialUrl: '/predict' });

  await waitFor(() => expect(screen).toHavePathname('/predict'));
  for (const name of ['predict', 'history', 'validate', 'metrics', 'training']) {
    // React Navigation draws each icon twice (focused and unfocused) to cross-fade between them.
    expect(screen.getAllByTestId(`tab-icon-${name}`, { includeHiddenElements: true }).length).toBeGreaterThan(0);
  }
});

describe('model badge', () => {
  it('shows "Modelo v3" from /options', async () => {
    mockOptions(200, optionsBody(3));
    mockSession.current = makeSession('signedIn', 'user');

    await renderRouter(routes, { initialUrl: '/predict' });

    expect(await screen.findByText('Modelo v3')).toBeTruthy();
  });

  it('hides the badge when there is no active model (503)', async () => {
    mockSession.current = makeSession('signedIn', 'user');

    await renderRouter(routes, { initialUrl: '/predict' });

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByText(/^Modelo v\d+$/)).toBeNull();
  });
});

describe('wide layout sidebar', () => {
  beforeEach(() => setWindowWidth(1200));

  it('opens another screen when a sidebar item is pressed', async () => {
    mockSession.current = makeSession('signedIn', 'user');
    await renderRouter(routes, { initialUrl: '/predict' });

    await fireEvent.press(await screen.findByRole('tab', { name: 'Historial' }));

    await waitFor(() => expect(screen).toHavePathname('/history'));
  });

  it('shows the brand, the role and the active model for a user, without Entrenamiento', async () => {
    mockOptions(200, optionsBody(3));
    mockSession.current = makeSession('signedIn', 'user');

    await renderRouter(routes, { initialUrl: '/predict' });

    expect(await screen.findByText('Modelo activo / v3')).toBeTruthy();
    expect(screen.getByText('Fundcast')).toBeTruthy();
    expect(screen.getByText('Usuario')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Predecir' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Métricas' })).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Entrenamiento' })).toBeNull();
    expect(screen.getByText('Fundcast / Predecir')).toBeTruthy();
  });

  it('says there is no active model on 503', async () => {
    mockSession.current = makeSession('signedIn', 'user');

    await renderRouter(routes, { initialUrl: '/predict' });

    expect(await screen.findByText('Sin modelo activo')).toBeTruthy();
  });

  it('shows Entrenamiento and the Administrador role to an admin', async () => {
    mockSession.current = makeSession('signedIn', 'admin');

    await renderRouter(routes, { initialUrl: '/predict' });

    expect(await screen.findByRole('tab', { name: 'Entrenamiento' })).toBeTruthy();
    expect(screen.getByText('Administrador')).toBeTruthy();
  });

  it('signs out from "Salir"', async () => {
    mockSession.current = makeSession('signedIn', 'user');
    await renderRouter(routes, { initialUrl: '/predict' });

    await fireEvent.press(await screen.findByRole('button', { name: 'Cerrar sesión' }));

    expect(mockSession.current.signOut).toHaveBeenCalledTimes(1);
  });

  it('marks the current screen as selected', async () => {
    mockSession.current = makeSession('signedIn', 'user');
    await renderRouter(routes, { initialUrl: '/metrics' });

    const tab = await screen.findByRole('tab', { name: 'Métricas' });
    expect(tab).toBeSelected();
    expect(screen.getByText('Fundcast / Métricas')).toBeTruthy();
  });
});
