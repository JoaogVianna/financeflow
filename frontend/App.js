import { useState } from 'react';
import { ActivityIndicator, Button, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

const brl = (value) => 'R$ ' + Number(value).toFixed(2).replace('.', ',');

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [user, setUser] = useState(null);
  const [balance, setBalance] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function login() {
    setLoading(true);
    setError('');
    try {
      if (!API_URL) throw new Error('Configure EXPO_PUBLIC_API_URL no ambiente do Expo.');
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError(res.status === 401 ? 'E-mail ou senha inválidos' : `Erro ${res.status} na API`);
        return;
      }
      const data = await res.json();
      setToken(data.token);
      setRefreshToken(data.refreshToken);
      setUser(data.user);
      await loadData(data.token, data.refreshToken);
    } catch (e) {
      setError(e.message || 'Não consegui falar com a API. Verifique EXPO_PUBLIC_API_URL.');
    } finally {
      setLoading(false);
    }
  }

  // O token vai no cabeçalho Authorization em toda chamada protegida.
  async function loadData(jwt, refresh) {
    const getData = async (accessToken) => Promise.all([
      fetch(`${API_URL}/api/transactions/balance`, { headers: { Authorization: `Bearer ${accessToken}` } }),
      fetch(`${API_URL}/api/categories`, { headers: { Authorization: `Bearer ${accessToken}` } }),
    ]);
    let [balanceResponse, categoriesResponse] = await getData(jwt);
    if (balanceResponse.status === 401 || categoriesResponse.status === 401) {
      const refreshed = await fetch(`${API_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: refresh }),
      });
      if (!refreshed.ok) throw new Error('Sua sessão expirou. Entre novamente.');
      const tokens = await refreshed.json();
      setToken(tokens.token);
      setRefreshToken(tokens.refreshToken);
      [balanceResponse, categoriesResponse] = await getData(tokens.token);
    }
    if (!balanceResponse.ok || !categoriesResponse.ok) throw new Error('Não foi possível carregar seus dados.');
    const [bal, cats] = await Promise.all([balanceResponse.json(), categoriesResponse.json()]);
    setBalance(bal);
    setCategories(cats);
  }

  async function logout() {
    if (API_URL && refreshToken) {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => {});
    }
    setToken(null);
    setRefreshToken(null);
    setUser(null);
    setBalance(null);
    setCategories([]);
  }

  if (!token) {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <Text style={styles.title}>FinanceFlow</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="E-mail"
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Senha"
          secureTextEntry
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? <ActivityIndicator size="large" /> : <Button title="Entrar" onPress={login} />}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <Text style={styles.title}>Olá, {user?.name}!</Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Saldo</Text>
        <Text style={styles.balance}>{balance ? brl(balance.balance) : '...'}</Text>
        <Text style={styles.cardLabel}>
          Receitas {balance ? brl(balance.totalIncome) : '...'} · Despesas{' '}
          {balance ? brl(balance.totalExpense) : '...'}
        </Text>
      </View>

      <Text style={styles.section}>Categorias</Text>
      <FlatList
        data={categories}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <Text style={styles.item}>{item.name}</Text>}
        ListEmptyComponent={<Text style={styles.cardLabel}>Nenhuma categoria ainda.</Text>}
      />

      <Button title="Sair" onPress={logout} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 80, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 24 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 12 },
  error: { color: '#c00', marginBottom: 12 },
  card: { backgroundColor: '#f2f4f7', borderRadius: 12, padding: 20, marginBottom: 24 },
  cardLabel: { color: '#667', fontSize: 14 },
  balance: { fontSize: 36, fontWeight: 'bold', marginVertical: 8 },
  section: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  item: { fontSize: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
});
