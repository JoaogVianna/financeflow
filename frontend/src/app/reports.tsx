import { useEffect, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { ResponsiveShell } from '../components/ResponsiveShell';
import { CategoryDistribution, MonthlyTrendChart } from '../components/DashboardCharts';
import { ChartBars } from '../components/ChartBars';
import { ProtectedScreen } from '../components/ProtectedScreen';
import { Action, Busy, Card, Field, Label, PageHeading, Screen } from '../components/ui';
import { useTheme } from '../theme/theme';
import { api } from '../services/api';
import type { MonthSummary, MonthlyReport, PeriodReport } from '../types/api';
import { currency, localDateInput, monthLabel } from '../utils/format';
import { isIsoDate } from '../utils/validation';

export default function Reports() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const desktop = width >= 760;
  const cardWidth = width >= 1280 ? '32%' : desktop ? '48.5%' : '100%';
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [custom, setCustom] = useState(false);
  const initialStart = localDateInput(new Date(now.getFullYear(), now.getMonth(), 1));
  const initialEnd = localDateInput();
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [appliedRange, setAppliedRange] = useState({
    startDate: initialStart,
    endDate: initialEnd,
  });
  const [data, setData] = useState<MonthlyReport | PeriodReport | null>(null);
  const [history, setHistory] = useState<MonthSummary[]>([]);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      setBusy(true);
      setError('');
      const historyEnd = `${year}-${String(month).padStart(2, '0')}`;
      const date = new Date(year, month - 1 - 5, 1);
      const historyStart = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const reportPromise = custom
        ? api.reportPeriod(appliedRange.startDate, appliedRange.endDate)
        : api.report(year, month);
      void Promise.all([
        reportPromise,
        custom
          ? Promise.resolve([] as MonthSummary[])
          : api.reportHistory(historyStart, historyEnd),
      ])
        .then(([report, months]) => {
          if (current) {
            setData(report);
            setHistory(months);
          }
        })
        .catch((e) => {
          if (current)
            setError(e instanceof Error ? e.message : 'Não foi possível carregar o relatório.');
        })
        .finally(() => {
          if (current) setBusy(false);
        });
    }, 0);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [year, month, custom, appliedRange, retry]);

  const move = (delta: number) => {
    const date = new Date(year, month - 1 + delta, 1);
    setYear(date.getFullYear());
    setMonth(date.getMonth() + 1);
  };
  const currentMonth = history[history.length - 1];
  const previousMonth = history[history.length - 2];
  const expenseChange =
    previousMonth && previousMonth.expense > 0
      ? (((currentMonth?.expense ?? 0) - previousMonth.expense) / previousMonth.expense) * 100
      : null;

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
          >
            <PageHeading
              eyebrow="ANÁLISE"
              title="Relatórios"
              subtitle="Entenda como seu dinheiro se movimenta."
            />
            <View style={{ flexDirection: 'row', gap: 8, maxWidth: 420 }}>
              <View style={{ flex: 1 }}>
                <Action title="Por mês" secondary={!custom} onPress={() => setCustom(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Action title="Intervalo" secondary={custom} onPress={() => setCustom(true)} />
              </View>
            </View>
            {custom ? (
              <Card>
                <Label style={{ fontWeight: '700', fontSize: 16 }}>Período personalizado</Label>
                <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Field
                      label="Data inicial"
                      value={startDate}
                      onChangeText={setStartDate}
                      placeholder="AAAA-MM-DD"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field
                      label="Data final"
                      value={endDate}
                      onChangeText={setEndDate}
                      placeholder="AAAA-MM-DD"
                    />
                  </View>
                </View>
                <View style={{ maxWidth: 280 }}>
                  <Action
                    title="Aplicar período"
                    secondary
                    onPress={() => {
                      if (!isIsoDate(startDate) || !isIsoDate(endDate) || startDate > endDate) {
                        setError('Informe um intervalo de datas válido.');
                        return;
                      }
                      setAppliedRange({ startDate, endDate });
                    }}
                  />
                </View>
              </Card>
            ) : (
              <Card
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  maxWidth: 420,
                }}
              >
                <Pressable
                  onPress={() => move(-1)}
                  accessibilityRole="button"
                  accessibilityLabel="Mês anterior"
                >
                  <Label style={{ fontSize: 24, color: colors.accent }}>‹</Label>
                </Pressable>
                <Label style={{ fontWeight: '700' }}>{monthLabel(year, month)}</Label>
                <Pressable
                  onPress={() => move(1)}
                  accessibilityRole="button"
                  accessibilityLabel="Próximo mês"
                >
                  <Label style={{ fontSize: 24, color: colors.accent }}>›</Label>
                </Pressable>
              </Card>
            )}
            {error ? (
              <Card>
                <Label style={{ color: colors.danger }}>{error}</Label>
                <Action
                  title="Tentar novamente"
                  secondary
                  onPress={() => setRetry((value) => value + 1)}
                />
              </Card>
            ) : null}
            {busy ? (
              <Busy />
            ) : data ? (
              <>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  <SummaryCard title="Receitas" value={data.totalIncome} color={colors.green} />
                  <SummaryCard title="Despesas" value={data.totalExpense} color={colors.danger} />
                  <SummaryCard
                    title="Resultado"
                    value={data.balance}
                    color={data.balance >= 0 ? colors.green : colors.danger}
                  />
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  <View style={{ width: cardWidth }}>
                    <Card style={{ height: '100%' }}>
                      <Label style={{ fontWeight: '700', fontSize: 17 }}>Receitas e despesas</Label>
                      <ChartBars income={data.totalIncome} expense={data.totalExpense} />
                    </Card>
                  </View>
                  <View style={{ width: cardWidth }}>
                    <Card style={{ height: '100%' }}>
                      <Label style={{ fontWeight: '700', fontSize: 17 }}>
                        Distribuição por categoria
                      </Label>
                      <CategoryDistribution report={data} />
                    </Card>
                  </View>
                  {!custom && history.length ? (
                    <View style={{ width: cardWidth }}>
                      <Card style={{ height: '100%' }}>
                        <View style={{ gap: 3 }}>
                          <Label style={{ fontWeight: '700', fontSize: 17 }}>Evolução mensal</Label>
                          <Label muted style={{ fontSize: 13 }}>
                            Receitas e despesas nos últimos meses
                          </Label>
                        </View>
                        <MonthlyTrendChart items={history} />
                      </Card>
                    </View>
                  ) : null}
                </View>
                {!custom && expenseChange !== null ? (
                  <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 14,
                        backgroundColor: expenseChange > 0 ? '#FEECEC' : colors.soft,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Label
                        style={{
                          color: expenseChange > 0 ? colors.danger : colors.green,
                          fontSize: 20,
                        }}
                      >
                        {expenseChange > 0 ? '↑' : '↓'}
                      </Label>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Label style={{ fontWeight: '700' }}>Comparação com o mês anterior</Label>
                      <Label muted>
                        Despesas {expenseChange > 0 ? 'aumentaram' : 'diminuíram'}{' '}
                        {Math.abs(expenseChange).toFixed(1)}%.
                      </Label>
                    </View>
                  </Card>
                ) : null}
              </>
            ) : null}
          </ScrollView>
        </ResponsiveShell>
      </Screen>
    </ProtectedScreen>
  );
}

function SummaryCard({ title, value, color }: { title: string; value: number; color: string }) {
  const { colors } = useTheme();
  return (
    <Card style={{ flex: 1, minWidth: 190, padding: 18, gap: 5 }}>
      <Label muted>{title}</Label>
      <Label style={{ color, fontSize: 24, lineHeight: 32, fontWeight: '800' }}>
        {currency(value)}
      </Label>
      <View
        style={{
          height: 3,
          width: 32,
          borderRadius: 2,
          backgroundColor: colors.line,
          marginTop: 4,
        }}
      />
    </Card>
  );
}
