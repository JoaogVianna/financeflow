# FinanceFlow 2.0 — progresso do frontend

Atualizado em 2026-12-10. Este registro cobre somente o trabalho da etapa atual. Não há commit nem push.

## Estado seguro para retomada

- O lockfile preexistente foi preservado como base e atualizado pelo `expo install` autorizado para registrar dependências necessárias; não foi executado `npm audit fix`.
- Expo permaneceu na faixa `~57.0.27` (sem downgrade). A instalação informou 6 vulnerabilidades (3 moderadas e 3 altas).
- `npm audit` executado antes da instalação não conseguiu consultar o registry (`EAI_AGAIN registry.npmjs.org`). A contagem acima vem do resumo de auditoria emitido pela instalação e não substitui uma auditoria completa online.
- O código JavaScript original `App.js` e o `index.js` foram mantidos. A nova entrada do `package.json` usa `expo-router/entry`; ainda é necessário terminar a migração do código legado e revisar a configuração gerada pelo Router.

## Concluído

1. **Base TypeScript:** instalado TypeScript 6 e `@types/react`; criado `tsconfig.json` estrito e script `npm run typecheck`.
2. **Arquitetura inicial:** pastas `src/app`, `components`, `contexts`, `services`, `theme`, `types` e `utils` iniciadas. Rotas Router e contratos TypeScript foram criados.
3. **API:** `src/services/api.ts` centraliza chamadas para contratos existentes: auth, transações, saldo, categorias e relatório mensal. Inclui timeout natural por fetch, erro compreensível e fila única de refresh para concorrência. Não envia filtro de busca que a API não oferece.
4. **Sessão:** `AuthContext` usa `expo-secure-store` em Android/iOS. Na web mantém os tokens em `sessionStorage`, limitado à sessão do navegador; perfil também fica ali. Refresh automático e logout chamam contratos existentes.
5. **Tema:** paletas claro/escuro e preferência `system/light/dark`, persistida com SecureStore no nativo e sessionStorage na web.
6. **Fluxo inicial de acesso:** rotas mínimas de login e cadastro usam endpoints reais. O cadastro autentica em seguida para obter a sessão. Componentes base tipados e formatação BRL/data foram iniciados.

## Dependências adicionadas

Instaladas por `npx expo install` (compatibilidade Expo SDK 57): `expo-router`, `expo-secure-store`, `react-native-safe-area-context`, `react-native-screens`, `typescript` e `@types/react`. O Router atende à convenção de navegação orientada a arquivos definida em `frontend/AGENTS.md`; SecureStore protege tokens nativos. Safe area/screens são suporte recomendado à navegação multiplataforma.

## Validação executada

- `npm run lint`: passou sem erros após agrupar importações duplicadas.
- `npm run typecheck`: falhou inicialmente por opção `baseUrl` obsoleta no TypeScript 6; após removê-la, apontou incompatibilidade de tipos de paletas e ela foi corrigida. **Reexecutar typecheck antes de avançar**, pois a última correção ainda não foi validada.
- `npm audit`: falha de conectividade DNS com registry npm. Nenhuma correção automática foi executada.
- `npm install`/`expo install`: concluído com sucesso após autorização de acesso ao registry. Relatou conflitos de peer dependency de módulos opcionais em avisos e 6 vulnerabilidades.
- Não foram executados testes de UI/serviços, Expo Doctor, exportação web, nem validação em dispositivo.

## Limitações e pendências

- Reexecutar `npm run typecheck`, `npm run lint`, `npx expo-doctor` e export web, corrigindo problemas locais.
- Verificar configuração do Expo Router e mover/remove entrada legada somente depois de confirmar que o novo entry está funcionando.
- Extrair fluxo de autenticação/cache para hooks e revisar race conditions: callbacks de sessão expirada e renovação/logout podem competir.
- Completar navegação autenticada, dashboard, transações, categorias, relatório, configurações e acessibilidade; não há ainda telas funcionais dessas áreas.
- Endpoints não existentes: edição de perfil, busca textual/filtro por tipo server-side, cores/ícones de categorias e série temporal histórica. Não inventar contratos; filtrar texto localmente sobre páginas carregadas ou documentar indisponibilidade, e só mostrar gráficos de totais retornados pela API.
- Confirmar que `sessionStorage` é a política web desejada; tokens são intencionalmente efêmeros e não persistem ao fechar a sessão. Não mover tokens para `localStorage`.
- A instalação registrou seis avisos de vulnerabilidade. Repetir `npm audit` com rede funcional e avaliar correções individualmente, sem `--force`.

