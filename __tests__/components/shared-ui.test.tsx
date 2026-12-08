import { render, screen } from '@testing-library/react-native';

import { Badge } from '@/components/badge';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { InfoBanner } from '@/components/info-banner';
import { KeyValueList } from '@/components/key-value-list';
import { PageTitle } from '@/components/page-title';
import { Stepper } from '@/components/stepper';

describe('Card', () => {
  it('renders title, subtitle, right slot and children', async () => {
    await render(
      <Card title="Resumen" subtitle="De la ronda" right={<Badge label="v2" />}>
        <KeyValueList items={[{ label: 'País', value: 'Argentina' }]} />
      </Card>,
    );
    expect(screen.getByRole('header', { name: 'Resumen' })).toBeTruthy();
    expect(screen.getByText('De la ronda')).toBeTruthy();
    expect(screen.getByText('v2')).toBeTruthy();
    expect(screen.getByText('Argentina')).toBeTruthy();
  });

  it('renders no header row without title, subtitle or right slot', async () => {
    await render(<Card>{null}</Card>);
    expect(screen.queryByRole('header')).toBeNull();
  });
});

describe('Badge', () => {
  it.each(['neutral', 'accent', 'success'] as const)('renders the %s tone', async (tone) => {
    await render(<Badge label="Modelo v3" tone={tone} />);
    expect(screen.getByText('Modelo v3')).toBeTruthy();
  });
});

describe('InfoBanner', () => {
  it('shows the message', async () => {
    await render(<InfoBanner message="Estimación estadística" />);
    expect(screen.getByText('Estimación estadística')).toBeTruthy();
  });
});

describe('KeyValueList', () => {
  it('shows every label and value in order', async () => {
    await render(
      <KeyValueList
        items={[
          { label: 'Dominio', value: 'startup.com' },
          { label: 'Modelo activo', value: 'v2', valueColor: 'accent' },
        ]}
      />,
    );
    expect(screen.getByText('Dominio')).toBeTruthy();
    expect(screen.getByText('startup.com')).toBeTruthy();
    expect(screen.getByText('Modelo activo')).toBeTruthy();
    expect(screen.getByText('v2')).toBeTruthy();
  });
});

describe('Stepper', () => {
  it('numbers the steps and flags the active one', async () => {
    await render(<Stepper steps={['Empresa', 'Ronda', 'Datos adicionales']} activeIndex={1} />);
    expect(screen.getByLabelText('Paso 1: Empresa')).toBeTruthy();
    expect(screen.getByLabelText('Paso 2: Ronda, actual')).toBeTruthy();
    expect(screen.getByLabelText('Paso 3: Datos adicionales')).toBeTruthy();
  });
});

describe('PageTitle', () => {
  it('renders the title as a header with subtitle and actions', async () => {
    await render(<PageTitle title="Estimar una ronda" subtitle="Completa los datos" actions={<Badge label="Nuevo" />} />);
    expect(screen.getByRole('header', { name: 'Estimar una ronda' })).toBeTruthy();
    expect(screen.getByText('Completa los datos')).toBeTruthy();
    expect(screen.getByText('Nuevo')).toBeTruthy();
  });
});

describe('Icon', () => {
  it('is hidden from screen readers', async () => {
    await render(<Icon name="predict" testID="icon" />);
    expect(screen.queryByTestId('icon')).toBeNull();
    expect(screen.getByTestId('icon', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('Button with an icon', () => {
  it('draws the icon inside the button and keeps the label as its name', async () => {
    await render(<Button label="Actualizar" variant="secondary" icon="refresh" onPress={jest.fn()} />);

    const button = screen.getByRole('button', { name: 'Actualizar' });
    expect(button).toBeTruthy();
    expect(screen.getByTestId('button-icon-refresh', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('Badge on one line', () => {
  it('never wraps its label', async () => {
    await render(<Badge label="Pre-Series A" />);

    expect(screen.getByText('Pre-Series A').props.numberOfLines).toBe(1);
  });
});
