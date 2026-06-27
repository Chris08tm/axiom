FROM maven:3.9-eclipse-temurin-17 AS build

WORKDIR /app

COPY pom.xml ./
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -DskipTests package

FROM eclipse-temurin:17-jre

WORKDIR /app

COPY --from=build /app/target/axiom-backend-0.0.1-SNAPSHOT.jar app.jar

ENV PORT=4000
EXPOSE 4000

CMD ["java", "-jar", "app.jar"]