## Retomada amanhã

1. A partir da raiz: `cd frontend`.
2. Conferir `git status --short` e preservar a modificação que já existia em `package-lock.json`.
3. Rodar `npm run typecheck && npm run lint`; resolver erros antes de criar novas telas.
4. Rodar `npx expo-doctor` e `npx expo export --platform web`; verificar compatibilidade sem iniciar build nativo pesado.
5. Subir API e PostgreSQL conforme `backend/README.md`, configurar `EXPO_PUBLIC_API_URL` em `frontend/.env` e testar cadastro/login/refresh/logout em web e Expo Go.
6. Em seguida, implementar navegação protegida e dashboard com endpoints documentados; só então avançar pelas telas de transações, categorias, relatórios e preferências.
7. Com registry disponível, executar `npm audit` e analisar advisories sem `npm audit fix --force`.

Comandos usuais: `npm start`, `npm run android`, `npm run web`, `npm run lint` e `npm run typecheck` (todos dentro de `frontend/`).

## Etapa 4 — evolução funcional (2026-12-10)

O registro acima documentava a primeira etapa e foi mantido como histórico. As atualizações abaixo são o estado mais recente; alterações não foram commitadas.

### Backend e contratos

- Migration aditiva `V2__goals_budgets_and_category_appearance.sql`: acrescenta cor/ícone a categorias e tabelas de metas, contribuições e orçamentos mensais; não remove nem reescreve dados existentes.
- `GET /api/transactions`: filtros combináveis `q`, `type`, `categoryId`, `minAmount`, `maxAmount`, `startDate` e `endDate`, com paginação/ordenação existente e isolamento por usuário.
- Relatórios preservam `/api/reports/monthly` e acrescentam `/period` para datas e `/history` para série mensal (máximo 120 meses, incluindo meses sem lançamentos).
- `GET /api/users/me` consulta o perfil autenticado.
- Categorias agora devolvem/aceitam `color` e `icon`; requisições antigas continuam válidas e recebem os padrões `#10B981` e `tag`.
- Metas em `/api/goals` e contribuições: as contribuições são reservas virtuais e nunca entram no saldo/transações. Não é permitida contribuição acima do restante nem redução da meta abaixo do total guardado.
- Orçamentos em `/api/budgets`, únicos por usuário/categoria/mês; o gasto é agregado apenas de transações de despesa reais naquele período. Alertas em 80% e acima do limite.
- Web recebe refresh token em cookie `HttpOnly`, `Secure` por padrão e `SameSite=Strict`; o corpo não contém refresh token. Dev local pode configurar `AUTH_REFRESH_COOKIE_SECURE=false`. CORS continua limitado a origens configuradas; native mantém refresh token no SecureStore.

### Frontend

- Telas de metas, contribuições/histórico, orçamentos, filtros avançados, relatório de intervalo e histórico; dashboard usa todas as novas fontes reais.
- Navegação lateral em web a partir de 900 px e inferior em mobile. Categorias podem definir cor e identificador de ícone.
- Sessão web mantém access token somente em memória e usa refresh cookie. Web Locks coordena renovações entre abas quando disponível; em plataformas native, o refresh é persistido em SecureStore.
- Testes frontend com `node:test`, sem dependência nova: renovação concurrente, montagem dos filtros e validação dos formulários. Ainda sem renderizador de componentes React Native para testes de interação visual.
- Dependências Expo locais foram preservadas. O mapa SDK 57 e versões instaladas de Router, SecureStore, Reanimated, Worklets, Safe Area, Screens, React Native Web e React DOM foram conferidos localmente; exportação web concluiu.

### Validação executada

