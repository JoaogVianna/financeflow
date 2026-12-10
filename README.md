# FinanceFlow 2.0

Monorepo do FinanceFlow, com a API e o aplicativo mobile em projetos independentes:

- [`backend/`](backend/README.md): API REST em Java e Spring Boot.
- [`frontend/`](frontend/README.md): aplicativo React Native com Expo.

## Desenvolvimento local

### API

Consulte os pré-requisitos e as configurações em [`backend/README.md`](backend/README.md). Para iniciar:

```bash
cd backend
./mvnw spring-boot:run
```

### Aplicativo mobile

Consulte [`frontend/README.md`](frontend/README.md). Instale as dependências e inicie o Expo:

```bash
cd frontend
npm install
npx expo start
```

Configure em `frontend/App.js` o endereço da API acessível pelo dispositivo ou emulador.

## Histórico

O histórico original do backend permanece na linha principal. O histórico do aplicativo foi integrado em `frontend/` por `git subtree`, sem squash.
