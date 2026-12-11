import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { ResponsiveShell } from '../components/ResponsiveShell';
import { ProtectedScreen } from '../components/ProtectedScreen';
import { TransactionRow } from '../components/TransactionRow';
import { Action, Busy, Card, Field, Label, PageHeading, Screen } from '../components/ui';
import { useTheme } from '../theme/theme';
import { api } from '../services/api';
import type { Category, Page, Transaction, TransactionType } from '../types/api';
import { localDateInput } from '../utils/format';

type Period = 'all' | 'month' | 'custom';
export default function Transactions() {
  const { colors } = useTheme();
  const requestId = useRef(0);
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<Transaction> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [period, setPeriod] = useState<Period>('all');
  const [kind, setKind] = useState<TransactionType | undefined>();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [busy, setBusy] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const { width } = useWindowDimensions();
  const desktop = width >= 760;
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);
  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setError('');
    const min = minAmount.trim() ? Number(minAmount.replace(',', '.')) : undefined;
    const max = maxAmount.trim() ? Number(maxAmount.replace(',', '.')) : undefined;
    if (
      (min !== undefined && !Number.isFinite(min)) ||
      (max !== undefined && !Number.isFinite(max)) ||
      (min !== undefined && max !== undefined && min > max)
    ) {
      setError('Confira os valores mínimo e máximo.');
      setBusy(false);
      setRefreshing(false);
      return;
    }
    let bounds: { startDate?: string; endDate?: string } = {};
    if (period === 'month') {
      const now = new Date();
      bounds = {
        startDate: localDateInput(new Date(now.getFullYear(), now.getMonth(), 1)),
        endDate: localDateInput(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
      };
    } else if (period === 'custom') {
      bounds = { startDate: startDate || undefined, endDate: endDate || undefined };
    }
    setBusy(true);
    try {
      const result = await api.transactions(page, 20, {
        categoryId,
        q: search || undefined,
        type: kind,
        minAmount: min,
        maxAmount: max,
        ...bounds,
      });
      if (currentRequest === requestId.current) setData(result);
    } catch (e) {
      if (currentRequest === requestId.current)
        setError(e instanceof Error ? e.message : 'Falha ao carregar movimentações.');
    } finally {
      if (currentRequest === requestId.current) {
        setBusy(false);
        setRefreshing(false);
      }
    }
  }, [page, categoryId, period, kind, search, startDate, endDate, minAmount, maxAmount]);
  const loadCategories = useCallback(async () => {
    try {
      setCategories(await api.categories());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao carregar categorias.');
    }
  }, []);
  useEffect(() => {
    const task = setTimeout(() => {
      void loadCategories();
    }, 0);
    return () => clearTimeout(task);
  }, [loadCategories]);
  useEffect(() => {
    const task = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(task);
  }, [load]);
  const chip = (label: string, active: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
    >
      <Card
        style={{
          paddingVertical: 9,
          paddingHorizontal: 13,
          backgroundColor: active ? colors.soft : colors.surface,
          borderColor: active ? colors.green : colors.line,
        }}
      >
        <Label style={{ color: active ? colors.deep : colors.text }}>{label}</Label>
      </Card>
    </Pressable>
  );
  return (
    <ProtectedScreen>
      <Screen style={{ paddingHorizontal: 0, paddingTop: 0 }}>
        <ResponsiveShell>
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: desktop ? 34 : 20,
              paddingTop: 28,
              gap: 17,
              paddingBottom: 32,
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
              eyebrow="FINANÇAS"
              title="Movimentações"
              subtitle="Busque, filtre e organize seus registros"
            >
              {desktop ? (
                <View style={{ minWidth: 190 }}>
                  <Action
                    title="+ Nova movimentação"
                    onPress={() => router.push('/new-transaction')}
                  />
                </View>
              ) : null}
            </PageHeading>
            {!desktop ? (
              <Action title="+ Nova movimentação" onPress={() => router.push('/new-transaction')} />
            ) : null}
            <Field
              label="Buscar movimentações"
              leadingIcon="search"
              value={query}
              onChangeText={(value) => {
                setQuery(value);
                setPage(0);
              }}
              placeholder="Descrição ou categoria"
              returnKeyType="search"
              accessibilityLabel="Buscar movimentações no servidor"
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {chip('Todos os tipos', !kind, () => {
                setKind(undefined);
                setPage(0);
              })}
              {chip('Receitas', kind === 'INCOME', () => {
                setKind('INCOME');
                setPage(0);
              })}
              {chip('Despesas', kind === 'EXPENSE', () => {
                setKind('EXPENSE');
                setPage(0);
              })}
            </ScrollView>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {chip('Todo período', period === 'all', () => {
                setPeriod('all');
                setPage(0);
              })}
              {chip('Este mês', period === 'month', () => {
                setPeriod('month');
                setPage(0);
              })}
              {chip('Intervalo', period === 'custom', () => {
                setPeriod('custom');
                setPage(0);
              })}
              {categories.map((cat) =>
                chip(cat.name, categoryId === cat.id, () => {
                  setCategoryId(categoryId === cat.id ? undefined : cat.id);
                  setPage(0);
                }),
              )}
            </ScrollView>
            {period === 'custom' ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="De · AAAA-MM-DD"
                  placeholderTextColor={colors.muted}
                  style={{
                    flex: 1,
                    height: 44,
                    borderWidth: 1,
                    borderColor: colors.line,
                    borderRadius: 12,
                    paddingHorizontal: 10,
                    color: colors.text,
                    backgroundColor: colors.surface,
                  }}
                />
                <TextInput
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="Até · AAAA-MM-DD"
                  placeholderTextColor={colors.muted}
                  style={{
                    flex: 1,
                    height: 44,
                    borderWidth: 1,
                    borderColor: colors.line,
                    borderRadius: 12,
                    paddingHorizontal: 10,
                    color: colors.text,
                    backgroundColor: colors.surface,
                  }}
                />
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={minAmount}
                onChangeText={setMinAmount}
                placeholder="Valor mínimo"
                keyboardType="decimal-pad"
                placeholderTextColor={colors.muted}
                style={{
                  flex: 1,
                  height: 44,
                  borderWidth: 1,
                  borderColor: colors.line,
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  color: colors.text,
                  backgroundColor: colors.surface,
                }}
              />
              <TextInput
                value={maxAmount}
                onChangeText={setMaxAmount}
                placeholder="Valor máximo"
                keyboardType="decimal-pad"
                placeholderTextColor={colors.muted}
                style={{
                  flex: 1,
                  height: 44,
                  borderWidth: 1,
                  borderColor: colors.line,
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  color: colors.text,
                  backgroundColor: colors.surface,
                }}
              />
            </View>
            {error ? (
              <Card>
                <Label style={{ color: colors.danger }}>{error}</Label>
                <Action title="Tentar novamente" secondary onPress={() => void load()} />
              </Card>
            ) : null}
            {busy ? (
              <Busy />
            ) : data?.content.length ? (
              <Card style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
                {desktop ? (
                  <View
                    style={{
                      minHeight: 42,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 14,
                      paddingHorizontal: 16,
                      borderBottomWidth: 1,
                      borderColor: colors.line,
                      backgroundColor: colors.surface,
                    }}
                  >
                    <View style={{ width: 40 }} />
                    <Label
                      muted
                      style={{
                        flex: 2,
                        fontSize: 12,
                        fontWeight: '700',
                        textTransform: 'uppercase',
                      }}
                    >
                      Descrição · categoria
                    </Label>
                    <Label
                      muted
                      style={{
                        flex: 1,
                        fontSize: 12,
                        fontWeight: '700',
                        textTransform: 'uppercase',
                      }}
                    >
                      Data
                    </Label>
                    <Label
                      muted
                      style={{
                        minWidth: 132,
                        textAlign: 'right',
                        fontSize: 12,
                        fontWeight: '700',
                        textTransform: 'uppercase',
                      }}
                    >
                      Valor
                    </Label>
                  </View>
                ) : null}
                {data.content.map((item) => (
                  <TransactionRow
                    key={item.id}
                    item={item}
                    onPress={() =>
                      router.push({ pathname: '/new-transaction', params: { id: String(item.id) } })
                    }
                  />
                ))}
              </Card>
            ) : (
              <Card style={{ alignItems: 'center', paddingVertical: 34 }}>
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 17,
                    backgroundColor: colors.soft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Label style={{ color: colors.accent, fontSize: 22 }}>⇄</Label>
                </View>
                <Label style={{ fontWeight: '700' }}>Nada por aqui ainda</Label>
                <Label muted style={{ textAlign: 'center' }}>
                  {search
                    ? 'Nenhum resultado encontrado para esta busca.'
                    : 'Nenhuma movimentação neste filtro.'}
                </Label>
              </Card>
            )}
            {data && data.totalPages > 1 ? (
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Action
                  title="Anterior"
                  secondary
                  disabled={data.first}
                  onPress={() => {
                    setPage(Math.max(0, page - 1));
                    setBusy(true);
                  }}
                />
                <Label muted>
                  Página {data.page + 1} de {data.totalPages}
                </Label>
                <Action
                  title="Próxima"
                  secondary
                  disabled={data.last}
                  onPress={() => {
                    setPage(page + 1);
                    setBusy(true);
                  }}
                />
              </View>
            ) : null}
          </ScrollView>
        </ResponsiveShell>
      </Screen>
    </ProtectedScreen>
  );
}
