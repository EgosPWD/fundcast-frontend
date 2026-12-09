import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';

import TrainingScreen from '@/app/(app)/training';
import { reloadActiveModel } from '@/hooks/use-active-model';

const mockSession = { token: 'admin-token', isAdmin: true };

jest.mock('@/auth/session', () => ({
  useSession: () => mockSession,
}));

jest.mock('@/hooks/use-active-model', () => ({
  ...jest.requireActual('@/hooks/use-active-model'),
  reloadActiveModel: jest.fn(),
}));

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(),
}));

const pickMock = DocumentPicker.getDocumentAsync as jest.MockedFunction<
  typeof DocumentPicker.getDocumentAsync
>;

type FetchArgs = [string, RequestInit];

function reply(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

const NO_METRICS = { active: null, versions: [] };

/** `GET /metrics` (the "Estado del modelo" card) answers `metricsBody`; every other call answers `body`. */
function mockFetch(status: number, body: unknown, metricsBody: unknown = NO_METRICS) {
  const fetchMock = jest.fn(async (...args: FetchArgs) =>
    args[0].endsWith('/metrics') ? reply(200, metricsBody) : reply(status, body),
  );
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

/** The first call to an endpoint other than `/metrics`. */
function actionCall(fetchMock: jest.Mock) {
  return fetchMock.mock.calls.find((call: FetchArgs) => !call[0].endsWith('/metrics')) as FetchArgs;
}

const ACTIVE = {
  version: 2,
  is_active: true,
  metrics: { mae_log: 0.349, r2: 0.619, rmse_log: 0.5, mdape: 0.5, coverage: 0.4 },
  n_train: 12759,
  n_test: 3190,
  params: {},
  training_file_id: 2,
};

function pickResult(asset: Partial<DocumentPicker.DocumentPickerAsset>) {
  return {
    canceled: false as const,
    assets: [
      {
        name: 'batch_1.csv',
        uri: 'file:///cache/batch_1.csv',
        size: 1024,
        mimeType: 'text/csv',
        lastModified: 0,
        ...asset,
      },
    ],
  };
}


const uploadButton = () => screen.getByRole('button', { name: 'Seleccionar CSV' });
const retrainButton = () => screen.getByRole('button', { name: 'Reentrenar modelo' });

beforeEach(() => jest.clearAllMocks());

describe('layout', () => {
  it('lets both columns shrink so a phone stacks them instead of overflowing', async () => {
    mockFetch(200, {});
    await render(<TrainingScreen />);

    for (const id of ['training-main-column', 'training-side-column']) {
      expect(StyleSheet.flatten(screen.getByTestId(id).props.style)).toMatchObject({ flexShrink: 1, minWidth: 0 });
    }
  });
});

describe('upload training CSV', () => {
  it('sends the picked CSV as multipart field "file" with the token and shows the counts', async () => {
    pickMock.mockResolvedValue(pickResult({}));
    // Jest runs Node's FormData, which stringifies the native `{ uri, name, type }` descriptor,
    // so the appended parts are observed on `append` itself.
    const appendSpy = jest.spyOn(FormData.prototype, 'append');
    const fetchMock = mockFetch(200, {
      id: 3,
      filename: 'batch_1.csv',
      rows: 200,
      rows_inserted: 120,
      rows_duplicated: 30,
      rows_rejected: 50,
      status: 'loaded',
    });
    await render(<TrainingScreen />);

    await fireEvent.press(uploadButton());

    await waitFor(() => expect(actionCall(fetchMock)).toBeDefined());
    const [url, init] = actionCall(fetchMock);
    expect(url).toMatch(/\/training-files$/);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer admin-token');
    expect(init.body).toBeInstanceOf(FormData);
    expect(appendSpy).toHaveBeenCalledTimes(1);
    expect(appendSpy.mock.contexts[0]).toBe(init.body);
    expect(appendSpy).toHaveBeenCalledWith('file', {
      uri: 'file:///cache/batch_1.csv',
      name: 'batch_1.csv',
      type: 'text/csv',
    });
    appendSpy.mockRestore();

    expect(
      await screen.findByText(
        'Se enviaron 200 filas. Se cargaron exitosamente 120 filas. 30 filas no fueron cargadas por duplicidad. 50 filas eran inválidas.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('Filas enviadas')).toBeTruthy();
    expect(screen.getByText('200')).toBeTruthy();
    expect(screen.getByText('Duplicadas')).toBeTruthy();
    expect(screen.getByText('30')).toBeTruthy();
    expect(screen.getByText(/ya está en la base/)).toBeTruthy();
  });

  it('hides the previous summary while the next file uploads', async () => {
    pickMock.mockResolvedValue(pickResult({}));
    const first = { id: 1, filename: 'batch_1.csv', rows: 200, rows_inserted: 120,
      rows_duplicated: 30, rows_rejected: 50, status: 'loaded' };
    let uploads = 0;
    const fetchMock = jest.fn((...args: FetchArgs) => {
      if (args[0].endsWith('/metrics')) return Promise.resolve(reply(200, NO_METRICS));
      uploads += 1;
      return uploads === 1 ? Promise.resolve(reply(200, first)) : new Promise(() => {});
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await render(<TrainingScreen />);

    await fireEvent.press(uploadButton());
    expect(await screen.findByText(/Se enviaron 200 filas/)).toBeTruthy();

    await fireEvent.press(uploadButton());

    await waitFor(() => expect(uploads).toBe(2));
    expect(screen.queryByText(/Se enviaron 200 filas/)).toBeNull();
  });

  it('rejects a file without the .csv extension without calling the API', async () => {
    pickMock.mockResolvedValue(pickResult({ name: 'data.xlsx' }));
    const fetchMock = mockFetch(200, {});
    await render(<TrainingScreen />);

    await fireEvent.press(uploadButton());

    expect(await screen.findByText('El archivo debe tener extensión .csv.')).toBeTruthy();
    expect(actionCall(fetchMock)).toBeUndefined();
  });

  it('rejects a file over 20 MB without calling the API', async () => {
    pickMock.mockResolvedValue(pickResult({ size: 20 * 1024 * 1024 + 1 }));
    const fetchMock = mockFetch(200, {});
    await render(<TrainingScreen />);

    await fireEvent.press(uploadButton());

    expect(await screen.findByText('El archivo supera el límite de 20 MB.')).toBeTruthy();
    expect(actionCall(fetchMock)).toBeUndefined();
  });

  it('shows the API detail of a 422 upload', async () => {
    pickMock.mockResolvedValue(pickResult({}));
    mockFetch(422, { detail: 'missing required columns: stage, sector' });
    await render(<TrainingScreen />);

    await fireEvent.press(uploadButton());

    expect(await screen.findByText('missing required columns: stage, sector')).toBeTruthy();
  });

  it('does nothing when the picker is canceled', async () => {
    pickMock.mockResolvedValue({ canceled: true, assets: null });
    const fetchMock = mockFetch(200, {});
    await render(<TrainingScreen />);

    await fireEvent.press(uploadButton());

    await waitFor(() => expect(pickMock).toHaveBeenCalledTimes(1));
    expect(actionCall(fetchMock)).toBeUndefined();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a message when the file picker itself fails', async () => {
    pickMock.mockRejectedValue(new Error('Another document picker is already open'));
    const fetchMock = mockFetch(200, {});
    await render(<TrainingScreen />);

    await fireEvent.press(uploadButton());

    expect(await screen.findByText('No se pudo abrir el selector de archivos. Inténtalo de nuevo.')).toBeTruthy();
    expect(actionCall(fetchMock)).toBeUndefined();
  });
});

describe('retrain', () => {
  const metrics = { mae_log: 0.3644, r2: 0.6005, rmse_log: 0.51, mdape: 0.55, coverage: 0.46 };

  it('shows the new version with the activated badge and the metrics', async () => {
    const fetchMock = mockFetch(200, {
      version: 2,
      activated: true,
      metrics,
      n_train: 11505,
      n_test: 2877,
      message: null,
    });
    await render(<TrainingScreen />);

    await fireEvent.press(retrainButton());

    expect(await screen.findByText('Versión 2')).toBeTruthy();
    const [url, init] = actionCall(fetchMock);
    expect(url).toMatch(/\/retrain$/);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer admin-token');
    expect(screen.getByText('Activada')).toBeTruthy();
    expect(screen.getByText('0.601')).toBeTruthy();
    expect(screen.getByText('0.364')).toBeTruthy();
    expect(screen.getByText('55.0 %')).toBeTruthy();
    expect(screen.getByText('46.0 %')).toBeTruthy();
    expect(screen.getByText('11505 / 2877')).toBeTruthy();
  });

  it('shows the inactive badge and the API message when the version was not activated', async () => {
    const message =
      "The new version was stored inactive: its MAE_log is worse than the active version's MAE_log + 0.01. The API keeps predicting with the active version.";
    mockFetch(200, { version: 2, activated: false, metrics, n_train: 11505, n_test: 2877, message });
    await render(<TrainingScreen />);

    await fireEvent.press(retrainButton());

    expect(await screen.findByText('Inactiva')).toBeTruthy();
    expect(screen.queryByText('Activada')).toBeNull();
    expect(screen.getByText(message)).toBeTruthy();
  });

  it('shows the in-progress message on a 409', async () => {
    mockFetch(409, { detail: 'a retrain is already running' });
    await render(<TrainingScreen />);

    await fireEvent.press(retrainButton());

    expect(
      await screen.findByText('Ya hay un reentrenamiento en curso. Espera a que termine.'),
    ).toBeTruthy();
  });

  it('shows the API detail on a 422', async () => {
    mockFetch(422, { detail: 'not enough rows for a stratified split' });
    await render(<TrainingScreen />);

    await fireEvent.press(retrainButton());

    expect(await screen.findByText('not enough rows for a stratified split')).toBeTruthy();
  });

  it('disables the retrain button while the request is pending', async () => {
    let resolve!: (value: ReturnType<typeof reply>) => void;
    const fetchMock = jest.fn((...args: FetchArgs) =>
      args[0].endsWith('/metrics')
        ? Promise.resolve(reply(200, NO_METRICS))
        : new Promise<ReturnType<typeof reply>>((r) => (resolve = r)),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await render(<TrainingScreen />);

    await fireEvent.press(retrainButton());

    await waitFor(() => expect(retrainButton()).toBeDisabled());
    expect(screen.getByText('Reentrenando…')).toBeTruthy();
    await fireEvent.press(retrainButton());
    expect(fetchMock.mock.calls.filter((c) => c[0].endsWith('/retrain'))).toHaveLength(1);

    await act(async () =>
      resolve(
        reply(200, { version: 3, activated: true, metrics, n_train: 1, n_test: 1, message: null }),
      ),
    );
    expect(await screen.findByText('Versión 3')).toBeTruthy();
    expect(retrainButton()).toBeEnabled();
  });
});

describe('redesigned layout', () => {
  it('shows the title, the two steps and no "Datos de ejemplo" label', async () => {
    mockFetch(200, {});
    await render(<TrainingScreen />);

    expect(screen.getByText('Entrenamiento del modelo')).toBeTruthy();
    expect(screen.getByText('Carga nuevos datos y entrena una nueva versión en dos pasos.')).toBeTruthy();
    expect(screen.getByLabelText('Paso 1: Cargar datos, actual')).toBeTruthy();
    expect(screen.getByText('Arrastra tu archivo CSV aquí')).toBeTruthy();
    expect(screen.getByText('CSV · Máximo 20 MB · Usa las columnas del dataset')).toBeTruthy();
    expect(screen.getByText('Solo datos reales')).toBeTruthy();
    expect(screen.queryByText(/Datos de ejemplo/)).toBeNull();
  });

  it('shows the placeholders before any upload, then the file name, the counts and step 2', async () => {
    pickMock.mockResolvedValue(pickResult({}));
    mockFetch(200, {
      id: 3,
      filename: 'batch_1.csv',
      rows: 200,
      rows_inserted: 120,
      rows_duplicated: 30,
      rows_rejected: 50,
      status: 'loaded',
    });
    await render(<TrainingScreen />);

    expect(screen.getByText('Ningún archivo seleccionado')).toBeTruthy();
    expect(screen.getByText('Aquí verás el resultado de la carga')).toBeTruthy();
    expect(screen.getAllByText('—')).toHaveLength(3);

    await fireEvent.press(uploadButton());

    expect(await screen.findByText('120')).toBeTruthy();
    expect(screen.getByText('50')).toBeTruthy();
    expect(screen.getByText('batch_1.csv')).toBeTruthy();
    expect(screen.queryByText('Ningún archivo seleccionado')).toBeNull();
    expect(screen.getByLabelText('Paso 2: Reentrenar, actual')).toBeTruthy();
  });

  it('keeps the file in "Cargar datos" step when the upload fails', async () => {
    pickMock.mockResolvedValue(pickResult({}));
    mockFetch(422, { detail: 'missing required columns: stage' });
    await render(<TrainingScreen />);

    await fireEvent.press(uploadButton());

    expect(await screen.findByText('missing required columns: stage')).toBeTruthy();
    expect(screen.getByLabelText('Paso 1: Cargar datos, actual')).toBeTruthy();
  });
});

describe('Estado del modelo', () => {
  it('shows the active model from GET /metrics', async () => {
    const fetchMock = mockFetch(200, {}, { active: ACTIVE, versions: [ACTIVE] });
    await render(<TrainingScreen />);

    expect(await screen.findByText('v2')).toBeTruthy();
    expect(screen.getByText('0,349')).toBeTruthy();
    expect(screen.getByText('0,619')).toBeTruthy();
    expect(screen.getByText('Archivo #2')).toBeTruthy();
    expect(screen.getByText('12.759 filas')).toBeTruthy();
    expect(screen.getByText('3.190 filas')).toBeTruthy();
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/metrics$/);
  });

  it('shows a dash for the data source when the version has no training file', async () => {
    mockFetch(200, {}, { active: { ...ACTIVE, training_file_id: null }, versions: [] });
    await render(<TrainingScreen />);

    expect(await screen.findByText('v2')).toBeTruthy();
    expect(screen.queryByText(/Archivo #/)).toBeNull();
  });

  it('says there is no active model', async () => {
    mockFetch(200, {});
    await render(<TrainingScreen />);

    expect(await screen.findByText('Sin modelo activo')).toBeTruthy();
  });

  it('refreshes after a retrain and tells the shell to reload the active model', async () => {
    const fetchMock = mockFetch(
      200,
      {
        version: 3,
        activated: true,
        metrics: ACTIVE.metrics,
        n_train: 1,
        n_test: 1,
        message: null,
      },
      { active: ACTIVE, versions: [ACTIVE] },
    );
    await render(<TrainingScreen />);
    await screen.findByText('v2');
    expect(reloadActiveModel).not.toHaveBeenCalled();

    await fireEvent.press(retrainButton());

    expect(await screen.findByText('Versión 3')).toBeTruthy();
    expect(reloadActiveModel).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(fetchMock.mock.calls.filter((c) => c[0].endsWith('/metrics'))).toHaveLength(2),
    );
  });

  it('does not reload the shell when the retrain fails', async () => {
    mockFetch(409, { detail: 'a retrain is already running' });
    await render(<TrainingScreen />);

    await fireEvent.press(retrainButton());

    await screen.findByText('Ya hay un reentrenamiento en curso. Espera a que termine.');
    expect(reloadActiveModel).not.toHaveBeenCalled();
  });
});
