import { router, usePathname } from 'expo-router';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { useState, type ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../theme/theme';
import { BottomNav } from './BottomNav';
import { Action, Glyph, type GlyphName, Label } from './ui';
import { BrandMark, BrandWordmark } from './BrandMark';

const links: { path: string; title: string; icon: GlyphName; section: 'Resumo' | 'Organizar' }[] = [
  { path: '/home', title: 'Visão geral', icon: 'home', section: 'Resumo' },
  { path: '/transactions', title: 'Movimentações', icon: 'transactions', section: 'Resumo' },
  { path: '/reports', title: 'Relatórios', icon: 'reports', section: 'Resumo' },
  { path: '/goals', title: 'Metas', icon: 'goals', section: 'Organizar' },
  { path: '/budgets', title: 'Orçamentos', icon: 'budgets', section: 'Organizar' },
  { path: '/categories', title: 'Categorias', icon: 'categories', section: 'Organizar' },
];

export function ResponsiveShell({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 900;
  const [collapsed, setCollapsed] = useState(false);
  const { colors } = useTheme();
  const { user } = useAuth();
  const active = usePathname();

  if (!desktop)
    return (
      <View style={{ flex: 1 }}>
        {children}
        <BottomNav />
      </View>
    );

  const sideWidth = collapsed ? 82 : 244;
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bg }}>
      <View
        style={{
          width: sideWidth,
          paddingHorizontal: collapsed ? 13 : 18,
          paddingVertical: 22,
          backgroundColor: colors.surface,
          borderRightWidth: 1,
          borderColor: colors.line,
          gap: 24,
        }}
      >
        <View
          style={{
            minHeight: 46,
            justifyContent: 'center',
            alignItems: collapsed ? 'center' : 'flex-start',
          }}
        >
          {collapsed ? <BrandMark size={40} /> : <BrandWordmark compact />}
        </View>
        {collapsed ? (
          <Pressable
            onPress={() => router.push('/new-transaction')}
            accessibilityRole="button"
            accessibilityLabel="Nova movimentação"
            style={{
              height: 48,
              borderRadius: 14,
              backgroundColor: colors.green,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Glyph
              name="plus"
              size={23}
              color={colors.green === '#047857' ? '#FFFFFF' : '#07120D'}
            />
          </Pressable>
        ) : (
          <Action title="+  Nova movimentação" onPress={() => router.push('/new-transaction')} />
        )}
        <View style={{ gap: 16 }}>
          {(['Resumo', 'Organizar'] as const).map((section) => (
            <View key={section} style={{ gap: 5 }}>
              {!collapsed ? (
                <Label
                  muted
                  style={{
                    paddingHorizontal: 11,
                    fontSize: 11,
                    fontWeight: '700',
                    letterSpacing: 1,
                    textTransform: 'uppercase',
                  }}
                >
                  {section}
                </Label>
              ) : null}
              {links
                .filter((link) => link.section === section)
                .map((link) => {
                  const selected = active === link.path;
                  return (
                    <Pressable
                      key={link.path}
                      accessibilityRole="link"
                      accessibilityLabel={link.title}
                      accessibilityState={{ selected }}
                      onPress={() => router.replace(link.path)}
                      style={({ pressed }) => ({
                        minHeight: 44,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: collapsed ? 'center' : 'flex-start',
                        gap: 13,
                        paddingHorizontal: 12,
                        borderRadius: 11,
                        borderLeftWidth: selected ? 3 : 3,
                        borderLeftColor: selected ? colors.green : 'transparent',
                        backgroundColor: selected ? colors.soft : 'transparent',
                        opacity: pressed ? 0.75 : 1,
                      })}
                    >
                      <Glyph
                        name={link.icon}
                        size={19}
                        color={selected ? colors.accent : colors.muted}
                      />
                      {!collapsed ? (
                        <Label
                          style={{
                            fontWeight: selected ? '750' : '600',
                            color: selected ? colors.accent : colors.text,
                          }}
                        >
                          {link.title}
                        </Label>
                      ) : null}
                    </Pressable>
                  );
                })}
            </View>
          ))}
        </View>
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={() => setCollapsed((value) => !value)}
          accessibilityRole="button"
          accessibilityLabel={collapsed ? 'Expandir menu' : 'Recolher menu'}
          style={{
            minHeight: 40,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            gap: 10,
            paddingHorizontal: 12,
          }}
        >
          <Glyph name="arrow" size={16} color={colors.muted} />
          {!collapsed ? (
            <Label muted style={{ fontSize: 13 }}>
              Recolher menu
            </Label>
          ) : null}
        </Pressable>
        <Pressable
          onPress={() => router.replace('/profile')}
          accessibilityRole="link"
          style={{
            minHeight: 64,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            borderTopWidth: 1,
            borderColor: colors.line,
            paddingTop: 14,
            justifyContent: collapsed ? 'center' : 'flex-start',
          }}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 13,
              backgroundColor: colors.soft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Label style={{ color: colors.accent, fontWeight: '800' }}>
              {user?.name?.charAt(0).toLocaleUpperCase() ?? 'F'}
            </Label>
          </View>
          {!collapsed ? (
            <View style={{ flex: 1, minWidth: 0 }}>
              <Label style={{ fontWeight: '700' }} numberOfLines={1}>
                {user?.name ?? 'Perfil'}
              </Label>
              <Label muted style={{ fontSize: 12 }} numberOfLines={1}>
                {user?.email}
              </Label>
            </View>
          ) : null}
        </Pressable>
      </View>
      <View style={{ flex: 1, alignItems: 'center', minWidth: 0 }}>
        <View style={{ flex: 1, width: '100%', maxWidth: 1840 }}>{children}</View>
      </View>
    </View>
  );
}
