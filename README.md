# IncidentLens Backend

The backend control plane for IncidentLens, an AI-assisted production incident investigation platform.

## 🎯 Core Philosophy

This API is built on a strict **Evidence-First** architecture. The AI layer acts *only* as a reasoning engine over structured, deterministic evidence. It never hallucinates root causes from raw telemetry.

## 🛠️ Technology Stack

- **Runtime:** Node.js 22.x
- **Framework:** NestJS 11 (Modular Monolith)
- **HTTP Adapter:** Fastify (for high-throughput telemetry ingestion)
- **Database:** PostgreSQL 16 (Neon) via Prisma ORM
- **Event Streaming:** Apache Kafka (KRaft mode)
- **Validation:** Zod
- **Testing:** Vitest, Testcontainers

## 📂 Architecture

The backend is structured as a modular monolith to prioritize explicit boundaries and maintainability.

```text
src/
├── auth/           # Authentication & RBAC
├── organizations/  # Multi-tenant isolation
├── incidents/      # Incident state & timeline
├── telemetry/      # Ingestion & processing
├── correlations/   # Event correlation engine
├── investigations/ # Evidence builder & AI reasoning
└── prisma/         # Database client & schema
```

## 🚀 Getting Started

### Prerequisites

- Node.js >= 22.14.0
- npm >= 10.9.2
- Docker (for local Kafka/Redis)
- Neon PostgreSQL account

### Installation

```bash
npm install
cp .env.example .env
# Fill in your Neon DATABASE_URL and DIRECT_URL in .env
npx prisma migrate dev
npm run start:dev
```

## 🛡️ Engineering Standards

- Strict TypeScript (no `any`).
- Exact dependency versions (no `--force` or `--legacy-peer-deps`).
- Fail-fast environment validation.
- Comprehensive unit and integration tests.