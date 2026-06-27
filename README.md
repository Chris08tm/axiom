# Axiom

Listing analysis tracker for evaluating rental viability and future resale profit potential.

## Run With Docker

Prerequisite: Docker Desktop or a running Docker daemon.

```sh
docker compose up --build
```

Services:

- UI: http://localhost:5173
- Backend API: http://localhost:4000
- Backend health: http://localhost:4000/health

Stop the stack:

```sh
docker compose down
```

The backend currently uses in-memory storage, so listings reset when the backend container restarts.

