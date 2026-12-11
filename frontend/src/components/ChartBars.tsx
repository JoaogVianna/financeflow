import { View } from 'react-native';
import { useTheme } from '../theme/theme';
import { currency } from '../utils/format';
import { Label } from './ui';

type ChartRow = {
  label: string;
  value: number;
  color: string;
};

export function ChartBars({
  income,
  expense,
  hidden = false,
}: {
  income: number;
  expense: number;
  hidden?: boolean;
}) {
  const { colors } = useTheme();
  const max = Math.max(income, expense, 1);
  const rows: ChartRow[] = [
    { label: 'Receitas', value: income, color: colors.green },
    { label: 'Despesas', value: expense, color: colors.danger },
  ];

  return (
    <View style={{ gap: 17 }}>
      {rows.map((row) => (
        <View key={row.label} style={{ gap: 7 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'baseline',
            }}
          >
            <Label muted style={{ fontWeight: '600' }}>
              {row.label}
            </Label>
            <Label style={{ fontWeight: '700' }}>{hidden ? '••••••' : currency(row.value)}</Label>
          </View>
          <View
            accessibilityLabel={`${row.label}: ${hidden ? 'valor oculto' : currency(row.value)}`}
            style={{
              height: 10,
              borderRadius: 6,
              backgroundColor: colors.line,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${row.value > 0 ? Math.max(2, (row.value / max) * 100) : 0}%`,
                height: 10,
                borderRadius: 6,
                backgroundColor: row.color,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}
