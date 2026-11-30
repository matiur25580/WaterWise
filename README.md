# WaterWise

**Smart Water Utility & Infrastructure Operations Platform**

WaterWise is a workspace foundation for municipal water utilities, water districts and infrastructure operators coordinating water assets, service zones, consumption, quality checks, leakage response and field maintenance.

## Milestone 1 — Enterprise foundation

This milestone establishes a TypeScript MERN monorepo with:
- React + TypeScript + Vite web application and responsive utility-operations shell
- Express + TypeScript API with versioned routes and consistent error responses
- MongoDB/Mongoose connection configuration and Zod environment validation
- Helmet, explicit CORS origin, bounded JSON request bodies and disabled Express fingerprint
- Health endpoint, API tests, Dockerfiles and Docker Compose
- GitHub Actions validation for typecheck, API tests and production builds

## Repository layout

```text
apps/
  api/   Express API, configuration, middleware and tests
  web/   React/Vite application
docs/    Product and milestone decisions
```

## Local development

Requirements: Node.js 20.18+ and MongoDB 7+.

```bash
cp .env.example .env
npm install
npm run dev
```

Web: http://localhost:5173  
API: http://localhost:4000/api/v1  
Health: http://localhost:4000/api/v1/health

Or start the containerized stack:

```bash
docker compose up --build
```

## Validation

```bash
npm run typecheck
npm test
npm run build
```

## Security and product boundaries

This milestone does **not** implement authentication, organization membership, RBAC, tenant isolation, asset records, live sensor/SCADA ingestion, billing, water-quality certification or predictive leak detection. Do not expose this foundation as a production utility system. Milestone 2 is planned separately and must implement server-derived tenant context and least-privilege utility roles before tenant data is introduced.

No live customer or operational data is included.
