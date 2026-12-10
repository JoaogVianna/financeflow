package com.financeflow;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.flywaydb.core.Flyway;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.sql.DriverManager;
import java.sql.Statement;
import java.sql.ResultSet;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Testcontainers(disabledWithoutDocker = true)
class FinanceflowApplicationTests {
    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("app.jwt.secret", () -> "test-only-secret-0123456789-abcdefghijklmnop");
    }

    private final ObjectMapper json = new ObjectMapper();
    private final HttpClient http = HttpClient.newHttpClient();
    @LocalServerPort int port;

    @Test
    void containerHealthCheckEndpointIsPublicAndReportsDatabaseHealth() throws Exception {
        HttpResponse<String> health = send("GET", "/actuator/health", null, null);
        assertThat(health.statusCode()).isEqualTo(HttpStatus.OK.value());
        assertThat(health.body()).contains("\"status\":\"UP\"");
    }

    @Test
    void registrationTransactionsReportingIsolationAndSessionRotation() throws Exception {
        String suffix = Long.toString(System.nanoTime());
        String aliceEmail = "alice-" + suffix + "@example.test";
        String bobEmail = "bob-" + suffix + "@example.test";
        register(aliceEmail);
        register(bobEmail);

        JsonNode aliceSession = login(aliceEmail);
        JsonNode bobSession = login(bobEmail);
        String aliceAccess = aliceSession.get("token").asText();
        String aliceRefresh = aliceSession.get("refreshToken").asText();
        String bobAccess = bobSession.get("token").asText();

        HttpResponse<String> invalidToken = send("GET", "/api/transactions", null, "invalid-token");
        assertThat(invalidToken.statusCode()).isEqualTo(HttpStatus.UNAUTHORIZED.value());
        assertThat(invalidToken.headers().firstValue("Content-Type").orElse("")).contains("application/problem+json");
        assertThat(invalidToken.body()).contains("Não autenticado");

        JsonNode category = post("/api/categories", aliceAccess,
                Map.of("name", "Salário", "description", "Renda mensal", "color", "#336699", "icon", "wallet"), HttpStatus.CREATED);
        long categoryId = category.get("id").asLong();
        assertThat(category.get("color").asText()).isEqualTo("#336699");
        assertThat(category.get("icon").asText()).isEqualTo("wallet");
        JsonNode transaction = post("/api/transactions", aliceAccess, Map.of(
                "description", "Pagamento", "amount", new BigDecimal("5000.25"),
                "type", "INCOME", "date", "2026-01-10", "categoryId", categoryId), HttpStatus.CREATED);
        post("/api/transactions", aliceAccess, Map.of(
                "description", "Conta de luz", "amount", new BigDecimal("280.25"),
                "type", "EXPENSE", "date", "2026-01-15", "categoryId", categoryId), HttpStatus.CREATED);

        JsonNode page = get("/api/transactions?page=0&size=10&sort=amount,desc", aliceAccess, HttpStatus.OK);
        assertThat(page.get("content")).hasSize(2);
        assertThat(page.get("totalElements").asLong()).isEqualTo(2);
        assertThat(get("/api/transactions", bobAccess, HttpStatus.OK).get("content")).isEmpty();
        assertThat(get("/api/categories", bobAccess, HttpStatus.OK)).isEmpty();
        assertThat(get("/api/transactions/" + transaction.get("id").asLong(), bobAccess, HttpStatus.NOT_FOUND)
                .get("status").asInt()).isEqualTo(404);

        JsonNode balance = get("/api/transactions/balance", aliceAccess, HttpStatus.OK);
        assertThat(balance.get("balance").decimalValue()).isEqualByComparingTo("4720.00");
        JsonNode report = get("/api/reports/monthly?year=2026&month=1", aliceAccess, HttpStatus.OK);
        assertThat(report.get("totalIncome").decimalValue()).isEqualByComparingTo("5000.25");
        assertThat(report.get("totalExpense").decimalValue()).isEqualByComparingTo("280.25");
        JsonNode filtered = get("/api/transactions?q=luz&type=EXPENSE&categoryId=" + categoryId +
                "&minAmount=200&maxAmount=300&startDate=2026-01-01&endDate=2026-01-31&page=0&size=5", aliceAccess, HttpStatus.OK);
        assertThat(filtered.get("content")).hasSize(1);
        assertThat(filtered.get("content").get(0).get("id").asLong()).isNotEqualTo(transaction.get("id").asLong());
        assertThat(get("/api/users/me", aliceAccess, HttpStatus.OK).get("email").asText()).isEqualTo(aliceEmail);
        JsonNode period = get("/api/reports/period?startDate=2026-01-10&endDate=2026-01-15", aliceAccess, HttpStatus.OK);
        assertThat(period.get("balance").decimalValue()).isEqualByComparingTo("4720.00");
        JsonNode history = get("/api/reports/history?startMonth=2026-01&endMonth=2026-02", aliceAccess, HttpStatus.OK);
        assertThat(history).hasSize(2);
        assertThat(history.get(1).get("balance").decimalValue()).isEqualByComparingTo("0.00");

        JsonNode goal = post("/api/goals", aliceAccess, Map.of("name", "Reserva", "targetAmount", new BigDecimal("1000.00"),
                "dueDate", "2026-12-31"), HttpStatus.CREATED);
        long goalId = goal.get("id").asLong();
        assertThat(goal.get("virtualReserve").asBoolean()).isTrue();
        assertThat(get("/api/goals", bobAccess, HttpStatus.OK)).isEmpty();
        post("/api/goals/" + goalId + "/contributions", aliceAccess,
                Map.of("amount", new BigDecimal("250.00"), "date", "2026-01-20", "note", "Primeiro aporte"), HttpStatus.CREATED);
        post("/api/goals/" + goalId + "/contributions", aliceAccess,
                Map.of("amount", new BigDecimal("751.00")), HttpStatus.BAD_REQUEST);
        JsonNode savedGoals = get("/api/goals", aliceAccess, HttpStatus.OK);
        assertThat(savedGoals.get(0).get("currentAmount").decimalValue()).isEqualByComparingTo("250.00");
        assertThat(savedGoals.get(0).get("progressPercent").decimalValue()).isEqualByComparingTo("25.0");
        assertThat(get("/api/goals/" + goalId + "/contributions", bobAccess, HttpStatus.NOT_FOUND).get("status").asInt()).isEqualTo(404);
        assertThat(get("/api/transactions/balance", aliceAccess, HttpStatus.OK).get("balance").decimalValue())
                .isEqualByComparingTo("4720.00"); // aportes virtuais não entram no saldo

        var firstContribution = CompletableFuture.supplyAsync(() -> sendUnchecked("POST", "/api/goals/" + goalId + "/contributions",
                Map.of("amount", new BigDecimal("400.00")), aliceAccess));
        var secondContribution = CompletableFuture.supplyAsync(() -> sendUnchecked("POST", "/api/goals/" + goalId + "/contributions",
                Map.of("amount", new BigDecimal("400.00")), aliceAccess));
        int firstStatus = firstContribution.get().statusCode();
        int secondStatus = secondContribution.get().statusCode();
        assertThat(new int[]{firstStatus, secondStatus}).containsExactlyInAnyOrder(
                HttpStatus.CREATED.value(), HttpStatus.BAD_REQUEST.value());

        JsonNode budget = post("/api/budgets", aliceAccess, Map.of("categoryId", categoryId, "month", "2026-01",
                "limitAmount", new BigDecimal("250.00")), HttpStatus.CREATED);
        assertThat(budget.get("spentAmount").decimalValue()).isEqualByComparingTo("280.25");
        assertThat(budget.get("overLimit").asBoolean()).isTrue();
        assertThat(get("/api/budgets?month=2026-01", bobAccess, HttpStatus.OK)).isEmpty();
        assertThat(get("/api/budgets?month=2026-01", aliceAccess, HttpStatus.OK)).hasSize(1);
        JsonNode updatedBudget = put("/api/budgets/" + budget.get("id").asLong(), aliceAccess,
                Map.of("categoryId", categoryId, "month", "2026-01", "limitAmount", new BigDecimal("300.00")), HttpStatus.OK);
        assertThat(updatedBudget.get("nearLimit").asBoolean()).isTrue();
        send("DELETE", "/api/budgets/" + budget.get("id").asLong(), null, aliceAccess);
        assertThat(get("/api/budgets?month=2026-01", aliceAccess, HttpStatus.OK)).isEmpty();
        JsonNode updatedGoal = put("/api/goals/" + goalId, aliceAccess,
                Map.of("name", "Reserva revisada", "description", "Plano atualizado", "targetAmount", new BigDecimal("1200.00"),
                        "dueDate", "2027-01-31"), HttpStatus.OK);
        assertThat(updatedGoal.get("currentAmount").decimalValue()).isEqualByComparingTo("650.00");
        put("/api/goals/" + goalId, aliceAccess,
                Map.of("name", "Meta inválida", "targetAmount", new BigDecimal("200.00")), HttpStatus.BAD_REQUEST);
        JsonNode contributionHistory = get("/api/goals/" + goalId + "/contributions", aliceAccess, HttpStatus.OK);
        assertThat(contributionHistory).hasSize(2);
        assertThat(contributionHistory.toString()).contains("Primeiro aporte");
        send("DELETE", "/api/goals/" + goalId, null, aliceAccess);
        assertThat(get("/api/goals", aliceAccess, HttpStatus.OK)).isEmpty();
        assertThat(get("/api/transactions?sort=password,desc", aliceAccess, HttpStatus.BAD_REQUEST)
                .get("status").asInt()).isEqualTo(400);

        JsonNode rotated = post("/api/auth/refresh", null, Map.of("refreshToken", aliceRefresh), HttpStatus.OK);
        assertThat(get("/api/transactions/balance", aliceAccess, HttpStatus.UNAUTHORIZED)).isNotNull();
        String rotatedAccess = rotated.get("token").asText();
        assertThat(get("/api/transactions/balance", rotatedAccess, HttpStatus.OK)).isNotNull();
        post("/api/auth/refresh", null, Map.of("refreshToken", aliceRefresh), HttpStatus.UNAUTHORIZED);
        assertThat(get("/api/transactions/balance", rotatedAccess, HttpStatus.UNAUTHORIZED)).isNotNull();
        post("/api/auth/logout", null, Map.of("refreshToken", bobSession.get("refreshToken").asText()), HttpStatus.NO_CONTENT);
        assertThat(get("/api/transactions/balance", bobAccess, HttpStatus.UNAUTHORIZED)).isNotNull();
    }

    @Test
    void loginAttemptsAreRateLimitedAndBadCredentialsAreGeneric() throws Exception {
        String email = "rate-" + System.nanoTime() + "@example.test";
        register(email);
        for (int i = 0; i < 5; i++) {
            HttpResponse<String> response = send("POST", "/api/auth/login",
                    Map.of("email", email, "password", "wrong-password"), null);
            assertThat(response.statusCode()).isEqualTo(HttpStatus.UNAUTHORIZED.value());
            assertThat(response.body()).contains("E-mail ou senha inválidos");
        }
        HttpResponse<String> blocked = send("POST", "/api/auth/login",
                Map.of("email", email, "password", "wrong-password"), null);
        assertThat(blocked.statusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS.value());
    }

    @Test
    void browserRefreshCookieIsHttpOnlySecureAndRotatesWithoutReturningRefreshToken() throws Exception {
        String email = "web-" + System.nanoTime() + "@example.test";
        register(email);
        assertThat(sendWeb("POST", "/api/auth/refresh", null, null).statusCode()).isEqualTo(HttpStatus.UNAUTHORIZED.value());
        HttpResponse<String> login = sendWeb("POST", "/api/auth/login", Map.of("email", email, "password", "secure-pass-123"), null);
        assertThat(login.statusCode()).isEqualTo(HttpStatus.OK.value());
        assertThat(login.headers().firstValue("cache-control").orElse("")).isEqualTo("no-store");
        assertThat(login.body()).contains("\"refreshToken\":null");
        String cookie = login.headers().firstValue("set-cookie").orElseThrow();
        assertThat(cookie).contains("HttpOnly", "Secure", "SameSite=Strict", "Path=/api/auth");
        String cookiePair = cookie.split(";", 2)[0];
        String oldAccess = json.readTree(login.body()).get("token").asText();

        HttpResponse<String> refresh = sendWeb("POST", "/api/auth/refresh", null, cookiePair);
        assertThat(refresh.statusCode()).isEqualTo(HttpStatus.OK.value());
        assertThat(refresh.body()).contains("\"refreshToken\":null");
        String renewedCookie = refresh.headers().firstValue("set-cookie").orElseThrow().split(";", 2)[0];
        String newAccess = json.readTree(refresh.body()).get("token").asText();
        assertThat(get("/api/transactions/balance", oldAccess, HttpStatus.UNAUTHORIZED)).isNotNull();
        assertThat(get("/api/users/me", newAccess, HttpStatus.OK)).isNotNull();
        HttpResponse<String> logout = sendWeb("POST", "/api/auth/logout", null, renewedCookie);
        assertThat(logout.statusCode()).isEqualTo(HttpStatus.NO_CONTENT.value());
        assertThat(logout.headers().firstValue("set-cookie").orElseThrow()).contains("Max-Age=0");
        assertThat(get("/api/users/me", newAccess, HttpStatus.UNAUTHORIZED)).isNotNull();
    }

    @Test
    void flywayAdoptsExistingSchemaWithoutRemovingUserData() throws Exception {
        String schema = "legacy_schema_test";
        try (var connection = DriverManager.getConnection(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
             Statement sql = connection.createStatement()) {
            sql.execute("CREATE SCHEMA " + schema);
            sql.execute("CREATE TABLE " + schema + ".users (id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, " +
                    "name VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL, " +
                    "created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP)");
            sql.execute("CREATE TABLE " + schema + ".categories (id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, " +
                    "name VARCHAR(80) NOT NULL, description VARCHAR(255), user_id BIGINT NOT NULL REFERENCES " + schema + ".users(id), " +
                    "CONSTRAINT uk_categories_user_name UNIQUE(user_id, name))");
            sql.execute("CREATE TABLE " + schema + ".transactions (id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, " +
                    "description VARCHAR(150) NOT NULL, amount NUMERIC(15,2) NOT NULL, type VARCHAR(10) NOT NULL, " +
                    "transaction_date DATE NOT NULL, category_id BIGINT NOT NULL REFERENCES " + schema + ".categories(id), " +
                    "user_id BIGINT NOT NULL REFERENCES " + schema + ".users(id))");
            sql.execute("INSERT INTO " + schema + ".users(name,email,password_hash) VALUES ('Legacy','legacy@example.test','hash')");
            sql.execute("INSERT INTO " + schema + ".categories(name,user_id) VALUES ('Existente',1)");
            sql.execute("INSERT INTO " + schema + ".transactions(description,amount,type,transaction_date,category_id,user_id) " +
                    "VALUES ('Saldo preservado',123.45,'INCOME','2026-02-01',1,1)");
        }

        Flyway.configure().dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .schemas(schema).defaultSchema(schema).baselineOnMigrate(true).baselineVersion("0").load().migrate();

        try (var connection = DriverManager.getConnection(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
             Statement sql = connection.createStatement()) {
            try (ResultSet rows = sql.executeQuery("SELECT count(*) FROM " + schema + ".transactions")) {
                rows.next();
                assertThat(rows.getLong(1)).isEqualTo(1);
            }
            try (ResultSet rows = sql.executeQuery("SELECT count(*) FROM " + schema + ".refresh_tokens")) {
                rows.next();
                assertThat(rows.getLong(1)).isZero();
            }
        }
    }

    private void register(String email) throws Exception {
        HttpResponse<String> response = send("POST", "/api/auth/register",
                Map.of("name", "Test User", "email", email, "password", "secure-pass-123"), null);
        assertThat(response.statusCode()).isEqualTo(HttpStatus.CREATED.value());
    }

    private JsonNode login(String email) throws Exception {
        HttpResponse<String> response = send("POST", "/api/auth/login",
                Map.of("email", email, "password", "secure-pass-123"), null);
        assertThat(response.statusCode()).isEqualTo(HttpStatus.OK.value());
        return json.readTree(response.body());
    }

    private JsonNode post(String path, String token, Object body, HttpStatus expected) throws Exception {
        HttpResponse<String> response = send("POST", path, body, token);
        assertThat(response.statusCode()).isEqualTo(expected.value());
        return response.body() == null || response.body().isBlank() ? json.createObjectNode() : json.readTree(response.body());
    }

    private JsonNode get(String path, String token, HttpStatus expected) throws Exception {
        HttpResponse<String> response = send("GET", path, null, token);
        assertThat(response.statusCode()).isEqualTo(expected.value());
        return response.body() == null || response.body().isBlank() ? json.createObjectNode() : json.readTree(response.body());
    }

    private JsonNode put(String path, String token, Object body, HttpStatus expected) throws Exception {
        HttpResponse<String> response = send("PUT", path, body, token);
        assertThat(response.statusCode()).isEqualTo(expected.value());
        return response.body() == null || response.body().isBlank() ? json.createObjectNode() : json.readTree(response.body());
    }

    private HttpResponse<String> sendWeb(String method, String path, Object body, String cookie) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(url(path)))
                .header("Content-Type", "application/json")
                .header("X-Client-Platform", "web");
        if (cookie != null) request.header("Cookie", cookie);
        if (body == null) request.method(method, HttpRequest.BodyPublishers.noBody());
        else request.method(method, HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> send(String method, String path, Object body, String token) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(url(path)))
                .header("Content-Type", "application/json");
        if (token != null) request.header("Authorization", "Bearer " + token);
        if (body == null) request.method(method, HttpRequest.BodyPublishers.noBody());
        else request.method(method, HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> sendUnchecked(String method, String path, Object body, String token) {
        try { return send(method, path, body, token); }
        catch (Exception exception) { throw new IllegalStateException(exception); }
    }

    private String url(String path) { return "http://localhost:" + port + path; }
}
