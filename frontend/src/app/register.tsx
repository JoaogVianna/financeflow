import { Link, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { AuthLayout } from '../components/AuthLayout';
import { Action, Card, Field, Glyph, Label } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../theme/theme';

export default function Register() {
  const { register } = useAuth();
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    if (
      name.trim().length < 2 ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
      password.length < 8
    ) {
      setError('Confira seu nome, e-mail e senha com pelo menos 8 caracteres.');
      return;
    }
    setBusy(true);
    try {
      await register(name.trim(), email.trim(), password);
      router.replace('/home');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível criar a conta.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Crie sua conta"
      description="Um espaço claro e pessoal para organizar sua vida financeira."
    >
      <View style={{ gap: 17 }}>
        <Field
          label="Nome completo"
          leadingIcon="person"
          value={name}
          onChangeText={setName}
          autoComplete="name"
          placeholder="Como podemos chamar você?"
        />
        <Field
          label="E-mail"
          leadingIcon="mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          placeholder="voce@email.com"
        />
        <View style={{ gap: 8 }}>
          <Field
            label="Senha"
            leadingIcon="lock"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!show}
            autoComplete="new-password"
            placeholder="Mínimo de 8 caracteres"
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
              minHeight: 30,
            }}
          >
            <Glyph name="eye" size={16} color={colors.accent} />
            <Label style={{ color: colors.accent, fontWeight: '600', fontSize: 13 }}>
              {show ? 'Ocultar senha' : 'Mostrar senha'}
            </Label>
          </Pressable>
        </View>
        <Label muted style={{ fontSize: 13 }}>
          Use ao menos 8 caracteres na senha.
        </Label>
        {error ? (
          <Card style={{ padding: 12, borderColor: colors.danger, backgroundColor: colors.bg }}>
            <Label style={{ color: colors.danger }}>{error}</Label>
          </Card>
        ) : null}
        <Action
          title={busy ? 'Criando conta…' : 'Criar conta'}
          onPress={() => void submit()}
          disabled={busy}
        />
        {busy ? (
          <ActivityIndicator accessibilityLabel="Criando sua conta" color={colors.green} />
        ) : null}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 5,
            paddingTop: 4,
          }}
        >
          <Label muted>Já tem conta?</Label>
          <Link href="/login" style={{ color: colors.accent, fontWeight: '700' }}>
            Entrar
          </Link>
        </View>
      </View>
    </AuthLayout>
  );
}
