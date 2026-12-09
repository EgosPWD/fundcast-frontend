import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, useWindowDimensions, View, type KeyboardTypeOptions } from 'react-native';

import { ApiError } from '@/api/client';
import type { OptionsResponse, PredictResponse } from '@/api/types';
import { useSession } from '@/auth/session';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Field } from '@/components/field';
import { Notice } from '@/components/notice';
import { PageTitle } from '@/components/page-title';
import { Stepper } from '@/components/stepper';
import { ThemedText } from '@/components/themed-text';
import { TextField } from '@/components/text-field';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { fetchOptions, requestPrediction } from './api';
import { CollapsibleGroup } from './collapsible-group';
import { NoModelCard } from './no-model-card';
import { OptionPicker } from './option-picker';
import { RoundDateField } from './round-date-field';
import { BeforeEstimateCard, ResultSlot, RoundSummaryCard } from './side-column';
import { defaultPredictForm, fieldLabels, type PredictField, validatePredictForm } from './validation';

type OptionsState =
  | { status: 'loading' }
  | { status: 'ready'; options: OptionsResponse }
  | { status: 'error'; message: string; noModel: boolean };

// Detail of the API's ModelNotAvailableError. A 503 from a proxy or a restarting API is an outage instead.
const NO_MODEL_DETAIL = 'No active model version';

function isNoModel(e: unknown): boolean {
  return e instanceof ApiError && e.status === 503 && e.detail === NO_MODEL_DETAIL;
}

function errorMessage(e: unknown): string {
  if (!(e instanceof ApiError)) return 'Algo salió mal. Inténtalo de nuevo.';
  if (isNoModel(e)) return 'No hay un modelo activo todavía. Un administrador debe subir un CSV y reentrenar el modelo.';
  if (e.status === 503) return 'El servicio no está disponible. Inténtalo de nuevo en unos segundos.';
  return e.detail;
}

/** Same breakpoint as the app shell: the side column sits beside the form from here up. */
const WIDE_BREAKPOINT = 900;
const ROUND_YEARS = Array.from({ length: 8 }, (_, i) => String(2019 + i));
const FIRST_FOUNDED_YEAR = 2000;

function foundedYears(roundYear: string): string[] {
  const last = /^\d{4}$/.test(roundYear) ? Number(roundYear) : 2026;
  // Newest first: recent founding years are the common case.
  return Array.from({ length: Math.max(last - FIRST_FOUNDED_YEAR + 1, 0) }, (_, i) => String(last - i));
}

