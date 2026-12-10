# FinanceFlow frontend

App Expo multiplataforma para Android, iOS e navegador, escrito em TypeScript estrito e organizado com Expo Router. Para instalação, ambiente, visão da API e execução com Docker, consulte o [README do monorepo](../README.md) e [documentação de telas e sessão](../docs/FRONTEND.md).

## Scripts

```sh
npm ci
npm start
npm run android
npm run ios
npm run web
npm run lint
npm run typecheck
npm test
npx expo-doctor
npx expo export --platform web
```

Defina `EXPO_PUBLIC_API_URL` no ambiente do Expo. Use uma origem que possa ser acessada pela plataforma escolhida e permita essa origem em `CORS_ALLOWED_ORIGINS` no backend. Não informe IP fixo no código nem credenciais nesse valor.

## Estrutura

- `src/app/`: rotas/telas Expo Router.
- `src/components/`: componentes visuais e shell adaptável a mobile/desktop.
- `src/contexts/`: autenticação e tema.
- `src/services/`: API central e contratos TypeScript.
- `src/utils/`: validação, formatação e confirmação de ações destrutivas.
- `assets/`: logotipo SVG, ícones e splash do FinanceFlow.

No nativo, tokens são armazenados pelo Expo SecureStore. Na web, o refresh token usa cookie HttpOnly fornecido pela API e o access token permanece em memória. Não persista tokens em `localStorage` ou `sessionStorage`.
