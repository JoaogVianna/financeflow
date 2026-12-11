import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native';
import { ProtectedScreen } from '../components/ProtectedScreen';
import { ResponsiveShell } from '../components/ResponsiveShell';
import {
  Action,
  Busy,
  Card,
  CategoryMark,
  Field,
  Label,
  PageHeading,
  Screen,
} from '../components/ui';
import { useTheme } from '../theme/theme';
import { api } from '../services/api';
import type { Budget, Category } from '../types/api';
import { currency, monthLabel } from '../utils/format';
import { parseMoney, validateBudget } from '../utils/validation';
import { confirmDestructive } from '../utils/confirm';

export default function Budgets() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const desktop = width >= 760;
  const budgetWidth = width >= 1200 ? '48.5%' : '100%';
  const requestId = useRef(0);
  const initial = new Date();
  const [year, setYear] = useState(initial.getFullYear());
  const [month, setMonth] = useState(initial.getMonth() + 1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [limit, setLimit] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setError('');
    try {
      const [items, cats] = await Promise.all([api.budgets(monthKey), api.categories()]);
      if (currentRequest === requestId.current) {
        setBudgets(items);
        setCategories(cats);
      }
    } catch (e) {
      if (currentRequest === requestId.current)
        setError(e instanceof Error ? e.message : 'Não foi possível carregar orçamentos.');
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [monthKey]);
  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);
  const move = (delta: number) => {
    const date = new Date(year, month - 1 + delta, 1);
    setYear(date.getFullYear());
    setMonth(date.getMonth() + 1);
  };
  const reset = () => {
    setEditing(null);
    setCategoryId(null);
    setLimit('');
  };
  const save = async () => {
    const validation = validateBudget(categoryId, limit);
    const amount = parseMoney(limit);
    if (validation || amount === null) {
      setError(validation ?? 'Informe um limite válido.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const body = { categoryId: categoryId!, month: monthKey, limitAmount: amount };
      if (editing) await api.updateBudget(editing, body);
      else await api.createBudget(body);
      reset();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar o orçamento.');
    } finally {
      setSaving(false);
    }
  };
  const remove = (budget: Budget) =>
    confirmDestructive(
      'Excluir orçamento',
      `Excluir o limite de ${budget.categoryName} para ${monthLabel(year, month)}?`,
      () => {
        void api
          .deleteBudget(budget.id)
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
              title="Orçamentos"
              subtitle="Acompanhe seus limites mensais"
            />
            <Card
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Pressable onPress={() => move(-1)} accessibilityLabel="Mês anterior">
                <Label style={{ fontSize: 22, color: colors.deep }}>‹</Label>
              </Pressable>
              <Label style={{ fontWeight: '800' }}>{monthLabel(year, month)}</Label>
              <Pressable onPress={() => move(1)} accessibilityLabel="Próximo mês">
                <Label style={{ fontSize: 22, color: colors.deep }}>›</Label>
              </Pressable>
            </Card>
            <Card>
              <Label style={{ fontWeight: '800' }}>
                {editing ? 'Editar limite' : 'Definir limite por categoria'}
              </Label>
              <Label muted>O utilizado é calculado pelas despesas reais deste mês.</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {categories.map((category) => (
                  <Pressable
                    key={category.id}
                    style={{ width: desktop ? '32%' : '100%' }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: categoryId === category.id }}
                    onPress={() => setCategoryId(category.id)}
                  >
                    <Card
                      style={{
                        padding: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 10,
                        backgroundColor: categoryId === category.id ? colors.soft : colors.surface,
                        borderColor: categoryId === category.id ? colors.green : colors.line,
                      }}
                    >
                      <View
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: 6,
                          backgroundColor: category.color,
                        }}
                      />
                      <Label
                        style={{ color: categoryId === category.id ? colors.deep : colors.text }}
                      >
                        {category.name}
                      </Label>
                    </Card>
                  </Pressable>
                ))}
              </View>
              <Field
                label="Limite mensal (R$)"
                value={limit}
                onChangeText={setLimit}
                keyboardType="decimal-pad"
                placeholder="0,00"
              />
              {error ? <Label style={{ color: colors.danger }}>{error}</Label> : null}
              <Action
                title={
                  saving ? 'Salvando…' : editing ? 'Atualizar orçamento' : 'Adicionar orçamento'
                }
                disabled={saving || categories.length === 0}
                onPress={() => void save()}
              />
              {editing ? <Action title="Cancelar edição" secondary onPress={reset} /> : null}
            </Card>
            {loading ? (
              <Busy />
            ) : budgets.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {budgets.map((budget) => {
                  const color = budget.overLimit
                    ? colors.danger
                    : budget.nearLimit
                      ? colors.warning
                      : colors.green;
                  return (
                    <View key={budget.id} style={{ width: budgetWidth }}>
                      <Card>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <View
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: 12,
                              backgroundColor: budget.categoryColor + '22',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <CategoryMark icon={budget.categoryIcon} color={budget.categoryColor} />
                          </View>
                          <Label style={{ flex: 1, fontSize: 17, fontWeight: '800' }}>
                            {budget.categoryName}
                          </Label>
                          <Label style={{ fontWeight: '800', color }}>
                            {budget.overLimit
                              ? 'Ultrapassado'
                              : budget.nearLimit
                                ? 'Quase no limite'
                                : 'No limite'}
                          </Label>
                        </View>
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
                              width: `${Math.min(budget.percentUsed, 100)}%`,
                              height: 9,
                              borderRadius: 8,
                              backgroundColor: color,
                            }}
                          />
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                          <Label style={{ fontWeight: '700' }}>
                            {currency(budget.spentAmount)} usados
                          </Label>
                          <Label muted>
                            {budget.percentUsed}% de {currency(budget.limitAmount)}
                          </Label>
                        </View>
                        <Label muted>
                          {budget.remainingAmount >= 0
                            ? `${currency(budget.remainingAmount)} restantes`
                            : `${currency(Math.abs(budget.remainingAmount))} acima do limite`}
                        </Label>
                        <View style={{ flexDirection: 'row', gap: 14 }}>
                          <Pressable
                            onPress={() => {
                              setEditing(budget.id);
                              setCategoryId(budget.categoryId);
                              setLimit(String(budget.limitAmount));
                            }}
                          >
                            <Label style={{ color: colors.deep, fontWeight: '700' }}>Editar</Label>
                          </Pressable>
                          <Pressable onPress={() => remove(budget)}>
                            <Label style={{ color: colors.danger, fontWeight: '700' }}>
                              Excluir
                            </Label>
                          </Pressable>
                        </View>
                      </Card>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Card>
                <Label muted>
                  Não há orçamentos para este mês. Seus gastos continuam registrados nas
                  movimentações.
                </Label>
              </Card>
            )}
          </ScrollView>
        </ResponsiveShell>
      </Screen>
    </ProtectedScreen>
  );
}
