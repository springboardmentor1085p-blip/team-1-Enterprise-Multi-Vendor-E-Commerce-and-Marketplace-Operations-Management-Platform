# ==============================================================================
# Multi-stage Dockerfile for ShopStack Backend (Spring Boot 3 / Java 21)
# ==============================================================================

# Stage 1: Build JAR using Maven and OpenJDK 21
FROM maven:3.9.9-eclipse-temurin-21-alpine AS builder
WORKDIR /app

# Copy Maven POM and source files
COPY pom.xml .
COPY src ./src

# Build production JAR (skipping unit tests during container image assembly)
RUN mvn clean package -DskipTests

# Stage 2: Minimal Production JRE Runtime
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Create a non-privileged system user for container security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

# Copy executable jar from builder stage
COPY --from=builder /app/target/*.jar app.jar

# Expose Spring Boot HTTP port
EXPOSE 8080

# Configure JVM memory and entrypoint
ENV JAVA_OPTS="-Xms256m -Xmx512m -XX:+UseG1GC"
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
