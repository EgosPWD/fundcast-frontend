import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ApiError } from '@/api/client';
import type { PredictionItem } from '@/api/types';
import { useSession } from '@/auth/session';
import { Button } from '@/components/button';
import { Notice } from '@/components/notice';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatUsd } from '@/lib/format';

import { parseActualAmount, saveActualAmount } from './api';

const amountText = (value?: number | null) => (value == null ? '' : String(value));

/** One prediction: the AI result and the real result. A pending one shows the field to fill
 * it by hand; a validated one is read-only until the pencil opens the field again. */
export function ValidateRow({ item: initial }: { item: PredictionItem }) {
  const { token } = useSession();
  const theme = useTheme();
  const [item, setItem] = useState(initial);
  const [amount, setAmount] = useState(amountText(initial.actual_amount_usd));
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { input } = item;

  async function save() {
    const value = parseActualAmount(amount);
    if (value === null) {
      setError('El monto real debe ser un número mayor que 0.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const saved = await saveActualAmount(token, item.id, value);
      setItem(saved);
      setAmount(amountText(saved.actual_amount_usd));
      setEditing(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : 'No se pudo guardar. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    setAmount(amountText(item.actual_amount_usd));
    setError(null);
    setEditing(false);
  }

  const validated = item.actual_amount_usd != null;
  const real = item.actual_amount_usd == null ? 'sin validar' : formatUsd(item.actual_amount_usd);
  return (
    <View style={[styles.row, { borderBottomColor: theme.border }]}>
      <ThemedText type="smallBold">
        {`${input.stage} · ${input.sector} · ${input.country} · ${input.company_domain} · ${input.announced_date}`}
      </ThemedText>
      <ThemedText type="small">{`Resultado de la IA: ${formatUsd(item.estimated_amount_usd)}`}</ThemedText>
      <ThemedText type="small" themeColor={item.actual_amount_usd == null ? 'textSecondary' : 'text'}>
        {`Resultado real: ${real}`}
      </ThemedText>
      {validated && !editing ? (
        <Button
          label="✎ Editar"
          accessibilityLabel={`Editar valor real de la predicción ${item.id}`}
          variant="secondary"
          onPress={() => setEditing(true)}
        />
      ) : (
        <>
          <TextField
            label="Monto real (USD)"
            accessibilityLabel={`Monto real (USD) de la predicción ${item.id}`}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />
          {error ? <Notice tone="error" message={error} /> : null}
          <View style={styles.actions}>
            <Button
              label="Guardar valor real"
              accessibilityLabel={`Guardar valor real de la predicción ${item.id}`}
              variant="secondary"
              busy={busy}
              onPress={() => void save()}
            />
            {editing ? (
              <Button
                label="Cancelar"
                accessibilityLabel={`Cancelar edición de la predicción ${item.id}`}
                variant="secondary"
                disabled={busy}
                onPress={cancel}
              />
            ) : null}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderBottomWidth: 1, paddingVertical: Spacing.three, gap: Spacing.two },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
