import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native';
import { ResponsiveShell } from '../components/ResponsiveShell';
import { CategoryDistribution, MonthlyTrendChart, StatCard } from '../components/DashboardCharts';
import { ProtectedScreen } from '../components/ProtectedScreen';
import { DashboardSkeleton } from '../components/SkeletonCard';
import { Action, Busy, Card, Glyph, Label, Screen, Title } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import type { Balance, Budget, Goal, MonthSummary, MonthlyReport, Transaction } from '../types/api';
import { currency, dateLabel, monthLabel } from '../utils/format';
import { useTheme } from '../theme/theme';

export default function Home() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const requestId = useRef(0);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [month, setMonth] = useState<MonthlyReport | null>(null);
  const [items, setItems] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [history, setHistory] = useState<MonthSummary[]>([]);
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const now = new Date();
  const wide = width >= 1320;
  const medium = width >= 760;

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setError('');
    try {
      const date = new Date();
      const currentMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const startDate = new Date(date.getFullYear(), date.getMonth() - 5, 1);
      const historyStart = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}`;
      const [b, m, t, g, bu, h] = await Promise.all([
        api.balance(),
        api.report(date.getFullYear(), date.getMonth() + 1),
        api.transactions(0, 6),
        api.goals(),
        api.budgets(currentMonth),
        api.reportHistory(historyStart, currentMonth),
      ]);
      if (currentRequest !== requestId.current) return;
      setBalance(b);
      setMonth(m);
      setItems(t.content);
      setGoals(g);
      setBudgets(bu);
      setHistory(h);
    } catch (e) {
      if (currentRequest === requestId.current)
        setError(e instanceof Error ? e.message : 'Não foi possível carregar o painel.');
    } finally {
      if (currentRequest === requestId.current) {
        setBusy(false);
        setRefreshing(false);
      }
    }
  }, []);
  useEffect(() => {
    const task = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(task);
  }, [load]);

  const monthResult = (month?.totalIncome ?? 0) - (month?.totalExpense ?? 0);
  const previousMonth = history.length > 1 ? history[history.length - 2] : null;
  const change =
    previousMonth && previousMonth.balance !== 0
      ? (((month?.balance ?? 0) - previousMonth.balance) / Math.abs(previousMonth.balance)) * 100
      : null;
  const layoutWidth = medium ? (wide ? '23.8%' : '48.5%') : '100%';
  const analyticsWidth = medium ? (wide ? '32%' : '48.5%') : '100%';
  const panelWidth = medium ? (wide ? '58.5%' : '100%') : '100%';
  const money = (amount: number) => (hidden ? '••••••' : currency(amount));

  return (
    <ProtectedScreen>
      <Screen style={{ paddingHorizontal: 0, paddingTop: 0 }}>
        <ResponsiveShell>
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: medium ? 34 : 20,
              paddingTop: 27,
              paddingBottom: 40,
              gap: 22,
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
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <View style={{ gap: 3 }}>
                <Label muted>
                  {monthLabel(now.getFullYear(), now.getMonth() + 1)} · Olá,{' '}
                  {user?.name.split(' ')[0] ?? 'bem-vindo'}
                </Label>
                <Title>Visão geral</Title>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Pressable
                  onPress={() => setHidden((value) => !value)}
                  accessibilityRole="button"
                  accessibilityLabel={hidden ? 'Exibir valores' : 'Ocultar valores'}
                  style={{
                    height: 46,
                    borderWidth: 1,
                    borderColor: colors.line,
                    backgroundColor: colors.surface,
                    borderRadius: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    paddingHorizontal: 13,
                  }}
                >
                  <Glyph name="eye" size={18} color={colors.accent} />
                  <Label style={{ fontWeight: '600' }}>
                    {hidden ? 'Exibir' : 'Ocultar valores'}
                  </Label>
                </Pressable>
                <View style={{ minWidth: 156 }}>
                  <Action
                    title="+  Nova movimentação"
                    onPress={() => router.push('/new-transaction')}
                  />
                </View>
                <Pressable
                  onPress={() => router.push('/profile')}
                  accessibilityRole="link"
                  accessibilityLabel="Abrir perfil"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 15,
                    backgroundColor: colors.soft,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: colors.line,
                  }}
                >
                  <Label style={{ color: colors.accent, fontWeight: '800' }}>
                    {user?.name.charAt(0).toLocaleUpperCase() ?? 'F'}
                  </Label>
                </Pressable>
              </View>
            </View>

            {error ? (
              <Card>
                <Label style={{ color: colors.danger }}>{error}</Label>
                <Action
                  title="Tentar novamente"
                  secondary
                  onPress={() => {
                    setBusy(true);
                    void load();
                  }}
                />
              </Card>
            ) : null}
            {busy ? (
              <DashboardSkeleton />
            ) : balance ? (
              <>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  <View style={{ width: layoutWidth }}>
                    <StatCard
                      title="Saldo total"
                      value={balance.balance}
                      subtitle="Todas as movimentações"
                      icon="wallet"
                      color={colors.accent}
                      hidden={hidden}
                    />
                  </View>
                  <View style={{ width: layoutWidth }}>
                    <StatCard
                      title="Receitas do mês"
                      value={month?.totalIncome ?? 0}
                      subtitle="Entradas registradas"
                      icon="income"
                      color={colors.green}
                      hidden={hidden}
                    />
                  </View>
                  <View style={{ width: layoutWidth }}>
                    <StatCard
                      title="Despesas do mês"
                      value={month?.totalExpense ?? 0}
                      subtitle="Saídas registradas"
                      icon="expense"
                      color={colors.danger}
                      hidden={hidden}
                    />
                  </View>
                  <View style={{ width: layoutWidth }}>
                    <StatCard
                      title="Resultado mensal"
                      value={monthResult}
                      subtitle={
                        change === null
                          ? 'Resultado do período atual'
                          : `${change >= 0 ? '+' : ''}${change.toFixed(1)}% vs. mês anterior`
                      }
                      icon="trend"
                      color={monthResult >= 0 ? colors.green : colors.danger}
                      hidden={hidden}
                    />
                  </View>
                </View>

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  <View style={{ width: analyticsWidth }}>
                    <Card style={{ height: '100%' }}>
                      <View style={{ gap: 3 }}>
                        <Label style={{ fontWeight: '700', fontSize: 17 }}>
                          Evolução financeira
                        </Label>
                        <Label muted style={{ fontSize: 13 }}>
                          Receitas e despesas · últimos 6 meses
                        </Label>
                      </View>
                      <MonthlyTrendChart items={history} hidden={hidden} />
                    </Card>
                  </View>
                  <View style={{ width: analyticsWidth }}>
                    <Card style={{ height: '100%' }}>
                      <View style={{ gap: 3 }}>
                        <Label style={{ fontWeight: '700', fontSize: 17 }}>Fluxo do mês</Label>
                        <Label muted style={{ fontSize: 13 }}>
                          {monthLabel(now.getFullYear(), now.getMonth() + 1)}
                        </Label>
                      </View>
                      <View style={{ gap: 15, paddingVertical: 4 }}>
                        <FlowMetric
                          label="Receitas"
                          amount={month?.totalIncome ?? 0}
                          max={Math.max(month?.totalIncome ?? 0, month?.totalExpense ?? 0, 1)}
                          color={colors.green}
                          hidden={hidden}
                        />
                        <FlowMetric
                          label="Despesas"
                          amount={month?.totalExpense ?? 0}
                          max={Math.max(month?.totalIncome ?? 0, month?.totalExpense ?? 0, 1)}
                          color={colors.danger}
                          hidden={hidden}
                        />
                      </View>
                      <View
                        style={{
                          borderTopWidth: 1,
                          borderColor: colors.line,
                          paddingTop: 12,
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}
                      >
                        <Label muted>Resultado</Label>
                        <Label
                          style={{
                            fontWeight: '700',
                            color: monthResult >= 0 ? colors.green : colors.danger,
                          }}
                        >
                          {money(monthResult)}
                        </Label>
                      </View>
                    </Card>
                  </View>
                  <View style={{ width: analyticsWidth }}>
                    <Card style={{ height: '100%' }}>
                      <View style={{ gap: 3 }}>
                        <Label style={{ fontWeight: '700', fontSize: 17 }}>Onde você gastou</Label>
                        <Label muted style={{ fontSize: 13 }}>
                          Distribuição por categoria · mês atual
                        </Label>
                      </View>
                      {month ? <CategoryDistribution report={month} hidden={hidden} /> : <Busy />}
                    </Card>
                  </View>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <View style={{ gap: 2 }}>
                    <Label style={{ fontWeight: '700', fontSize: 18 }}>Atividade recente</Label>
                    <Label muted style={{ fontSize: 13 }}>
                      Suas últimas movimentações
                    </Label>
                  </View>
                  <Label
                    onPress={() => router.push('/transactions')}
                    style={{ color: colors.accent, fontWeight: '700' }}
                  >
                    Ver todas →
                  </Label>
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    alignItems: 'flex-start',
                    gap: 12,
                  }}
                >
                  <View style={{ width: panelWidth }}>
                    <Card style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
                      {items.length ? (
                        items.map((item, index) => (
                          <Pressable
                            key={item.id}
                            onPress={() =>
                              router.push({
                                pathname: '/new-transaction',
                                params: { id: String(item.id) },
                              })
                            }
                            accessibilityRole="button"
                            style={({ pressed }) => ({
                              minHeight: 68,
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 12,
                              paddingHorizontal: 18,
                              borderBottomWidth: index < items.length - 1 ? 1 : 0,
                              borderColor: colors.line,
                              backgroundColor: pressed ? colors.soft : 'transparent',
                            })}
                          >
                            <View
                              style={{
                                width: 38,
                                height: 38,
                                borderRadius: 12,
                                backgroundColor:
                                  item.type === 'INCOME' ? colors.soft : colors.surface,
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderWidth: 1,
                                borderColor: colors.line,
                              }}
                            >
                              <Glyph
                                name={item.type === 'INCOME' ? 'income' : 'expense'}
                                size={18}
                                color={item.type === 'INCOME' ? colors.green : colors.danger}
                              />
                            </View>
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Label numberOfLines={1} style={{ fontWeight: '700' }}>
                                {item.description}
                              </Label>
                              <Label muted style={{ fontSize: 12 }}>
                                {item.category?.name ?? 'Sem categoria'} · {dateLabel(item.date)}
                              </Label>
                            </View>
                            <Label
                              style={{
                                color: item.type === 'INCOME' ? colors.green : colors.danger,
                                fontWeight: '700',
                              }}
                            >
                              {hidden
                                ? '••••••'
                                : `${item.type === 'INCOME' ? '+' : '−'}${currency(item.amount)}`}
                            </Label>
                          </Pressable>
                        ))
                      ) : (
                        <View style={{ padding: 24 }}>
                          <Label muted>
                            Suas movimentações aparecerão aqui após o primeiro registro.
                          </Label>
                        </View>
                      )}
                    </Card>
                  </View>
                  <View style={{ width: medium ? (wide ? '39.5%' : '100%') : '100%', gap: 12 }}>
                    {goals.length ? (
                      <Card>
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <Label style={{ fontWeight: '700', fontSize: 16 }}>
                            Metas financeiras
                          </Label>
                          <Label
                            onPress={() => router.push('/goals')}
                            style={{ color: colors.accent, fontWeight: '700' }}
                          >
                            Ver todas
                          </Label>
                        </View>
                        {goals.slice(0, 2).map((goal) => (
                          <View key={goal.id} style={{ gap: 6 }}>
                            <View
                              style={{
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                gap: 8,
                              }}
                            >
                              <Label style={{ flex: 1 }} numberOfLines={1}>
                                {goal.name}
                              </Label>
                              <Label muted>{hidden ? '••%' : `${goal.progressPercent}%`}</Label>
                            </View>
                            <Progress value={goal.progressPercent} color={colors.green} />
                            <Label muted style={{ fontSize: 12 }}>
                              {hidden
                                ? 'Valores ocultos'
                                : `${currency(goal.currentAmount)} de ${currency(goal.targetAmount)}`}
                            </Label>
                          </View>
                        ))}
                      </Card>
                    ) : null}
                    {budgets.length ? (
                      <Card>
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <Label style={{ fontWeight: '700', fontSize: 16 }}>
                            Orçamentos do mês
                          </Label>
                          <Label
                            onPress={() => router.push('/budgets')}
                            style={{ color: colors.accent, fontWeight: '700' }}
                          >
                            Ver todos
                          </Label>
                        </View>
                        {budgets.slice(0, 3).map((budget) => (
                          <View key={budget.id} style={{ gap: 6 }}>
                            <View
                              style={{
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                gap: 8,
                              }}
                            >
                              <Label style={{ flex: 1 }} numberOfLines={1}>
                                {budget.categoryName}
                              </Label>
                              <Label
                                style={{ color: budget.overLimit ? colors.danger : colors.text }}
                              >
                                {hidden ? '••%' : `${budget.percentUsed}%`}
                              </Label>
                            </View>
                            <Progress
                              value={budget.percentUsed}
                              color={
                                budget.overLimit
                                  ? colors.danger
                                  : budget.nearLimit
                                    ? colors.warning
                                    : colors.green
                              }
                            />
                            <Label muted style={{ fontSize: 12 }}>
                              {hidden
                                ? 'Valores ocultos'
                                : `${currency(budget.spentAmount)} de ${currency(budget.limitAmount)}`}
                            </Label>
                          </View>
                        ))}
                      </Card>
                    ) : null}
                    {!goals.length && !budgets.length ? (
                      <Card>
                        <Label muted>
                          Crie metas e orçamentos para organizar seus próximos passos.
                        </Label>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <View style={{ flex: 1 }}>
                            <Action title="Metas" secondary onPress={() => router.push('/goals')} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Action
                              title="Orçamentos"
                              secondary
                              onPress={() => router.push('/budgets')}
                            />
                          </View>
                        </View>
                      </Card>
                    ) : null}
                  </View>
                </View>
              </>
            ) : null}
          </ScrollView>
        </ResponsiveShell>
      </Screen>
    </ProtectedScreen>
  );
}

function FlowMetric({
  label,
  amount,
  max,
  color,
  hidden,
}: {
  label: string;
  amount: number;
  max: number;
  color: string;
  hidden: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 7 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Label muted>{label}</Label>
        <Label style={{ fontWeight: '700' }}>{hidden ? '••••••' : currency(amount)}</Label>
      </View>
      <View
        style={{ height: 9, borderRadius: 5, overflow: 'hidden', backgroundColor: colors.line }}
      >
        <View
          style={{
            width: `${hidden ? 50 : Math.max(amount > 0 ? 2 : 0, (amount / max) * 100)}%`,
            height: 9,
            borderRadius: 5,
            backgroundColor: hidden ? colors.muted : color,
          }}
        />
      </View>
    </View>
  );
}

function Progress({ value, color }: { value: number; color: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ height: 8, borderRadius: 5, backgroundColor: colors.line, overflow: 'hidden' }}>
      <View
        style={{
          width: `${Math.min(100, Math.max(0, value))}%`,
          height: 8,
          backgroundColor: color,
          borderRadius: 5,
        }}
      />
    </View>
  );
}
