FROM docker.io/library/maven:3.10.3-eclipse-temurin-17 AS build
WORKDIR /build
COPY pom.xml ./
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp -DskipTests package

FROM docker.io/library/eclipse-temurin:17.0.21.1_2-jre-resolute
WORKDIR /app
COPY --from=build /build/target/prestamos-backend-1.0.0.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
