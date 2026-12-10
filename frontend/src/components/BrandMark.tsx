import { Text, View } from 'react-native';
import { useTheme } from '../theme/theme';

export function BrandMark({ size = 42 }: { size?: number }) {
  const { colors } = useTheme();
  const barWidth = Math.max(4, Math.round(size * 0.12));
  return (
    <View
      accessibilityLabel="FinanceFlow"
      style={{ width: size, height: size, borderRadius: size * 0.29, backgroundColor: colors.deep, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: size * 0.07 }}
    >
      {[0.3, 0.48, 0.68].map((height, index) => (
        <View key={height} style={{ width: barWidth, height: size * height, borderRadius: barWidth, backgroundColor: index === 2 ? '#FFFFFF' : '#A7F3D0', marginTop: size * (0.58 - height) }} />
      ))}
      <Text accessible={false} style={{ position: 'absolute', color: '#FFFFFF', fontSize: size * 0.22, fontWeight: '800', right: size * 0.08, top: size * 0.04 }}>↗</Text>
    </View>
  );
}

export function BrandWordmark({ compact = false }: { compact?: boolean }) {
  const { colors } = useTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <BrandMark size={compact ? 36 : 46} />
    <Text style={{ color: colors.text, fontSize: compact ? 19 : 22, fontWeight: '800', letterSpacing: -0.7 }}>Finance<Text style={{ color: colors.deep }}>Flow</Text></Text>
  </View>;
}
