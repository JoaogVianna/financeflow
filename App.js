import { useState } from 'react';
import { ActivityIndicator, Button, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

// Celular de verdade: IP do PC na rede. Emulador Android: http://10.0.2.2:8080
const API_URL = 'http://192.168.0.6:8080';

const brl = (value) => 'R$ ' + Number(value).toFixed(2).replace('.', ',');

export default function App() {
  const [email, setEmail] = useState('joao@email.com');
  const [password, setPassword] = useState('senha12345');
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [balance, setBalance] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function login() {
    setLoading(true);
    setError('');
    try {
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
      setUser(data.user);
      await loadData(data.token);
    } catch (e) {
      setError('Não consegui falar com a API. Confere o IP e se o celular está no mesmo Wi-Fi.');
    } finally {
      setLoading(false);
    }
  }

  // O token vai no cabeçalho Authorization em toda chamada protegida.
  async function loadData(jwt) {
    const headers = { Authorization: `Bearer ${jwt}` };
    const [bal, cats] = await Promise.all([
      fetch(`${API_URL}/api/transactions/balance`, { headers }).then((r) => r.json()),
      fetch(`${API_URL}/api/categories`, { headers }).then((r) => r.json()),
    ]);
    setBalance(bal);
    setCategories(cats);
  }

  function logout() {
    setToken(null);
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
