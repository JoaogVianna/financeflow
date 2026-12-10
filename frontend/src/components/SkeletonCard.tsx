import { View } from 'react-native';
import { useTheme } from '../theme/theme';
import { Card } from './ui';

export function DashboardSkeleton() {
  const { colors } = useTheme();
  const bar = (width: `${number}%`, height = 14) => <View style={{ height, width, borderRadius: 7, backgroundColor: colors.line }} />;
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Carregando painel financeiro" style={{ gap: 14 }}>
      <Card style={{ minHeight: 138, justifyContent: 'space-between' }}>{bar('34%')} {bar('58%', 30)} {bar('46%', 10)}</Card>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1 }}>{bar('70%')} {bar('82%', 20)}</Card>
        <Card style={{ flex: 1 }}>{bar('70%')} {bar('82%', 20)}</Card>
      </View>
      <Card>{bar('45%')} {bar('100%', 52)} {bar('100%', 52)}</Card>
    </View>
  );
}
