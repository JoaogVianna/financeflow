# Frontend FinanceFlow

O frontend usa Expo Router com rotas em `frontend/src/app/`, TypeScript estrito e uma divisão simples entre telas, componentes, contexto, serviços, tipos, utilitários e tema.

## Funcionalidades

- Login, cadastro e logout ligados à API. No Android/iOS, access e refresh tokens são persistidos com Expo SecureStore. No navegador, o access token fica só em memória; o refresh token é enviado em cookie `HttpOnly`, `Secure` por padrão e `SameSite=Strict`.
- O cliente central em `src/services/api.ts` centraliza URL, autorização, mensagens de erro e renovação compartilhada de access token. A resposta de refresh rotaciona os dois tokens nativos e atualiza o SecureStore; no navegador, a rotação ocorre no cookie sem devolver o refresh token ao JavaScript. SameSite estrito, CORS por origem explícita e requisições JSON limitam CSRF. Web Locks coordena refresh entre abas compatíveis.
- Dashboard combina saldo geral, receitas/despesas mensais, série de seis meses, comparação mensal, categorias com maiores gastos, metas, orçamentos e cinco movimentações recentes. Os gráficos usam valores do backend.
- Movimentações usam paginação, filtros server-side por texto, tipo, categoria, valor e período, criação, edição e exclusão confirmada.
- Relatórios exibem totais por mês ou intervalo de datas, distribuição por categoria e histórico mensal via `/api/reports/monthly`, `/period` e `/history`.
- Metas suportam CRUD, contribuições e histórico. As contribuições são **reservas virtuais**: não criam transações e não alteram o saldo.
- Orçamentos são definidos por categoria/mês e comparam o limite às despesas reais gravadas nas transações.
- Perfil obtém dados de `/api/users/me`, permite tema sistema/claro/escuro e logout seguro. Categorias permitem CRUD com cor e identificador de ícone.
- Em telas web com largura a partir de 900 px, as rotas principais usam navegação lateral; no mobile mantêm navegação inferior.

## Limites do contrato atual

- Ícones de categoria são identificadores/símbolos, sem biblioteca externa de ícones.
- Cookies web são configurados para domínio same-site (frontend/API no mesmo site); para domínios realmente cross-site, será necessário revisar `SameSite` e implementar uma estratégia CSRF explícita antes de publicar. `AUTH_REFRESH_COOKIE_SECURE=false` só deve ser usado no perfil de desenvolvimento local.
- Os testes do frontend cobrem refresh concorrente, filtros e validação dos formulários; não há biblioteca de renderização React Native instalada para testes de interação visual.

## Executar

```sh
cd frontend
npm install
```

Configure `EXPO_PUBLIC_API_URL` no ambiente Expo para a URL base acessível pelo dispositivo e pelo navegador. Não há endereço IP embutido.

```sh
npm start          # menu Expo
npm run android    # abrir no Android
npm run web        # navegador
npm run lint
npm run typecheck
npm test
```

O teste do frontend usa o test runner nativo do Node 22.6+ para exercitar a renovação concorrente de tokens, a montagem dos filtros da API e a validação de formulários sem dependência de UI adicional.
