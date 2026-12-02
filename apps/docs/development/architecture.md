# Architecture & Workflow

Ghostfolio is an **[Nx](https://nx.dev)** TypeScript monorepo combining a [NestJS](https://nestjs.com) API, an [Angular](https://angular.dev) 22 client, shared libraries, and this [VitePress](https://vitepress.dev) documentation app.

## Workspace Layout

| Path          | Stack                                                                                                                                    | Role                                                        |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `apps/api`    | [NestJS](https://nestjs.com) 11, [Prisma](https://www.prisma.io) 7 (PostgreSQL), [Bull](https://optimalbits.github.io/bull/) (Redis)     | REST API, MCP server, background workers, static asset host |
| `apps/client` | [Angular](https://angular.dev) 22, [Angular Material](https://material.angular.io) (M3), [Bootstrap](https://getbootstrap.com) utilities | Web app & PWA (compiled across 15 locales in production)    |
| `apps/docs`   | [VitePress](https://vitepress.dev)                                                                                                       | Technical documentation served at `/docs`                   |
| `libs/common` | TypeScript, [Vitest](https://vitest.dev)                                                                                                 | Shared types, helpers, routes, config constants             |
| `libs/ui`     | Angular 22, [Storybook](https://storybook.js.org) ([Vite](https://vite.dev))                                                             | Reusable UI components & Storybook                          |

## Local Development

```bash
# 1. Start PostgreSQL & Redis
docker compose -f docker/docker-compose.dev.yml up -d

# 2. Initialize database schema & seed
npm run database:setup

# 3. Run services in separate terminals
npm run start:server     # NestJS API (watch mode)
npm run start:client     # Angular client (https://localhost:4200/en)
npm run start:docs       # VitePress docs (http://localhost:5173/docs/)
npm run start:storybook  # UI Storybook (Vite)
```

### Local HTTPS Certificates

`start:client` runs via `@angular/build:dev-server` (pinning `PORT=4200` in `apps/client/.env.serve` so a root `.env` `PORT` does not override it) and expects self-signed certs for `https://localhost:4200`:

```bash
openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout apps/client/localhost.pem \
  -out apps/client/localhost.cert -days 365 \
  -subj "/C=CH/ST=State/L=City/O=Organization/OU=Unit/CN=localhost"
```

## Testing, Building & Linting

- `libs/common` runs on **[Vitest](https://vitest.dev)**; `apps/api`, `apps/client`, and `libs/ui` run on **[Jest](https://jestjs.io)**.
- Run all tests: `npm test` (loads `.env.example` via `dotenv-cli`).
- Targeted runs: `npm run test:api`, `npm run test:common`, `npm run test:ui`, or `npx nx test client`.
- Type-check all projects: `npm run typecheck`.
- Build documentation: `npm run build:docs` (outputs to `dist/apps/docs`).

## Internationalization (i18n) & PWA

- **15 Compiled Locales:** `en` plus 14 `.xlf` translation bundles (`ca`, `de`, `es`, `fr`, `it`, `ja`, `ko`, `nl`, `pl`, `pt`, `sv`, `tr`, `uk`, `zh`) in `apps/client/src/locales/`.
- **Extracting strings:** Run `npm run extract-locales` (`ng-extract-i18n-merge`) after adding or editing translatable strings.
- **Locale routing:** In production, `GET`/`HEAD` requests to `/` are redirected (`301`) to `/{lang}` based on the request's `Accept-Language` header, and `/oauth/authorize` is redirected (`302`) to `/{lang}/oauth/authorize` while preserving query parameters.
- **PWA:** The Angular client registers an Angular Service Worker (`apps/client/ngsw-config.json`) in production builds.

## Documentation Hosting & Sitemap

- `apps/docs` builds static HTML into `dist/apps/docs` and emits a `pages.json` route manifest via VitePress `buildEnd`.
- `apps/api` mounts `dist/apps/docs` at `/docs` via `ServeStaticModule` (with `extensions: ['html']` for clean URLs), excludes `/docs` from the Angular HTML template middleware, and reads `dist/apps/docs/pages.json` once at startup to include all documentation URLs in `/sitemap.xml`.

## Database Workflow (Prisma)

Ghostfolio uses Prisma 7 with `@prisma/adapter-pg` and `.config/prisma.ts`:

- **Prototyping:** `npm run database:push`
- **Create a migration:** `npm run prisma -- migrate dev --name <migration_name>`
- **Inspect data:** `npm run database:gui` (Prisma Studio)

## Experimental Feature Flags (UI/API)

User-level experimental features are gated behind `user.settings.isExperimentalFeatures`:

- **Frontend:** `@if (user?.settings?.isExperimentalFeatures) { ... }`
- **Backend:** Permissions are added or stripped dynamically in `UserService` (e.g., granting `accessAdminControlBullBoard` or `enableGhostfolioAi`), and individual controllers can also check `user.settings.settings.isExperimentalFeatures` directly.