- `cd backend && ./mvnw -B test`: uma execução anterior concluiu com **BUILD SUCCESS**, 5 testes, zero falhas/erros, incluindo Testcontainers PostgreSQL, migration V2 em schema legado, filtros combinados, relatórios, isolamento, CRUD de metas/orçamentos e cookie web. Na repetição final após a inclusão do cabeçalho `no-store`, a execução não conseguiu validar os testes: Mockito não conseguiu anexar o agente Byte Buddy e Testcontainers não acessou `/var/run/docker.sock` (`Operation not permitted`); 4 testes de integração foram ignorados. A asserção nova do cabeçalho permanece sem confirmação nesta execução restrita.
- `cd frontend && npm run lint`: passou.
- `cd frontend && npm run typecheck`: passou.
- `cd frontend && npm test`: passou, 3 testes do serviço API e 2 testes de validação.
- `cd frontend && npx expo export --platform web`: passou; gerou bundle web de aproximadamente 1,2 MB.
- `npx expo-doctor`: não concluiu em 25 segundos com `EXPO_OFFLINE=1`; sem resultado para declarar. O pacote tenta alcançar serviço remoto mesmo no modo offline.
- `npm audit`: execução online final não alcançou `registry.npmjs.org` (`EAI_AGAIN`); `npm audit --offline` retornou 0 vulnerabilidades com os advisories locais em cache. A leitura offline não substitui a auditoria atualizada online.
- `git diff --check` e varredura de whitespace em fontes/docs: passaram.

### Pendências/observações

- Testes visuais de interação ainda requerem infraestrutura de renderização React Native; nesta etapa os formulários têm funções de validação testadas e os serviços/API têm testes automatizados.
- Cookies SameSite estrito assumem frontend e API no mesmo site. Para hosts cross-site, definir política de cookies e proteção CSRF explícita antes da implantação.
- Expo Doctor e auditoria npm precisam ser repetidos quando os endpoints remotos estiverem acessíveis.

## Etapa 5 — qualidade e preparação (2026-12-10)

### 1. Auditoria funcional

- Revistos login/cadastro, rotas protegidas, sessão, fluxos financeiros, filtros e navegação. A revisão estática encontrou confirmações de exclusão via `Alert.alert`, sem fluxo equivalente utilizável na web; agora `confirmDestructive` usa confirmação do navegador e o alerta nativo em Android/iOS.
- Logout não descarta mais localmente uma sessão se o servidor não confirmar a revogação. A tela de perfil apresenta o erro e permite tentar de novo. Incluído teste para este comportamento.
- Corrigido o estado de valores ocultos do dashboard para que a última movimentação e as barras não revelem os valores/proporções.
- Adicionados identificadores de requisição no dashboard, lista de movimentações e orçamentos para impedir respostas atrasadas de sobrescrever filtros/períodos atuais.

### 2. Identidade e refinamento visual

- Criados logotipo horizontal e favicon SVG originais com barras ascendentes; os ícones iOS/Android, favicon raster e splash do Expo foram substituídos pela mesma marca.
- Expo agora apresenta `FinanceFlow`, identificadores de pacote/esquema da marca, favicon, cor de tema e splash configurados. O SDK 57 confirma o esquema `web.themeColor`; o plugin oficial `expo-splash-screen` não pôde ser baixado porque o ambiente bloqueou a rede e a dependência não estava no cache. A configuração de splash permanece no formato de app config suportado pelo export atual; a configuração via plugin requer instalação quando a rede estiver disponível.
- Aplicada a marca ao login e ao menu lateral. Menu inferior ganha ação central de adicionar movimentação e a tela inicial usa skeleton de carregamento.
- Sem navegador visual conectado neste ambiente; a validação visual foi limitada a inspeção de assets/config e exportação web. Revisão manual por viewport continua pendente.

### 3. Segurança e confiabilidade

- Revalidados cookie HttpOnly/Secure/SameSite Strict, CORS com origens exatas, cabeçalho web customizado e cache no-store nos endpoints de token. Spring Security mantém cabeçalhos anti-cache e proteção padrão; Nginx adiciona `nosniff`, frame denial, Referrer-Policy e Permissions-Policy.
- A suíte revelou que Springdoc estava habilitado por padrão até no perfil `prod`; agora OpenAPI e Swagger são desativados nesse perfil e no Compose. A demonstração local permite opt-in por duas variáveis de ambiente.
- CSRF continua desabilitado globalmente para API stateless: todos os recursos financeiros exigem bearer token; o cookie só é aceito em refresh/logout quando há o cabeçalho web e o navegador precisa passar pelo preflight CORS autorizado. SameSite Strict acrescenta defesa. Hospedagem cross-site segue exigindo projeto CSRF explícito.
- Metas agora bloqueiam a linha da meta no PostgreSQL durante edição e contribuição, para serializar contribuições concorrentes e impedir exceder o alvo.
- Tokens não são registrados em logs; valores monetários seguem `BigDecimal` na API e `Number` validado em entrada no frontend.

