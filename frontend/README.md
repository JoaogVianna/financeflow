# FinanceFlow Mobile 📱

App mobile do FinanceFlow, um sistema de gestão financeira pessoal. Consome a API REST disponível em [`../backend/`](../backend/README.md).

## Funcionalidades

- Login com e-mail e senha (autenticação JWT)
- Saldo, total de receitas e total de despesas
- Lista de categorias do usuário logado
- Cada usuário vê apenas os próprios dados

## Tecnologias

- React Native com Expo
- JavaScript
- `fetch` para consumir a API

## Como rodar

**Pré-requisitos:**

- Node.js 20 ou superior
- App **Expo Go** instalado no celular
- A FinanceFlow API em [`../backend/`](../backend/README.md) rodando
- Celular e computador **na mesma rede Wi-Fi**

Execute os comandos a partir da pasta `frontend/`. Copie `.env.example` para `.env` e defina `EXPO_PUBLIC_API_URL` com o endereço acessível pelo dispositivo ou emulador.

**1. Instale as dependências:**

```bash
npm install
```

**2. Configure `EXPO_PUBLIC_API_URL`** no arquivo `.env` local. Para emulador Android, normalmente use `http://10.0.2.2:8080`; em celular físico, use o IP acessível do computador na rede.

**3. Inicie o app:**

```bash
npx expo start
```

Escaneie o QR code com o Expo Go.

## Como funciona

1. O app envia e-mail e senha para `POST /api/auth/login` e recebe um token JWT.
2. O token é guardado em memória e enviado no cabeçalho `Authorization: Bearer <token>` nas chamadas seguintes (`/api/transactions/balance` e `/api/categories`).
3. Erros de login (`401`) e falhas de rede aparecem como mensagens na tela.

## Roadmap

- [x] Tela de login integrada à API
- [x] Saldo e lista de categorias
- [ ] Lista de transações (verde para receita, vermelho para despesa)
- [ ] Formulário para lançar receita ou despesa
- [ ] Relatório mensal com gráfico por categoria
- [ ] Guardar o token de forma segura (`expo-secure-store`)
- [ ] Separar o código em telas e componentes
