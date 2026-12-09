import { fireEvent, render, screen } from '@testing-library/react-native';

import { Spacing } from '@/constants/theme';
import { RoundDateField } from '@/features/predict/round-date-field.web';
import { roundDateBounds } from '@/features/predict/validation';

describe('roundDateBounds', () => {
  it('limits the calendar to the round year', () => {
    expect(roundDateBounds('2019')).toEqual({ min: '2019-01-01', max: '2019-12-31' });
  });

  it.each(['', '20', 'abcd'])('has no bounds without a round year (%p)', (year) => {
    expect(roundDateBounds(year)).toBeNull();
  });
});

describe('RoundDateField on web', () => {
  it('is a browser calendar limited to the round year that reports the picked date', async () => {
    const onChange = jest.fn();
    await render(<RoundDateField label="Fecha de la ronda" year="2019" value="" onChange={onChange} required />);

    const input = screen.getByLabelText('Fecha de la ronda');
    expect(input.props).toMatchObject({ type: 'date', min: '2019-01-01', max: '2019-12-31', disabled: false });

    await fireEvent(input, 'change', { target: { value: '2019-06-15' } });
    expect(onChange).toHaveBeenCalledWith('2019-06-15');
  });

  it('is disabled until a round year is chosen', async () => {
    await render(<RoundDateField label="Fecha de la ronda" year="" value="" onChange={jest.fn()} />);

    expect(screen.getByLabelText('Fecha de la ronda').props.disabled).toBe(true);
    expect(screen.getByText('Elige primero el año de la ronda.')).toBeTruthy();
  });

  it('styles the DOM input with CSS properties, not React Native shorthands', async () => {
    await render(<RoundDateField label="Fecha de la ronda" year="2019" value="" onChange={jest.fn()} />);

    const style = screen.getByLabelText('Fecha de la ronda').props.style;
    expect(style).toMatchObject({
      paddingLeft: Spacing.three,
      paddingRight: Spacing.three,
      paddingTop: Spacing.two,
      paddingBottom: Spacing.two,
      boxSizing: 'border-box',
    });
    expect(style).not.toHaveProperty('paddingHorizontal');
    expect(style).not.toHaveProperty('paddingVertical');
  });
});
