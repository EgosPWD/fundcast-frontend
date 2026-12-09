import { TextField } from '@/components/text-field';

export interface RoundDateFieldProps {
  label: string;
  /** Round year (AAAA); the date must fall in it. */
  year: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}

/** iOS and Android: typed date. The web build uses round-date-field.web.tsx (a calendar). */
export function RoundDateField({ label, value, onChange, required }: RoundDateFieldProps) {
  return (
    <TextField
      label={label}
      required={required}
      helper="Formato AAAA-MM-DD, del mismo año de la ronda."
      autoCapitalize="none"
      keyboardType="numbers-and-punctuation"
      value={value}
      onChangeText={onChange}
    />
  );
}
