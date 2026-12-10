# FinanceFlow

Aplicativo multiplataforma de finanças pessoais para registrar receitas e despesas, entender hábitos de consumo e acompanhar reservas planejadas. O FinanceFlow combina uma API Spring Boot com um app Expo para Android, iOS e web.

## Funcionalidades

- Cadastro, login, renovação rotativa de sessão e logout.
- Dashboard com saldo real, resumo mensal, comparação, categorias, metas, orçamentos e movimentações recentes.
- CRUD de receitas, despesas e categorias, com filtros por texto, período, tipo, categoria e valor.
- Relatórios por mês e intervalo, com resumo por categoria e histórico mensal.
- Metas com contribuições virtuais e histórico. Contribuições não são transações e não afetam o saldo.
- Orçamentos por categoria/mês calculados a partir das despesas reais.
- Tema claro, escuro ou do sistema; moeda e datas em pt-BR.
- Layout mobile com navegação inferior e layout desktop com menu lateral.

## Tecnologias

| Área | Tecnologias |
|---|---|
| API | Java 21, Spring Boot 4, Spring Security, JWT, Bean Validation, Spring Data JPA |
| Dados | PostgreSQL 16, Flyway, `BigDecimal` para valores monetários |
| App | React Native, Expo SDK 57, Expo Router, TypeScript estrito |
| Segurança de sessão | Access token JWT; SecureStore nativo; refresh cookie HttpOnly no navegador |
| Qualidade | JUnit, Mockito, Testcontainers, ESLint, TypeScript e `node:test` |
| Infraestrutura | Docker Compose, imagens multi-stage, GitHub Actions |

## Arquitetura

```mermaid
flowchart LR
  U[Android / iOS / navegador] -->|Expo Router| F[FinanceFlow frontend]
  F -->|HTTPS JSON + Bearer access token| A[Spring Boot API]
  F -. refresh cookie HttpOnly no navegador .-> A
  A --> S[Spring Security / JWT]
  A --> D[(PostgreSQL)]
  A -->|migrações na inicialização| M[Flyway]
```

## Monorepo

```text
backend/
  src/main/java/       Controllers, DTOs, serviços, entidades e repositórios
  src/main/resources/  Configuração e migrations Flyway
  src/test/            Testes unitários e integração com PostgreSQL via Testcontainers
frontend/
  src/app/              Rotas/telas Expo Router
  src/components/       Componentes visuais reutilizáveis e layout responsivo
  src/contexts/         Sessão e tema
  src/services/         Cliente HTTP e contratos TypeScript
  src/utils/            Formatação, validação e confirmação multiplataforma
  assets/               Marca SVG e assets Expo
.github/workflows/      Verificações de pull request e da branch main
Dockerfile              Imagem da API
docker-compose.yml      PostgreSQL, API e frontend web
```

## Pré-requisitos

- Node.js 22.6 ou superior (o workflow usa Node 24).
- Java 21 para executar a API localmente.
- Docker com Compose v2 para o ambiente integrado e Testcontainers.

## Execução local integrada (Docker)

Na raiz do repositório:

```sh
cp .env.example .env
```

Defina `DB_PASSWORD` e gere um segredo local para JWT, por exemplo com `openssl rand -base64 48`. Em demonstração HTTP local, o Compose configura `AUTH_REFRESH_COOKIE_SECURE=false`; use `true` atrás de HTTPS em qualquer ambiente publicado.

```sh
docker compose up --build
```

- Web: <http://localhost:8081>
- API: <http://localhost:8080>
- Saúde da API: <http://localhost:8080/actuator/health>

OpenAPI/Swagger fica desativado no perfil `prod` por padrão. Para uma demonstração local, defina `SPRINGDOC_API_DOCS_ENABLED=true` e `SPRINGDOC_SWAGGER_UI_ENABLED=true` no `.env` e recrie a API; não habilite os endpoints de documentação publicamente sem necessidade.

O PostgreSQL persiste no volume nomeado `financeflow-postgres`. Para parar mantendo os dados, use `docker compose down`. Não use `docker compose down -v` se quiser preservar esse volume.

