import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { MonthSummary, MonthlyReport, PeriodReport } from '../types/api';
import { currency, monthLabel } from '../utils/format';
import { useTheme } from '../theme/theme';
import { Card, Label } from './ui';

export function MonthlyTrendChart({
  items,
  hidden = false,
}: {
  items: MonthSummary[];
  hidden?: boolean;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(Math.max(items.length - 1, 0));
  const chartHeight = 152;
  const points = useMemo(() => {
    const plotWidth = Math.max(width - 28, 0);
    const max = Math.max(1, ...items.flatMap((item) => [item.income, item.expense]));
    const y = (value: number) =>
      hidden ? chartHeight / 2 : 12 + (1 - value / max) * (chartHeight - 26);
    return items.map((item, index) => ({
      x: items.length < 2 ? plotWidth / 2 : 10 + (index * (plotWidth - 20)) / (items.length - 1),
      incomeY: y(item.income),
      expenseY: y(item.expense),
      item,
    }));
  }, [hidden, items, width]);
  const current = points[Math.min(selected, Math.max(points.length - 1, 0))];
  const line = (x1: number, y1: number, x2: number, y2: number, color: string, key: string) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return (
      <View
        key={key}
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: (x1 + x2 - Math.hypot(dx, dy)) / 2,
          top: (y1 + y2) / 2 - 1,
          width: Math.hypot(dx, dy),
          height: 2,
          borderRadius: 2,
          backgroundColor: color,
          transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
        }}
      />
    );
  };
  return (
    <View style={{ gap: 12 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <View style={{ flexDirection: 'row', gap: 14 }}>
          <Legend color={colors.green} label="Receitas" />
          <Legend color={colors.danger} label="Despesas" />
        </View>
        {current ? (
          <Label muted style={{ fontSize: 12 }}>
            {current.item.month}
          </Label>
        ) : null}
      </View>
      {current ? (
        <View style={{ flexDirection: 'row', gap: 18 }}>
          <View>
            <Label muted style={{ fontSize: 12 }}>
              Receitas
            </Label>
            <Label style={{ color: colors.green, fontWeight: '700' }}>
              {hidden ? '••••••' : currency(current.item.income)}
            </Label>
          </View>
          <View>
            <Label muted style={{ fontSize: 12 }}>
              Despesas
            </Label>
            <Label style={{ color: colors.danger, fontWeight: '700' }}>
              {hidden ? '••••••' : currency(current.item.expense)}
            </Label>
          </View>
        </View>
      ) : null}
      {items.length ? (
        <View
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={{ height: chartHeight, position: 'relative', marginTop: 2 }}
        >
          {[0, 1, 2].map((row) => (
            <View
              key={row}
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 12 + (row * (chartHeight - 32)) / 2,
                left: 0,
                right: 0,
                borderTopWidth: 1,
                borderStyle: 'dashed',
                borderColor: colors.line,
              }}
            />
          ))}
          {points.slice(0, -1).map((point, index) => (
            <View key={`segments-${index}`}>
              {line(
                point.x,
                point.incomeY,
                points[index + 1].x,
                points[index + 1].incomeY,
                colors.green,
                `income-${index}`,
              )}
              {line(
                point.x,
                point.expenseY,
                points[index + 1].x,
                points[index + 1].expenseY,
                colors.danger,
                `expense-${index}`,
              )}
            </View>
          ))}
          {points.map((point, index) => (
            <View key={point.item.month}>
              {[
                { y: point.incomeY, color: colors.green, type: 'receitas' },
                { y: point.expenseY, color: colors.danger, type: 'despesas' },
              ].map((dot) => (
                <View
                  key={dot.type}
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: point.x - 4,
                    top: dot.y - 4,
                    width: 8,
                    height: 8,
                    borderRadius: 5,
                    backgroundColor: dot.color,
                    borderWidth: 2,
                    borderColor: colors.card,
                  }}
                />
              ))}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Selecionar ${monthLabel(Number(point.item.month.slice(0, 4)), Number(point.item.month.slice(5, 7)))}`}
                accessibilityState={{ selected: selected === index }}
                onPress={() => setSelected(index)}
                style={{
                  position: 'absolute',
                  left: point.x - 15,
                  top: 0,
                  width: 30,
                  height: chartHeight - 20,
                }}
              />
            </View>
          ))}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              flexDirection: 'row',
              justifyContent: 'space-between',
            }}
          >
            {points
              .filter(
                (_, index) =>
                  index === 0 ||
                  index === points.length - 1 ||
                  points.length < 5 ||
                  index % 2 === 0,
              )
              .map((point) => (
                <Label key={point.item.month} muted style={{ fontSize: 11 }}>
                  {monthLabel(
                    Number(point.item.month.slice(0, 4)),
                    Number(point.item.month.slice(5, 7)),
                  ).slice(0, 3)}
                </Label>
              ))}
          </View>
        </View>
      ) : (
        <EmptyChart message="Ainda não há movimentações suficientes para mostrar a evolução." />
      )}
    </View>
  );
}

export function CategoryDistribution({
  report,
  hidden = false,
}: {
  report: Pick<MonthlyReport | PeriodReport, 'categories'>;
  hidden?: boolean;
}) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<number | null>(null);
  const expenses = report.categories
    .filter((item) => item.expense > 0)
    .sort((a, b) => b.expense - a.expense)
    .slice(0, 5);
  const total = expenses.reduce((sum, item) => sum + item.expense, 0);
  const palette = [colors.green, colors.accent, colors.warning, colors.danger, '#818CF8'];
  if (!expenses.length) return <EmptyChart message="Sem despesas neste período." />;
  return (
    <View style={{ gap: 13 }}>
      <View
        accessibilityLabel="Distribuição de despesas por categoria"
        style={{
          height: 18,
          flexDirection: 'row',
          borderRadius: 8,
          overflow: 'hidden',
          backgroundColor: colors.line,
        }}
      >
        {expenses.map((item, index) => (
          <Pressable
            key={item.categoryId}
            accessibilityRole="button"
            accessibilityLabel={`${item.categoryName}: ${hidden ? 'valor oculto' : currency(item.expense)}`}
            onPress={() => setSelected(index)}
            style={{
              width: `${hidden ? 100 / expenses.length : (item.expense / total) * 100}%`,
              height: 18,
              backgroundColor: palette[index],
              opacity: selected === null || selected === index ? 1 : 0.45,
            }}
          />
        ))}
      </View>
      {expenses.map((item, index) => (
        <Pressable
          key={item.categoryId}
          accessibilityRole="button"
          accessibilityState={{ selected: selected === index }}
          onPress={() => setSelected(index)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 9,
            paddingVertical: 3,
            paddingHorizontal: 5,
            borderRadius: 7,
            backgroundColor: selected === index ? colors.soft : 'transparent',
          }}
        >
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: palette[index] }} />
          <Label style={{ flex: 1 }} numberOfLines={1}>
            {item.categoryName}
          </Label>
          <Label muted style={{ fontSize: 13 }}>
            {hidden ? '••%' : `${((item.expense / total) * 100).toFixed(0)}%`}
          </Label>
          <Label style={{ minWidth: 94, textAlign: 'right', fontWeight: '700' }}>
            {hidden ? '••••••' : currency(item.expense)}
          </Label>
        </Pressable>
      ))}
    </View>
  );
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
  hidden = false,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: 'wallet' | 'income' | 'expense' | 'trend';
  color: string;
  hidden?: boolean;
}) {
  const { colors } = useTheme();
  const symbols = { wallet: '▱', income: '↙', expense: '↗', trend: '⌁' };
  return (
    <Card style={{ flex: 1, minWidth: 190, padding: 18, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Label muted style={{ fontWeight: '600' }}>
          {title}
        </Label>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 11,
            backgroundColor: colors.soft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Label style={{ color, fontSize: 19, fontWeight: '700' }}>{symbols[icon]}</Label>
        </View>
      </View>
      <Label
        style={{ color, fontSize: 25, lineHeight: 31, fontWeight: '800', letterSpacing: -0.6 }}
      >
        {hidden ? '••••••' : currency(value)}
      </Label>
      <Label muted style={{ fontSize: 12 }}>
        {subtitle}
      </Label>
    </Card>
  );
}

export function EmptyChart({ message }: { message: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        minHeight: 92,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 13,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.line,
        padding: 16,
      }}
    >
      <Label muted style={{ textAlign: 'center' }}>
        {message}
      </Label>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Label muted style={{ fontSize: 12 }}>
        {label}
      </Label>
    </View>
  );
}
