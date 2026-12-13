# seeds-backend

Backend API for **Seeds**, built with [NestJS](https://nestjs.com) 12 and TypeScript.

![Node](https://img.shields.io/badge/node-%3E%3D24-339933?logo=node.js&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-proprietary-lightgrey)

## Contents

- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Running with Docker](#running-with-docker)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [API documentation](#api-documentation)
- [Testing](#testing)
- [Conventions](#conventions)
- [Observability](#observability)
- [Contributing](#contributing)
- [License](#license)

## Tech stack

| Area | Choice |
| --- | --- |
| Runtime | Node.js 24+, ES modules |
| Framework | NestJS 12 (Express adapter) |
| Language | TypeScript 6, `strict` mode |
| Validation | `class-validator` and `class-transformer`, through a global `ValidationPipe` |
| API docs | `@nestjs/swagger` (OpenAPI) |
| Configuration | `@nestjs/config` |
| Testing | Vitest and Supertest |
| Lint and format | oxlint and Prettier |
| Observability | NestJS Observe |

## Getting started

### Prerequisites

- Node.js 24 or later
- npm 11 or later

### Install and run

```bash
git clone <repository-url>
cd seeds-backend
npm install
npm run start:dev
```

The server starts on `http://localhost:3000` and reloads when you change a file.

## Running with Docker

You need [Docker](https://docs.docker.com/get-docker/) with Compose v2 (`docker compose`, not `docker-compose`). You also need a `.env` file in the project root. See [Configuration](#configuration).

### Docker Compose (recommended)

```bash
docker compose up -d --build
```

The API is available at `http://localhost:3000`. To use a different host port, set `PORT` in `.env`. Inside the container the app always listens on `3000`.

| Command | Description |
| --- | --- |
| `docker compose up -d --build` | Build the image and start the container in the background |
| `docker compose ps` | Show container status. The status shows `healthy` once the app responds. |
| `docker compose logs -f api` | Follow the logs |
| `docker compose down` | Stop and remove the container |

Run `docker compose up -d --build` again after you change the code. The container does not reload on its own. For day-to-day development, use `npm run start:dev`.

### Docker CLI

```bash
docker build -t seeds-backend .
docker run -d --name seeds-backend -p 3000:3000 --env-file .env seeds-backend
```

### About the image

- It uses a multi-stage build on `node:24-alpine`. The final image contains only the compiled `dist/` and production dependencies.
- It runs as the non-root `node` user.
- A health check calls `GET /` every 30 seconds.
- `.dockerignore` keeps `.env` out of the image. Secrets are passed in when the container starts, never at build time.

## Configuration

The app reads environment variables from a `.env` file in the project root. The file is git-ignored. Never commit it.

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | HTTP port. Defaults to `3000`. |
| `OBSERVE_APP_KEY` | No | NestJS Observe app key. Telemetry is off until this is set. |
| `OBSERVE_APP_SECRET` | No | NestJS Observe app secret. |

The following groups are reserved in `.env` for integrations that the code does not use yet: Microsoft identity (`APPLICATION_ID`, `DIRECTORY_ID`), Supabase (`USERNAME`, `PASSWORD`, `CONNECTION_STRING`), OAuth 2.0, Stripe, AWS and email. When you wire one up, add its variables to this table.

Ask a maintainer for the values you need.

## Scripts

| Command | Description |
| --- | --- |
| `npm run start:dev` | Start in watch mode for local development |
| `npm run start:debug` | Start in watch mode with the Node inspector attached |
| `npm run build` | Compile to `dist/` |
| `npm run start:prod` | Run the compiled build |
| `npm test` | Run unit tests |
| `npm run test:watch` | Run unit tests in watch mode |
| `npm run test:cov` | Run unit tests with a coverage report |
| `npm run test:e2e` | Run end-to-end tests |
| `npm run lint` | Lint `src/` and `test/` with oxlint |
| `npm run format` | Format code with Prettier |

## Project structure

```text
src/
├── main.ts              # Bootstrap: global pipes, Swagger, HTTP listener
├── app.module.ts        # Root module that imports every feature module
├── app.controller.ts    # Health-style root route (GET /)
├── auth/                # Authentication module (stub)
└── users/               # Users module (stub)
    ├── dto/             # Request body shapes and validation rules
    ├── entities/        # Domain models
    ├── users.controller.ts
    ├── users.service.ts
    └── users.module.ts
test/
└── app.e2e-spec.ts      # End-to-end tests
```

Each feature lives in its own folder under `src/` with a module, a controller and a service. Controllers handle HTTP only. Business logic belongs in services.

## API documentation

Interactive OpenAPI docs are served at **http://localhost:3000/docs** while the app is running. You can send requests to every endpoint from that page.

## Testing

```bash
npm test             # unit tests
npm run test:e2e     # end-to-end tests
npm run test:cov     # coverage
```

- Unit tests sit next to the code they test, as `*.spec.ts`.
- End-to-end tests live in `test/`, as `*.e2e-spec.ts`.
- Tests use Vitest, so mocks are `vi.fn()`, not `jest.fn()`.

## Conventions

- **ES modules.** Relative imports end in `.js`, even from `.ts` files: `import { UsersService } from './users.service.js'`. `__dirname` is not available. Use `import.meta.dirname`.
- **Validation.** Every request body is a DTO class with `class-validator` decorators. The global `ValidationPipe` strips unknown fields and rejects requests that contain them with `400 Bad Request`.
- **Errors.** Throw Nest HTTP exceptions such as `NotFoundException` or `BadRequestException` from services. Do not build error responses by hand.
- **Generating code.** Use the Nest CLI so new files follow the same layout:
  ```bash
  npx nest g resource <name>
  ```

## Observability

The app reports traces, errors, logs and metrics to [NestJS Observe](https://observe.nestjs.com) through `ObserveModule` in `src/app.module.ts`. To link your local environment, run:

```bash
npx @nestjs/observe link
```

Approve the code in your browser. The command writes `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` to `.env`.

## Contributing

1. Create a branch from `main`, for example `feat/user-profile` or `fix/login-timeout`.
2. Write commit messages in the [Conventional Commits](https://www.conventionalcommits.org) format, for example `feat(users): add profile endpoint`.
3. Before you open a pull request, make sure these pass:
   ```bash
   npm run lint
   npm test
   npm run build
   ```
4. Open a pull request against `main` and request a review.

## License

Proprietary. All rights reserved. This code may not be used, copied or distributed without permission.
