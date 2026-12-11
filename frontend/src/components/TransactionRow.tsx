import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import type { Transaction } from '../types/api';
import { currency, dateLabel } from '../utils/format';
import { useTheme } from '../theme/theme';
import { Card, Glyph, Label } from './ui';

type TransactionRowProps = {
  item: Transaction;
  onPress?: () => void;
  hidden?: boolean;
};

export function TransactionRow({ item, onPress, hidden = false }: TransactionRowProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 760;
  const income = item.type === 'INCOME';
  const amount = hidden ? '••••••' : `${income ? '+' : '−'}${currency(item.amount)}`;

  const icon = (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: 13,
        backgroundColor: income ? colors.soft : colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.line,
      }}
    >
      <Glyph
        name={income ? 'income' : 'expense'}
        size={18}
        color={income ? colors.green : colors.danger}
      />
    </View>
  );

  if (desktop) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        style={({ pressed }) => ({
          minHeight: 68,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          borderBottomWidth: 1,
          borderColor: colors.line,
          paddingHorizontal: 16,
          backgroundColor: pressed ? colors.soft : 'transparent',
        })}
      >
        {icon}
        <View style={{ flex: 2, minWidth: 0 }}>
          <Label numberOfLines={1} style={{ fontWeight: '700' }}>
            {item.description}
          </Label>
          <Label muted style={{ fontSize: 13 }}>
            {item.category?.name ?? 'Sem categoria'}
          </Label>
        </View>
        <Label muted style={{ flex: 1, fontSize: 13 }}>
          {dateLabel(item.date)}
        </Label>
        <Label
          style={{
            minWidth: 132,
            textAlign: 'right',
            color: income ? colors.green : colors.danger,
            fontWeight: '700',
          }}
        >
          {amount}
        </Label>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={onPress} accessibilityRole={onPress ? 'button' : undefined}>
      <Card style={{ padding: 15 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {icon}
          <View style={{ flex: 1 }}>
            <Label style={{ fontWeight: '700' }}>{item.description}</Label>
            <Label muted style={{ fontSize: 12, marginTop: 2 }}>
              {item.category?.name ?? 'Sem categoria'} · {dateLabel(item.date)}
            </Label>
          </View>
          <Label
            accessibilityLabel={hidden ? 'Valor oculto' : undefined}
            style={{ fontWeight: '800', color: income ? colors.green : colors.danger }}
          >
            {amount}
          </Label>
        </View>
      </Card>
    </Pressable>
  );
}