Variáveis principais estão em `.env.example`: `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_ACCESS_EXPIRATION_MINUTES`, `JWT_REFRESH_EXPIRATION_DAYS`, `AUTH_REFRESH_COOKIE_SECURE`, `SPRINGDOC_API_DOCS_ENABLED`, `SPRINGDOC_SWAGGER_UI_ENABLED`, `CORS_ALLOWED_ORIGINS`, `EXPO_PUBLIC_API_URL`, `API_PORT` e `WEB_PORT`. `.env` não deve ser commitado.

## Execução separada

### API

Inicie PostgreSQL 16 e configure no ambiente `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` e `JWT_SECRET` (mínimo 32 bytes para HS256). Então:

```sh
cd backend
./mvnw spring-boot:run
```

Flyway aplica migrations aditivas na inicialização. O Hibernate valida o schema e não o modifica. Consulte [backend/README.md](backend/README.md) para a lista de endpoints e exemplos.

### Android / iOS / navegador

```sh
cd frontend
npm ci
```

Configure `EXPO_PUBLIC_API_URL` em `frontend/.env` para a origem acessível pela plataforma. No emulador Android local, normalmente `http://10.0.2.2:8080`; no navegador da máquina local, `http://localhost:8080`. Configure a origem web correspondente em `CORS_ALLOWED_ORIGINS`.

```sh
npm start       # Expo Go / desenvolvimento
npm run android # abrir no Android
npm run ios     # abrir no iOS
npm run web     # navegador
```

No celular físico, informe um host acessível pela rede local. Não existe IP fixo no código.

## API

Todos os recursos financeiros exigem access token `Authorization: Bearer <token>`. O refresh para navegador usa cookie HttpOnly `SameSite=Strict`; para publicação, frontend e API precisam ser hospedados de modo compatível com essa política. A lista completa e os schemas estão no Swagger.

| Recurso | Rotas principais |
|---|---|
| Sessão | `POST /api/auth/register`, `/login`, `/refresh`, `/logout`; `GET /api/users/me` |
| Transações | `GET/POST /api/transactions`; `GET/PUT/DELETE /api/transactions/{id}`; filtros `q`, `type`, `categoryId`, `minAmount`, `maxAmount`, `startDate`, `endDate`, paginação e ordenação |
| Categorias | `GET/POST /api/categories`; `GET/PUT/DELETE /api/categories/{id}` |
| Relatórios | `/api/reports/monthly`, `/period`, `/history` |
| Metas | CRUD em `/api/goals`; contribuições e histórico em `/api/goals/{id}/contributions` |
| Orçamentos | CRUD em `/api/budgets`, com `month=AAAA-MM` para consulta |

O isolamento usa o usuário do token, sem aceitar `userId` do cliente. O refresh token é armazenado como hash no banco. Access tokens revogados são rejeitados. As contribuições das metas são virtuais; saldos e orçamentos consultam apenas transações persistidas.

## Verificações

```sh
cd backend && ./mvnw -B test
cd ../frontend && npm ci && npm run lint && npm run typecheck && npm test
npx expo-doctor
npx expo export --platform web
npm audit
cd .. && docker compose config -q && docker compose build
git diff --check
```

Os testes de integração do backend usam Testcontainers e necessitam de Docker acessível. O audit e Expo Doctor consultam serviços externos. A CI executa esses passos em pull requests e em pushes para `main`.

## Roadmap

- [x] Gestão de transações, categorias, sessão e relatórios.
- [x] Metas virtuais e orçamentos por categoria.
- [x] Temas claro/escuro e experiência responsiva mobile/desktop.
- [x] Compose com PostgreSQL, API e web; verificações CI.
- [ ] Testes de interação renderizados para as telas React Native.
- [ ] Validação manual em Android e iOS físicos/emuladores e revisão visual em navegadores.
- [ ] Planejar HTTPS, domínio, política CSRF/CORS e observabilidade antes do deploy.

## Limitações conhecidas

- Testes frontend atuais cobrem serviços da API, renovação de token e validadores; ainda não há infraestrutura de testes renderizados/interativos para React Native.
- Expo Doctor e `npm audit` precisam de rede externa. Um resultado de audit offline não substitui a consulta online.
- Cookies `SameSite=Strict` pressupõem um arranjo same-site. Hospedagem cross-site requer rever a política do cookie e implementar proteção CSRF explícita.
- `AUTH_REFRESH_COOKIE_SECURE=false` existe apenas para o Compose local HTTP. Produção deve usar HTTPS e cookie Secure.
- Nenhum deploy, domínio ou screenshot de produção está configurado.
