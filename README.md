# WaterWise

**Smart Water Utility & Infrastructure Operations Platform**

WaterWise provides a secure workspace foundation for municipal water utilities, water districts and infrastructure operators coordinating water assets, service zones, consumption, quality checks, leakage response and field maintenance.

## Milestone 1 — Enterprise foundation

- React + TypeScript + Vite web application and responsive utility-operations shell
- Express + TypeScript API, MongoDB/Mongoose configuration and Zod environment validation
- Helmet, explicit CORS, bounded JSON parsing, health endpoint and centralized errors
- Dockerfiles, Docker Compose and GitHub Actions CI

## Milestone 2 — Identity & utility tenant access

- Individual user accounts with normalized unique email and bcrypt password hashing
- Short-lived issuer/audience-bound JWT access tokens
- Opaque refresh tokens stored as SHA-256 digests, HttpOnly cookie delivery, rotation, logout, logout-all and refresh-reuse family revocation
- Organization and membership models with database-enforced uniqueness and supporting indexes
- Utility roles: owner, utility administrator, operations manager, field technician, water-quality officer, customer-service agent, auditor and read-only analyst
- Server-derived membership checks and centralized permission middleware; client-provided organization IDs or roles are never authorization context
- Organization creation, membership listing and controlled addition/removal of existing accounts
- Last-active-owner safeguards, auth rate limiting, trusted-Origin checks for cookie refresh/logout, and protected profile endpoints
- React sign-in/registration, session bootstrap, utility workspace chooser and role-aware membership display

## Local development

Requirements: Node.js 20.18+ and MongoDB 7+.

```bash
cp .env.example .env
# Set JWT_SECRET to a random secret of at least 32 characters.
npm install
npm run dev
```

Web: http://localhost:5173  
API: http://localhost:4000/api/v1  
Health: http://localhost:4000/api/v1/health

## Validation

```bash
npm run typecheck
npm test
npm run build
```

## Security configuration

Set a unique high-entropy `JWT_SECRET` in every environment. Production startup rejects the development placeholder. Set `COOKIE_SECURE=true` behind HTTPS and configure `CLIENT_ORIGIN` to the exact trusted frontend origin. Never commit real secrets or use local demo credentials in a shared environment.

## Scope boundaries

This milestone does not include email invitation delivery, SSO, MFA, owner transfer, utility asset records, service-zone assignments, live SCADA/IoT ingestion, billing execution, water-quality certification or predictive leak detection. Member addition is limited to already registered active accounts. Domain data and field-zone scoping arrive in later milestones. No live customer or operational data is included.
