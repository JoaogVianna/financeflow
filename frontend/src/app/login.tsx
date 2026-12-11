import { Link, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { AuthLayout } from '../components/AuthLayout';
import { Action, Card, Field, Glyph, Label } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../theme/theme';

export default function Login() {
  const { login } = useAuth();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (!password) {
      setError('Informe sua senha.');
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace('/home');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível entrar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Acesse sua conta"
      description="Entre para acompanhar sua vida financeira com clareza."
    >
      <View style={{ gap: 17 }}>
        <Field
          label="E-mail"
          leadingIcon="mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          placeholder="voce@email.com"
          returnKeyType="next"
        />
        <View style={{ gap: 8 }}>
          <Field
            label="Senha"
            leadingIcon="lock"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!show}
            autoComplete="password"
            placeholder="Sua senha"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
          />
          <Pressable
            onPress={() => setShow((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={show ? 'Ocultar senha' : 'Mostrar senha'}
            hitSlop={8}
            style={{
              alignSelf: 'flex-end',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              minHeight: 32,
            }}
          >
            <Glyph name="eye" size={16} color={colors.accent} />
            <Label style={{ color: colors.accent, fontWeight: '600', fontSize: 13 }}>
              {show ? 'Ocultar senha' : 'Mostrar senha'}
            </Label>
          </Pressable>
        </View>
        {error ? (
          <Card style={{ padding: 12, borderColor: colors.danger, backgroundColor: colors.bg }}>
            <Label accessibilityLabel={`Erro: ${error}`} style={{ color: colors.danger }}>
              {error}
            </Label>
          </Card>
        ) : null}
        <Action
          title={busy ? 'Entrando…' : 'Entrar'}
          onPress={() => void submit()}
          disabled={busy}
        />
        {busy ? <ActivityIndicator accessibilityLabel="Autenticando" color={colors.green} /> : null}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 5,
            paddingTop: 4,
          }}
        >
          <Label muted>Ainda não tem conta?</Label>
          <Link href="/register" style={{ color: colors.accent, fontWeight: '700' }}>
            Criar conta
          </Link>
        </View>
      </View>
    </AuthLayout>
  );
}
