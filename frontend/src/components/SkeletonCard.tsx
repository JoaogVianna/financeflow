import { useWindowDimensions, View } from 'react-native';
import { useTheme } from '../theme/theme';
import { Card } from './ui';

export function DashboardSkeleton() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const desktop = width >= 760;
  const bar = (width: `${number}%`, height = 14) => (
    <View style={{ height, width, borderRadius: 7, backgroundColor: colors.line }} />
  );
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando painel financeiro"
      style={{ gap: 14 }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {[0, 1, 2, 3].map((index) => (
          <Card
            key={index}
            style={{
              width: desktop ? '23.8%' : '47.5%',
              minHeight: 128,
              justifyContent: 'space-between',
            }}
          >
            {bar('58%')} {bar('78%', 26)} {bar('42%', 10)}
          </Card>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Card style={{ flex: 2, minWidth: 300, minHeight: 226, justifyContent: 'space-between' }}>
          {bar('36%')} {bar('100%', 120)} {bar('58%', 10)}
        </Card>
        <Card style={{ flex: 1, minWidth: 250, minHeight: 226, justifyContent: 'space-between' }}>
          {bar('52%')} {bar('82%', 70)} {bar('72%', 10)}
        </Card>
      </View>
      <Card>
        {bar('28%')} {bar('100%', 56)} {bar('100%', 56)}
      </Card>
    </View>
  );
}
