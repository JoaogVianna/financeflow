# FinanceFlow API 💸

API REST de gestão financeira pessoal: cada usuário tem a sua conta, registra receitas e despesas, organiza por categorias, consulta o saldo e gera relatórios mensais.

Existe também um [app mobile](../frontend/README.md) que consome esta API.

## Funcionalidades

- Cadastro e login de usuários, com senha criptografada (BCrypt) e autenticação por token JWT
- Categorias de transações (CRUD)
- Receitas e despesas (CRUD)
- Saldo automático (receitas − despesas), geral ou por período
- Filtros por período e por categoria
- Relatório mensal com totais e resumo por categoria
- Isolamento de dados: cada usuário só enxerga e altera os próprios registros
- Documentação interativa com Swagger UI

## Tecnologias

- Java 21
- Spring Boot 4.1 (Web MVC, Data JPA, Validation)
- Spring Security 7 + JWT (OAuth2 Resource Server, assinatura HS256)
- PostgreSQL 16
- Maven (Maven Wrapper incluso)
- springdoc-openapi 3.1 (Swagger UI)

## Como rodar

**Pré-requisitos:** Java 21 e Docker Compose. Para executar a API fora do Docker, instale também PostgreSQL 16.

**1. Configure os valores de ambiente:**

```bash
cp .env.example .env
# Edite DB_PASSWORD e JWT_SECRET antes de iniciar
```

**2. Inicie API e PostgreSQL:**

```bash
docker compose up --build
```

O banco usa o volume nomeado `financeflow-postgres`; a API aguarda o health check do PostgreSQL. As migrations Flyway são aplicadas na inicialização. Para rodar a API fora do container, exporte as variáveis de `.env`, suba apenas o banco com `docker compose up -d postgres`, entre em `backend/` e rode `./mvnw spring-boot:run`.

**3. Abra o Swagger:** http://localhost:8080/swagger-ui.html

Para testar as rotas protegidas: faça o cadastro e o login em `/api/auth`, clique em **Authorize** e cole o token.

### Configuração

| Propriedade | Descrição | Padrão (somente desenvolvimento) |
|---|---|---|
| `JWT_SECRET` | Segredo de assinatura HS256, mínimo 32 caracteres | obrigatório |
| `JWT_ACCESS_EXPIRATION_MINUTES` | Validade do access token | `15` |
| `JWT_REFRESH_EXPIRATION_DAYS` | Validade do refresh token | `30` |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Conexão PostgreSQL | URL local padrão; usuário e senha obrigatórios |
| `CORS_ALLOWED_ORIGINS` | Origens permitidas, separadas por vírgula | `http://localhost:8081` |
| `AUTH_MAX_LOGIN_ATTEMPTS` | Falhas até bloqueio temporário | `5` |

O segredo não tem valor de fallback. `.env` está no `.gitignore`; nunca use o exemplo em produção.

### Perfis e migrações

- `dev` é o perfil local padrão. Use as variáveis de `.env` ao executar a aplicação diretamente.
- `test` é ativado pelos testes e usa PostgreSQL efêmero via Testcontainers.
- `prod` é ativado pelo Docker Compose.
- `spring.jpa.hibernate.ddl-auto=validate`: Hibernate valida o modelo e não altera schema. Flyway mantém o histórico em `flyway_schema_history`.
- `V1` cria o schema para instalações novas e usa criação condicional para adotar bancos existentes sem apagar tabelas ou linhas. Em bancos legados, o baseline é `0` e V1 é executada para adicionar as tabelas de sessão e índices. Faça backup antes de qualquer mudança de ambiente.

## Endpoints

Todas as rotas, exceto `/api/auth/**` e o Swagger, exigem o cabeçalho `Authorization: Bearer <token>`.

### Autenticação

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/register` | Cria uma conta |
| POST | `/api/auth/login` | Retorna access token e refresh token |
| POST | `/api/auth/refresh` | Rotaciona o refresh token e revoga o access token anterior |
| POST | `/api/auth/logout` | Revoga a família de tokens |

### Categorias

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/categories` | Cria categoria |
| GET | `/api/categories` | Lista as suas categorias |
| GET | `/api/categories/{id}` | Busca por id |
| PUT | `/api/categories/{id}` | Atualiza |
| DELETE | `/api/categories/{id}` | Remove (só se não tiver transações) |