### 4. Testes

- Mockito/Byte Buddy: a falha local ocorria porque o mock maker inline tentava autoanexar um agente externo, operação vedada no ambiente. Foi adicionado `byte-buddy-agent` em escopo de teste e configuração `-javaagent` no Surefire. Execução final Maven passou e Docker/Testcontainers estava acessível nessa execução.
- Adicionado teste de integração concorrente: duas contribuições que somadas excederiam o saldo restante produzem exatamente uma criação e uma rejeição.
- Frontend segue com `node:test` para renovação, rejeição de refresh, serialização de filtros, erro de logout e validadores. Testes React renderizados continuam sem infraestrutura porque renderizador compatível não está instalado nem disponível em cache offline.

### 5. Infraestrutura

- API usa cache BuildKit persistente para dependências Maven tanto em `dependency:go-offline` quanto em `package`.
- Compose agora inclui um container de frontend web exportado pelo Expo e servido por Nginx, com headers HTTP, fallback de rotas, health check e dependência da API saudável. PostgreSQL mantém o volume persistente existente.
- Investigação: `dependency:go-offline` não conseguiu resolver Maven Dependency Plugin no ambiente local quando a rede estava indisponível. O daemon não está acessível ao comando Docker direto nesta sessão (`permission denied` no socket); Testcontainers conseguiu conectar durante o Maven posterior. O build das imagens aguarda execução em Docker com socket/BuildKit disponíveis.

### 6. CI/CD e 7. documentação

- Criado `.github/workflows/quality.yml` para PRs e push em `main`: testes/migrations com Java 21 e Testcontainers; lint, typecheck, testes frontend, Expo Doctor, export e audit; validação Compose e build das duas imagens. Não há deploy.
- Dockerfiles ficam em `Dockerfile` (API) e `frontend/Dockerfile`; Nginx em `frontend/nginx.conf`.
- README principal refeito com arquitetura Mermaid, estrutura, instalação, ambiente, execução Docker/local, endpoints, testes, roadmap e limites. README dos subprojetos atualizado.

### Validação da etapa 5

- `cd backend && ./mvnw -B test`: **BUILD SUCCESS**, 5 testes, 0 falhas/erros/ignorados. Os quatro testes de integração rodaram contra PostgreSQL 16 em Testcontainers; Flyway validou e aplicou V1/V2 em banco vazio e schema legado. O cenário de duas contribuições concorrentes passou: uma aprovada, outra rejeitada.
- `npm run lint`: passou.
- `npm run typecheck`: passou.
- `npm test`: passou, 4 testes API e 2 testes de validação (6 no total). Node emite apenas avisos `MODULE_TYPELESS_PACKAGE_JSON`.
- `npm ls --depth=0`: dependências de primeiro nível resolvidas, sem pacote ausente/inválido.
- `npx expo export --platform web`: passou; gerou bundle web de aproximadamente 1,2 MB. Durante a verificação, o Expo recusou `.svg` como entrada direta de favicon; configuração voltou para o PNG raster da marca, mantendo também o SVG original no repositório.
- `docker compose --env-file /tmp/financeflow-compose.env config -q`: passou. O YAML do Compose e do workflow também foi parseado localmente.
- `git diff --check`: passou após as últimas mudanças e documentação.
- `npx expo install --check`: informou “Dependencies are up to date” pelo mapa embarcado SDK 57, com aviso de validação não confiável em modo offline.
- `npm audit`: online permanece sem DNS (`EAI_AGAIN registry.npmjs.org`); `npm audit --offline` retornou 0 vulnerabilidades no cache local, que não substitui advisories atualizados. A instalação da etapa anterior chegou a reportar seis advisories (3 moderate, 3 high); o estado atual dessas ocorrências não pôde ser conferido online.
- Expo Doctor: termina por timeout após 40 segundos sem diagnóstico nem saída; precisa de repetição com rede disponível.
- `docker compose build`: não iniciou a construção; o Docker CLI reportou `permission denied` ao acessar `/var/run/docker.sock` e Buildx não está instalado no ambiente. Não houve alteração de permissões/socket. CI instala Buildx e valida as imagens em runner GitHub.
- Tentativas intermediárias: primeiro Maven revelou expectativa desatualizada na nova asserção de concorrência (corrigida antes da execução aprovada acima); primeiro export web rejeitou SVG direto como favicon (corrigido e export posterior passou).
