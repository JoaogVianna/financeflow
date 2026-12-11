import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { ResponsiveShell } from '../components/ResponsiveShell';
import { ProtectedScreen } from '../components/ProtectedScreen';
import { Action, Card, Glyph, Label, PageHeading, Screen } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../theme/theme';
import type { ThemeMode } from '../theme/theme';

export default function Profile() {
  const { user, logout } = useAuth();
  const { colors, mode, setMode } = useTheme();
  const { width } = useWindowDimensions();
  const columns = width >= 1200;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const modes: ThemeMode[] = ['system', 'light', 'dark'];
  const names: Record<ThemeMode, string> = { system: 'Sistema', light: 'Claro', dark: 'Escuro' };
  return (
    <ProtectedScreen>
      <Screen style={{ paddingHorizontal: 0, paddingTop: 0 }}>
        <ResponsiveShell>
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: width >= 760 ? 34 : 20,
              paddingTop: 28,
              gap: 18,
              paddingBottom: 36,
            }}
          >
            <PageHeading
              eyebrow="CONTA"
              title="Seu perfil"
              subtitle="Suas informações e preferências."
            />
            <View
              style={{ flexDirection: columns ? 'row' : 'column', alignItems: 'stretch', gap: 12 }}
            >
              <Card
                style={{
                  flex: 1,
                  minHeight: 140,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 17,
                }}
              >
                <View
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 22,
                    backgroundColor: colors.soft,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: colors.line,
                  }}
                >
                  <Label style={{ fontSize: 27, fontWeight: '800', color: colors.accent }}>
                    {user?.name.charAt(0).toLocaleUpperCase()}
                  </Label>
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Label style={{ fontSize: 20, lineHeight: 28, fontWeight: '800' }}>
                    {user?.name}
                  </Label>
                  <Label muted>{user?.email}</Label>
                  <Label muted style={{ fontSize: 12, marginTop: 3 }}>
                    Conta pessoal FinanceFlow
                  </Label>
                </View>
              </Card>
              <Card style={{ flex: 1, minHeight: 140, justifyContent: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 13,
                      backgroundColor: colors.soft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Glyph name="lock" color={colors.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Label style={{ fontWeight: '700' }}>Privacidade da conta</Label>
                    <Label muted style={{ fontSize: 13 }}>
                      Seus dados financeiros são acessados somente na sua sessão.
                    </Label>
                  </View>
                </View>
              </Card>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <View style={{ flex: 1, minWidth: columns ? 380 : '100%' }}>
                <Card style={{ height: '100%' }}>
                  <Label style={{ fontWeight: '800', fontSize: 17 }}>Aparência</Label>
                  <Label muted>Escolha como o FinanceFlow acompanha seu dispositivo.</Label>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 3 }}>
                    {modes.map((value) => (
                      <View key={value} style={{ flex: 1 }}>
                        <Action
                          title={names[value]}
                          secondary={mode !== value}
                          onPress={() => setMode(value)}
                        />
                      </View>
                    ))}
                  </View>
                </Card>
              </View>
              <View style={{ flex: 1, minWidth: columns ? 380 : '100%' }}>
                <Card style={{ height: '100%' }}>
                  <Label style={{ fontWeight: '800', fontSize: 17 }}>Organização</Label>
                  <Label muted>Gerencie as categorias usadas nas suas movimentações.</Label>
                  <Action
                    title="Gerenciar categorias"
                    secondary
                    onPress={() => router.push('/categories')}
                  />
                </Card>
              </View>
            </View>
            {error ? (
              <Card style={{ borderColor: colors.danger }}>
                <Label style={{ color: colors.danger }}>{error}</Label>
              </Card>
            ) : null}
            <View style={{ maxWidth: 320 }}>
              <Action
                title={busy ? 'Encerrando sessão…' : 'Sair da conta'}
                secondary
                disabled={busy}
                onPress={() => {
                  setBusy(true);
                  setError('');
                  void logout()
                    .then(() => router.replace('/login'))
                    .catch((e) =>
                      setError(
                        e instanceof Error
                          ? e.message
                          : 'Não foi possível encerrar a sessão. Tente novamente.',
                      ),
                    )
                    .finally(() => setBusy(false));
                }}
              />
            </View>
            <Label muted style={{ textAlign: 'center', fontSize: 12 }}>
              FinanceFlow · Controle financeiro pessoal
            </Label>
          </ScrollView>
        </ResponsiveShell>
      </Screen>
    </ProtectedScreen>
  );
}
