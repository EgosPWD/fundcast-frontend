import { Field } from '@/components/field';
import { inputStyle } from '@/components/text-field';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

import type { RoundDateFieldProps } from './round-date-field';
import { roundDateBounds } from './validation';

/** Web: the browser calendar, limited to the round year so it opens on that year. */
export function RoundDateField({ label, year, value, onChange, required }: RoundDateFieldProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const bounds = roundDateBounds(year);
  return (
    <Field
      label={label}
      required={required}
      helper={bounds ? `Elige un día de ${year}.` : 'Elige primero el año de la ronda.'}>
      <input
        type="date"
        aria-label={label}
        value={value}
        min={bounds?.min}
        max={bounds?.max}
        disabled={!bounds}
        onChange={(event) => onChange(event.target.value)}
        style={{
          // A DOM <input> takes CSS, so the React Native shorthands of inputStyle are spelled out.
          borderWidth: inputStyle.borderWidth,
          borderRadius: inputStyle.borderRadius,
          minHeight: inputStyle.minHeight,
          fontSize: inputStyle.fontSize,
          paddingLeft: inputStyle.paddingHorizontal,
          paddingRight: inputStyle.paddingHorizontal,
          paddingTop: inputStyle.paddingVertical,
          paddingBottom: inputStyle.paddingVertical,
          boxSizing: 'border-box',
          width: '100%',
          borderStyle: 'solid',
          fontFamily: 'inherit',
          color: theme.text,
          borderColor: theme.border,
          backgroundColor: theme.background,
          // Dark calendar popup in the dark theme.
          colorScheme: scheme === 'dark' ? 'dark' : 'light',
        }}
      />
    </Field>
  );
}