export function PredictionForm() {
  const theme = useTheme();
  const { token, isAdmin } = useSession();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  const [optionsState, setOptionsState] = useState<OptionsState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const [values, setValues] = useState(defaultPredictForm);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PredictResponse | null>(null);

  // Reload on every focus: after the first training (or a retrain) the Predict tab picks up
  // the new model without a manual retry. useFocusEffect needs a stable callback.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      fetchOptions(token)
        .then((options) => {
          if (!cancelled) setOptionsState({ status: 'ready', options });
        })
        .catch((e: unknown) => {
          if (cancelled) return;
          // A failed refetch keeps the form already on screen (with its values and estimate):
          // the error only replaces the screen while nothing has loaded yet.
          setOptionsState((current) =>
            current.status === 'ready'
              ? current
              : { status: 'error', message: errorMessage(e), noModel: isNoModel(e) },
          );
        });
      return () => {
        cancelled = true;
      };
      // reloadKey is the Reintentar trigger: a new key makes a new callback, which refetches.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, reloadKey]),
  );

  function retryOptions() {
    setOptionsState({ status: 'loading' });
    setReloadKey((key) => key + 1);
  }

  function update(field: PredictField, text: string) {
    setValues((current) => {
      const next = { ...current, [field]: text };
      // Dependent fields: a city belongs to its country; a founding year cannot follow the round year.
      if (field === 'country' && text !== current.country) next.city = '';
      if (field === 'year' && next.founded_year && Number(next.founded_year) > Number(text)) next.founded_year = '';
      // The round date must be in the round year: a date from another year is cleared.
      if (field === 'year' && next.announced_date && !next.announced_date.startsWith(`${text}-`)) next.announced_date = '';
      return next;
    });
    // The shown estimate belongs to the previous inputs: hide it as soon as they change.
    setResult(null);
  }

  function reset() {
    setValues(defaultPredictForm);
    setError(null);
    setResult(null);
  }

  async function submit() {
    const validation = validatePredictForm(values);
    if (!validation.ok) {
      setResult(null);
      setError(validation.error);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      setResult(await requestPrediction(token, validation.body));
    } catch (e) {
      setResult(null);
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function textField(field: PredictField, keyboard?: KeyboardTypeOptions, helper?: string, required = false) {
    return (
      <TextField
        key={field}
        label={fieldLabels[field]}
        required={required}
        helper={helper}
        autoCapitalize={field === 'company_domain' ? 'none' : 'sentences'}
        keyboardType={keyboard}
        value={values[field]}
        onChangeText={(text) => update(field, text)}
      />
    );
  }

  if (optionsState.status === 'loading') {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator accessibilityLabel="Cargando opciones" color={theme.accent} />
      </ThemedView>
    );
  }
  if (optionsState.status === 'error' && optionsState.noModel) {
    return (
      <ThemedView style={styles.centered}>
        <NoModelCard isAdmin={isAdmin} onGoToTraining={() => router.push('/training')} onRetry={retryOptions} />
      </ThemedView>
    );
  }
  if (optionsState.status === 'error') {
    return (
      <ThemedView style={styles.centered}>
        <Notice tone="error" message={optionsState.message} style={styles.errorNotice} />
        <Button label="Reintentar" variant="secondary" onPress={retryOptions} />
      </ThemedView>
    );
  }

  const { options } = optionsState;
  // A backend older than this form omits the new lists: the pickers stay empty.
  const cities = options.cities_by_country?.[values.country] ?? [];
  const hasPreviousRounds = Number(values.prev_rounds) > 0;
  const picker = (
    field: PredictField,
    list: string[],
    extra: { required?: boolean; disabled?: boolean; allowFreeText?: boolean; emptyLabel?: string } = {},
  ) => (
    <Field key={field} label={fieldLabels[field]} required={extra.required}>
      <OptionPicker
        label={fieldLabels[field]}
        value={values[field]}
        options={list}
        disabled={extra.disabled}
        allowFreeText={extra.allowFreeText}
        emptyLabel={extra.emptyLabel}
        onChange={(value) => update(field, value)}
      />
    </Field>
  );
  const activeStep = values.company_domain.trim() && values.country && values.sector && values.founded_year
    ? values.year && values.announced_date && values.stage
      ? 2
      : 1
    : 0;
  const cell = (node: React.ReactNode) => <View style={styles.cell}>{node}</View>;

  const formCard = (
    <Card
      style={wide ? styles.mainColumn : undefined}
      right={
        <ThemedText type="small" themeColor="textSecondary">
          Campos obligatorios marcados con *
        </ThemedText>
      }>
      <FormSection title="1. Empresa">
        {textField(
          'company_domain',
          undefined,
          'Si el dominio existe en los datos, se usa su historial en lugar de los campos manuales de la ronda anterior.',
          true,
        )}
        <View style={styles.row}>
          {cell(picker('country', options.countries, { required: true }))}
          {cell(picker('sector', options.sectors, { required: true }))}
        </View>
        <View style={styles.row}>{cell(picker('founded_year', foundedYears(values.year), { required: true }))}</View>
      </FormSection>

      <FormSection title="2. Ronda">
        <View style={styles.row}>
          {cell(picker('year', ROUND_YEARS, { required: true }))}
          {cell(
            <RoundDateField
              label={fieldLabels.announced_date}
              year={values.year}
              value={values.announced_date}
              onChange={(text) => update('announced_date', text)}
              required
            />,
          )}
        </View>
        {picker('stage', options.stages, { required: true })}
      </FormSection>

      <FormSection title="3. Datos adicionales">
        <CollapsibleGroup title="Ubicación e inversores">
          {picker('city', cities, { disabled: !values.country, emptyLabel: 'Sin especificar' })}
          {textField('investor_count', 'number-pad')}
          {picker('lead_investor', options.lead_investors ?? [], { allowFreeText: true, emptyLabel: 'Sin especificar' })}
          {textField('news_mentions', 'number-pad')}
          {picker('news_source', options.news_sources ?? [], { emptyLabel: 'Otra / no está en la lista' })}
        </CollapsibleGroup>
        <CollapsibleGroup title="Ronda anterior">
          {textField('prev_rounds', 'number-pad')}
          {hasPreviousRounds ? textField('prev_amount_usd', 'decimal-pad') : null}
        </CollapsibleGroup>
      </FormSection>

      {error ? <Notice tone="error" message={error} /> : null}
      <View style={[styles.footer, { borderTopColor: theme.border }]}>
        {/* While a prediction is in flight its answer would land on the cleared form. */}
        <Button label="Limpiar" variant="secondary" disabled={busy} onPress={reset} />
        <Button label="Generar estimación" busy={busy} onPress={() => void submit()} />
      </View>
    </Card>
  );

  const sideColumn = (
    <View style={wide ? styles.sideColumn : styles.stack}>
      <RoundSummaryCard
        domain={values.company_domain}
        country={values.country}
        stage={values.stage}
        year={values.year}
        modelVersion={options.model_version}
      />
      <ResultSlot result={result} />
      <BeforeEstimateCard />
    </View>
  );

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.page}>
        <PageTitle title="Estimar una ronda" subtitle="Completa los datos de la empresa para obtener una estimación." />
        <Stepper steps={['Empresa', 'Ronda', 'Datos adicionales']} activeIndex={activeStep} />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <View style={wide ? styles.columns : styles.stack}>
          {formCard}
          {sideColumn}
        </View>
      </View>
    </ScrollView>
  );
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.formSection, { borderTopColor: theme.border }]}>
      <ThemedText type="default" accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, alignItems: 'center' },
  page: { width: '100%', maxWidth: MaxContentWidth + 500, gap: Spacing.four },
  divider: { height: 1 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.four },
  stack: { gap: Spacing.four },
  mainColumn: { flex: 2 },
  sideColumn: { flex: 1, minWidth: 280, gap: Spacing.four },
  formSection: { borderTopWidth: 1, paddingTop: Spacing.four, gap: Spacing.three },
  sectionTitle: { fontWeight: 700, fontSize: 20, lineHeight: 26 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  cell: { flex: 1, minWidth: 220 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.three, borderTopWidth: 1, paddingTop: Spacing.four },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: Spacing.three, padding: Spacing.four },
  errorNotice: { alignSelf: 'stretch', maxWidth: 520 },
});
