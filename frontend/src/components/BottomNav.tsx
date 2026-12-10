import { router, usePathname } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/theme';
import { Label } from './ui';

const destinations = [
  { path: '/home', title: 'Início', icon: '⌂' },
  { path: '/transactions', title: 'Movimentos', icon: '⇄' },
  { path: '/reports', title: 'Relatórios', icon: '▥' },
  { path: '/profile', title: 'Perfil', icon: '◉' },
] as const;

export function BottomNav() {
  const current = usePathname();
  const { colors } = useTheme();
  return <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingTop: 8, paddingBottom: 8, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
    {destinations.map(item => {
      const active = current === item.path;
      return <Pressable key={item.path} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => router.replace(item.path)} style={{ minWidth: 60, alignItems: 'center', gap: 3, padding: 4 }}>
        <Label style={{ color: active ? colors.deep : colors.muted, fontSize: 20, fontWeight: '700' }}>{item.icon}</Label>
        <Label style={{ color: active ? colors.deep : colors.muted, fontSize: 10, fontWeight: active ? '700' : '500' }}>{item.title}</Label>
      </Pressable>;
    })}
    <Pressable accessibilityRole="button" accessibilityLabel="Adicionar movimentação" onPress={() => router.push('/new-transaction')} style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.deep, opacity: pressed ? 0.82 : 1, marginTop: -18 })}>
      <Label style={{ color: '#FFFFFF', fontSize: 28, lineHeight: 32, fontWeight: '400' }}>＋</Label>
    </Pressable>
  </View>;
}
