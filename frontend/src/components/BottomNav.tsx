import { router, usePathname } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/theme';
import { Glyph, Label, type GlyphName } from './ui';

const destinations: { path: string; title: string; icon: GlyphName }[] = [
  { path: '/home', title: 'Início', icon: 'home' },
  { path: '/transactions', title: 'Movimentos', icon: 'transactions' },
  { path: '/reports', title: 'Relatórios', icon: 'reports' },
  { path: '/profile', title: 'Perfil', icon: 'profile' },
];

export function BottomNav() {
  const current = usePathname();
  const { colors } = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingTop: 9,
        paddingBottom: 9,
        borderTopWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.surface,
      }}
    >
      {destinations.slice(0, 2).map((item) => (
        <NavItem key={item.path} {...item} current={current} />
      ))}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Adicionar movimentação"
        onPress={() => router.push('/new-transaction')}
        style={({ pressed }) => ({
          width: 50,
          height: 50,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.green,
          opacity: pressed ? 0.82 : 1,
          marginTop: -17,
        })}
      >
        <Glyph name="plus" size={25} color={colors.green === '#047857' ? '#FFFFFF' : '#07120D'} />
      </Pressable>

      {destinations.slice(2).map((item) => (
        <NavItem key={item.path} {...item} current={current} />
      ))}
    </View>
  );
}

function NavItem({
  path,
  title,
  icon,
  current,
}: {
  path: string;
  title: string;
  icon: GlyphName;
  current: string;
}) {
  const { colors } = useTheme();
  const active = current === path;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={() => router.replace(path)}
      style={({ pressed }) => ({
        minWidth: 64,
        alignItems: 'center',
        gap: 1,
        paddingHorizontal: 4,
        paddingVertical: 2,
        opacity: pressed ? 0.65 : 1,
      })}
    >
      <Glyph name={icon} size={20} color={active ? colors.accent : colors.muted} />
      <Label
        style={{
          color: active ? colors.accent : colors.muted,
          fontSize: 11,
          lineHeight: 17,
          fontWeight: active ? '700' : '500',
        }}
      >
        {title}
      </Label>
    </Pressable>
  );
}
