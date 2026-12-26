# Multi-stage Dockerfile for Render deployment (Java 17 + Maven)
FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app

# Cache dependencies first for faster rebuilds
COPY pom.xml .
RUN mvn -B dependency:go-offline

# Copy source and package executable Spring Boot JAR
COPY src ./src
RUN mvn -B clean package -DskipTests

# Lightweight runtime stage
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

RUN addgroup -S krikbuzz && adduser -S krikbuzz -G krikbuzz
COPY --from=build /app/target/krikbuzz-live-backend-1.0.0.jar app.jar
RUN chown krikbuzz:krikbuzz app.jar

USER krikbuzz
EXPOSE 8080

ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -XX:+UseG1GC"
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