### Transações

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/transactions` | Registra receita (`INCOME`) ou despesa (`EXPENSE`) |
| GET | `/api/transactions` | Lista paginada, com filtros `startDate`, `endDate`, `categoryId`, `page`, `size` e `sort` |
| GET | `/api/transactions/balance` | Saldo, com filtros `startDate` e `endDate` |
| GET | `/api/transactions/{id}` | Busca por id |
| PUT | `/api/transactions/{id}` | Atualiza |
| DELETE | `/api/transactions/{id}` | Remove |

### Relatórios

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/reports/monthly?year=2026&month=10` | Totais do mês e resumo por categoria (sem parâmetros, usa o mês atual) |

## Exemplo de uso

```bash
# cadastro e login
curl -X POST localhost:8080/api/auth/register -H "Content-Type: application/json" \
  -d '{"name":"João","email":"joao@email.com","password":"senha12345"}'

TOKEN=$(curl -s -X POST localhost:8080/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"joao@email.com","password":"senha12345"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")

# categoria e receita
curl -X POST localhost:8080/api/categories -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"name":"Salário"}'

curl -X POST localhost:8080/api/transactions -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"description":"Salário de outubro","amount":5000.00,"type":"INCOME","date":"2026-10-05","categoryId":1}'

# relatório do mês
curl -H "Authorization: Bearer $TOKEN" "localhost:8080/api/reports/monthly?year=2026&month=10"
```

Resposta do relatório:

```json
{
  "year": 2026,
  "month": 10,
  "startDate": "2026-10-01",
  "endDate": "2026-10-31",
  "totalIncome": 5000.00,
  "totalExpense": 280.25,
  "balance": 4719.75,
  "categories": [
    { "categoryId": 1, "categoryName": "Alimentação", "income": 0, "expense": 220.25, "balance": -220.25 }
  ]
}
```

Os erros seguem o formato RFC 7807 (`application/problem+json`). Erros de validação trazem o campo `errors` com a mensagem de cada campo.

## Arquitetura

```
backend/src/main/java/com/financeflow/
├── controller/   # Endpoints REST
├── service/      # Regras de negócio
├── repository/   # Acesso a dados (Spring Data JPA + JPQL)
├── entity/       # Entidades JPA
├── dto/          # Contratos de entrada e saída (records)
├── security/     # Utilitários de autenticação
├── exception/    # Exceções de domínio e tratamento global de erros
├── config/       # Segurança (JWT) e OpenAPI
└── FinanceflowApplication.java
```

## Decisões técnicas

- **`BigDecimal` para dinheiro**, nunca `double`, para evitar erro de ponto flutuante.
- **DTOs em records** com Bean Validation: a entidade nunca é exposta pela API.
- **Isolamento por usuário:** o id do usuário vem sempre do token validado, nunca da requisição. Recursos de outro usuário respondem `404`, sem revelar que existem.
- **JWT stateless** com assinatura HS256 via Spring Security (OAuth2 Resource Server); o login responde com a mesma mensagem para e-mail inexistente e senha errada.
- **Agregações no banco** (`sum` e `group by` em JPQL) em vez de somar em memória.
- **Erros padronizados** por um `@RestControllerAdvice` (`ProblemDetail`).
- `open-in-view` desativado, com `@Transactional` explícito onde há carregamento lazy.

## Roadmap

- [x] CRUD de categorias e transações, saldo e filtros
- [x] Cadastro, login e proteção das rotas com JWT
- [x] Dados isolados por usuário
- [x] Relatório mensal por categoria
- [x] Documentação com Swagger
- [x] Testes automatizados (JUnit, Mockito e Testcontainers)
- [x] Configuração de CORS por ambiente
- [x] Migrations com Flyway
- [ ] Credenciais do banco por variável de ambiente
- [ ] Dockerfile e CI com GitHub Actions
- [ ] Refresh token
