FROM docker.io/library/maven:3.10.3-eclipse-temurin-17@sha256:82f665df438fc87e2e50e7d04c347f3574125fceb384b7864942ecfffd3113d1 AS build
WORKDIR /build
COPY pom.xml ./
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp -DskipTests package

FROM docker.io/library/eclipse-temurin:17.0.21.1_2-jre-resolute@sha256:56f93f071f9d14ff2994654fffae14db6d0d875f6cf13f50ec4ebf4e73ba6738
WORKDIR /app
COPY --from=build /build/target/prestamos-backend-1.0.0.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
