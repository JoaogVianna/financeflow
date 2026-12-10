# syntax=docker/dockerfile:1.7
FROM maven:3.9.9-eclipse-temurin-21-alpine AS build
WORKDIR /workspace
COPY backend/pom.xml ./pom.xml
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp dependency:go-offline
COPY backend/src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp package -DskipTests && \
    java -Djarmode=tools -jar target/financeflow-0.0.1-SNAPSHOT.jar extract --layers --destination /layers

FROM eclipse-temurin:21-jre-alpine AS runtime
RUN addgroup -S financeflow && adduser -S financeflow -G financeflow
WORKDIR /app
COPY --from=build --chown=financeflow:financeflow /layers/dependencies/ ./
COPY --from=build --chown=financeflow:financeflow /layers/spring-boot-loader/ ./
COPY --from=build --chown=financeflow:financeflow /layers/snapshot-dependencies/ ./
COPY --from=build --chown=financeflow:financeflow /layers/application/ ./
USER financeflow
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "org.springframework.boot.loader.launch.JarLauncher"]
