import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { ApiError } from '@/api/client';
import type { PredictionItem } from '@/api/types';
import { useSession } from '@/auth/session';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Field } from '@/components/field';
import { Notice } from '@/components/notice';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { parseActualAmount, saveActualAmount } from './api';
import { editorSubtitle } from './present';

const amountText = (value?: number | null) => (value == null ? '' : String(value));

interface ValidateEditorProps {
  item: PredictionItem;
  onSaved: (saved: PredictionItem) => void;
  onCancel: () => void;
}

/** Card with the real-amount field of one prediction. Mount it with `key={item.id}` so the
 * typed text and error reset when another row is selected. */
export function ValidateEditor({ item, onSaved, onCancel }: ValidateEditorProps) {
  const { token } = useSession();
  const theme = useTheme();
  const [amount, setAmount] = useState(amountText(item.actual_amount_usd));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const value = parseActualAmount(amount);
    if (value === null) {
      setError('El monto real debe ser un número mayor que 0.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      onSaved(await saveActualAmount(token, item.id, value));
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : 'No se pudo guardar. Inténtalo de nuevo.');
      setBusy(false);
    }
  }

  const title = item.actual_amount_usd == null ? 'Validar monto real' : 'Editar monto real';
  return (
    <Card title={title} subtitle={editorSubtitle(item)}>
      <Field label="Monto USD">
        <View style={[styles.input, { borderColor: theme.border, backgroundColor: theme.background }]}>
          <ThemedText type="small" themeColor="textSecondary">
            US$
          </ThemedText>
          <TextInput
            accessibilityLabel={`Monto real (USD) de la predicción ${item.id}`}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            placeholderTextColor={theme.textSecondary}
            style={[styles.text, { color: theme.text }]}
          />
        </View>
      </Field>
      <ThemedText type="small" themeColor="textSecondary">
        No se modificará la estimación original
      </ThemedText>
      {error ? <Notice tone="error" message={error} /> : null}
      <View style={styles.actions}>
        <Button
          label="Cancelar"
          accessibilityLabel={`Cancelar edición de la predicción ${item.id}`}
          variant="secondary"
          disabled={busy}
          onPress={onCancel}
        />
        <Button
          label="Guardar monto"
          accessibilityLabel={`Guardar valor real de la predicción ${item.id}`}
          busy={busy}
          fullWidth={false}
          onPress={() => void save()}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.sm,
    minHeight: TouchTarget,
    paddingHorizontal: Spacing.three,
  },
  text: { flex: 1, fontSize: 16, paddingVertical: Spacing.two },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: Spacing.two },
});
