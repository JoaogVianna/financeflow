import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native';
import { ProtectedScreen } from '../components/ProtectedScreen';
import { ResponsiveShell } from '../components/ResponsiveShell';
import { Action, Busy, Card, Field, Label, PageHeading, Screen } from '../components/ui';
import { useTheme } from '../theme/theme';
import { api } from '../services/api';
import type { Goal, GoalContribution } from '../types/api';
import { currency, localDateInput, dateLabel } from '../utils/format';
import { parseMoney, validateGoal } from '../utils/validation';
import { confirmDestructive } from '../utils/confirm';

export default function Goals() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const desktop = width >= 760;
  const goalWidth = width >= 1200 ? '48.5%' : '100%';
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selected, select] = useState<Goal | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [target, setTarget] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [contribution, setContribution] = useState('');
  const [note, setNote] = useState('');
  const [history, setHistory] = useState<Record<number, GoalContribution[]>>({});
  const load = useCallback(async () => {
    setError('');
    try {
      setGoals(await api.goals());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível carregar metas.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);
  const reset = () => {
    select(null);
    setName('');
    setDescription('');
    setTarget('');
    setDueDate('');
  };
  const save = async () => {
    const validation = validateGoal(name, target, dueDate);
    const amount = parseMoney(target);
    if (validation || amount === null) {
      setError(validation ?? 'Confira o valor desejado.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const data = {
        name: name.trim(),
        description: description.trim(),
        targetAmount: amount,
        dueDate: dueDate || null,
      };
      if (selected) await api.updateGoal(selected.id, data);
      else await api.createGoal(data);
      reset();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar a meta.');
    } finally {
      setSaving(false);
    }
  };
  const addContribution = async (goal: Goal) => {
    const amount = parseMoney(contribution);
    if (amount === null) {
      setError('Informe um valor de contribuição válido.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.contributeGoal(goal.id, amount, note, localDateInput());
      setContribution('');
      setNote('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível registrar a contribuição.');
    } finally {
      setSaving(false);
    }
  };
  const showHistory = async (goal: Goal) => {
    if (history[goal.id]) {
      setHistory((current) => {
        const copy = { ...current };
        delete copy[goal.id];
        return copy;
      });
      return;
    }
    try {
      setHistory((current) => ({ ...current, [goal.id]: [] }));
      const items = await api.goalHistory(goal.id);
      setHistory((current) => ({ ...current, [goal.id]: items }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível carregar o histórico.');
    }
  };
  const remove = (goal: Goal) =>
    confirmDestructive(
      'Excluir meta',
      `Excluir “${goal.name}” e seu histórico de contribuições?`,
      () => {
        void api
          .deleteGoal(goal.id)
          .then(load)
          .catch((e) => setError(e instanceof Error ? e.message : 'Não foi possível excluir.'));
      },
    );
  return (
    <ProtectedScreen>
      <Screen style={{ paddingHorizontal: 0, paddingTop: 0 }}>
        <ResponsiveShell>
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: desktop ? 34 : 20,
              paddingTop: 28,
              gap: 18,
              paddingBottom: 36,
            }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  void load();
                }}
                tintColor={colors.green}
              />
            }
          >
            <PageHeading
              eyebrow="PLANEJAMENTO"
              title="Metas financeiras"
              subtitle="Planos que crescem com você"
            />
            <Card>
              <Label style={{ fontWeight: '800', fontSize: 17 }}>
                {selected ? 'Editar meta' : 'Criar uma meta'}
              </Label>
              <Field label="Nome" value={name} onChangeText={setName} maxLength={100} />
              <Field
                label="Descrição (opcional)"
                value={description}
                onChangeText={setDescription}
                maxLength={255}
              />
              <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Valor desejado (R$)"
                    value={target}
                    onChangeText={setTarget}
                    keyboardType="decimal-pad"
                    placeholder="0,00"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Prazo opcional · AAAA-MM-DD"
                    value={dueDate}
                    onChangeText={setDueDate}
                    placeholder="2026-12-31"
                  />
                </View>
              </View>
              {error ? <Label style={{ color: colors.danger }}>{error}</Label> : null}
              <View style={{ maxWidth: 320 }}>
                <Action
                  title={saving ? 'Salvando…' : selected ? 'Atualizar meta' : 'Adicionar meta'}
                  disabled={saving}
                  onPress={() => void save()}
                />
              </View>
              {selected ? (
                <View style={{ maxWidth: 320 }}>
                  <Action title="Cancelar edição" secondary onPress={reset} />
                </View>
              ) : null}
              <Label muted style={{ fontSize: 13 }}>
                Contribuições são reservas virtuais e não alteram o saldo nem criam transações.
              </Label>
            </Card>
            {loading ? (
              <Busy />
            ) : goals.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {goals.map((goal) => (
                  <View key={goal.id} style={{ width: goalWidth }}>
                    <Card>
                      <View
                        style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}
                      >
                        <View style={{ flex: 1 }}>
                          <Label style={{ fontSize: 18, fontWeight: '800' }}>{goal.name}</Label>
                          <Label muted>
                            {goal.dueDate
                              ? `Prazo ${dateLabel(goal.dueDate)}`
                              : 'Sem prazo definido'}
                          </Label>
                        </View>
                        <Label
                          style={{
                            fontWeight: '800',
                            color: goal.completed ? colors.green : colors.muted,
                          }}
                        >
                          {goal.completed ? 'Concluída' : 'Em andamento'}
                        </Label>
                      </View>
                      {goal.description ? <Label muted>{goal.description}</Label> : null}
                      <View
                        style={{
                          height: 9,
                          borderRadius: 8,
                          backgroundColor: colors.line,
                          overflow: 'hidden',
                        }}
                      >
                        <View
                          style={{
                            width: `${goal.progressPercent}%`,
                            height: 9,
                            backgroundColor: colors.green,
                            borderRadius: 8,
                          }}
                        />
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Label style={{ fontWeight: '700' }}>
                          {currency(goal.currentAmount)} guardados
                        </Label>
                        <Label muted>
                          {goal.progressPercent}% de {currency(goal.targetAmount)}
                        </Label>
                      </View>
                      {!goal.completed ? (
                        <>
                          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
                            <View style={{ flex: 1 }}>
                              <Field
                                label="Contribuição (R$)"
                                value={contribution}
                                onChangeText={setContribution}
                                keyboardType="decimal-pad"
                                placeholder="0,00"
                              />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Field
                                label="Nota (opcional)"
                                value={note}
                                onChangeText={setNote}
                                placeholder="Ex.: aporte mensal"
                              />
                            </View>
                          </View>
                          <Action
                            title="Registrar contribuição"
                            disabled={saving}
                            onPress={() => void addContribution(goal)}
                          />
                        </>
                      ) : null}
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <Pressable accessibilityRole="button" onPress={() => showHistory(goal)}>
                          <Label style={{ color: colors.deep, fontWeight: '700' }}>Histórico</Label>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            select(goal);
                            setName(goal.name);
                            setDescription(goal.description ?? '');
                            setTarget(String(goal.targetAmount));
                            setDueDate(goal.dueDate ?? '');
                          }}
                        >
                          <Label style={{ color: colors.deep, fontWeight: '700' }}>Editar</Label>
                        </Pressable>
                        <Pressable accessibilityRole="button" onPress={() => remove(goal)}>
                          <Label style={{ color: colors.danger, fontWeight: '700' }}>Excluir</Label>
                        </Pressable>
                      </View>
                      {history[goal.id] ? (
                        history[goal.id].length ? (
                          history[goal.id].map((item) => (
                            <View
                              key={item.id}
                              style={{
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                paddingVertical: 5,
                                borderTopWidth: 1,
                                borderColor: colors.line,
                              }}
                            >
                              <Label muted>
                                {dateLabel(item.date)}
                                {item.note ? ` · ${item.note}` : ''}
                              </Label>
                              <Label style={{ fontWeight: '700' }}>{currency(item.amount)}</Label>
                            </View>
                          ))
                        ) : (
                          <Label muted>Nenhuma contribuição registrada.</Label>
                        )
                      ) : null}
                    </Card>
                  </View>
                ))}
              </View>
            ) : (
              <Card>
                <Label muted>Crie uma meta para começar a acompanhar uma reserva planejada.</Label>
              </Card>
            )}
          </ScrollView>
        </ResponsiveShell>
      </Screen>
    </ProtectedScreen>
  );
}
