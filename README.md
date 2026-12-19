<div align="center">

# 🔍 IncidentLens

**AI-assisted, event-driven incident investigation and observability platform.**

Ingest OpenTelemetry traces, compute real-time performance metrics, correlate errors with active incidents, and let an LLM generate **evidence-based** root cause hypotheses.

[![CI](https://github.com/Ranjan659/incidentlens-be/actions/workflows/ci.yml/badge.svg)](https://github.com/Ranjan659/incidentlens-be/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js_15-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Kafka](https://img.shields.io/badge/Apache_Kafka-231F20?logo=apachekafka&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)
![OpenTelemetry](https://img.shields.io/badge/OpenTelemetry-425CC7?logo=opentelemetry&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

</div>

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
- [Configuration](#-configuration)
- [Running Tests](#-running-tests)
- [Testing the Pipeline](#-testing-the-pipeline)
- [API Overview](#-api-overview)
- [Project Structure](#-project-structure)
- [Engineering Challenges Solved](#-engineering-challenges-solved)
- [Troubleshooting](#-troubleshooting)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🧭 Overview

During an incident, engineers waste precious minutes jumping between dashboards, logs, and deployment history. **IncidentLens** brings that context into one place:

1. Services emit **OpenTelemetry traces**.
2. Traces flow through **Kafka** into a **NestJS** consumer, which validates every message before processing it.
3. A **metrics engine** computes latency percentiles and error rates.
4. A **correlation engine** links 5xx errors to open incidents.
5. An **anomaly detector** opens an incident automatically when latency or error rate crosses a threshold, and alerts **Slack**.
6. **GitHub deployment webhooks** tag incidents with recent commits.
7. An **LLM**, constrained by a strict schema, proposes root causes grounded in the collected data, and can generate a post-mortem once the incident is over.

> This repository is the **backend**. The Next.js dashboard lives in a separate repository; everything in this README (API, pipeline, tests) works without it.

---

## ✨ Key Features

| Feature | Description |
| --- | --- |
| **Event-Driven Telemetry Pipeline** | Ingests OTLP traces via OpenTelemetry Collector → Apache Kafka → NestJS consumer. |
| **Input Validation** | Every Kafka message is checked against the OTLP/JSON structure (hex trace/span IDs, uint64 timestamps, single-typed attribute values) before it reaches the metrics or correlation engines. Malformed messages are logged and dropped without stopping the consumer. |
| **Custom Metrics Engine** | Calculates real-time **p50 / p95 / p99** latency and error rates, stored in a time-series optimized PostgreSQL schema. |
| **Automatic Correlation** | Detects HTTP 5xx errors (or OTel error status) in incoming traces and appends `CORRELATION_HINT` events to active incident timelines, scoped per organization. |
| **Anomaly Detection** | A scheduled job runs every 5 minutes and automatically opens an incident when p95 latency exceeds 1000 ms or the error rate exceeds 5% (thresholds are constants in the code). |
| **Slack Alerts** | Posts incident updates to a Slack channel through an incoming webhook. Leave the URL empty to disable. |
| **Evidence-First AI Reasoning** | Uses OpenRouter with strict **Zod** schema validation to produce root-cause hypotheses grounded in quantitative metrics, reducing hallucinations. |
| **AI Post-Mortems** | Generates a structured post-mortem from the incident timeline, stores it in the database, and also publishes it to IPFS when a node is available. |
| **CI/CD Integration** | Listens to GitHub Deployment webhooks and tags incidents with recent commit hashes, giving the AI deployment context. |
| **Self-Observability** | Exposes Prometheus metrics for the service itself; Prometheus and Grafana are included in Docker Compose. |
| **Modern Dashboard** | Separate Next.js 15 frontend with Recharts latency trends and an interactive, color-coded incident timeline. |

---

## 🏗️ Architecture

```mermaid
flowchart TD
    A["External Services"] -->|"OTLP HTTP/gRPC"| B["OpenTelemetry Collector"]
    B -->|"Batches & routes"| C[("Apache Kafka<br/>topic: telemetry.events")]
    C -->|"KafkaJS consumer"| D["NestJS Backend"]

    subgraph D_inner ["NestJS Backend"]
        D1["Metrics Engine<br/>p50 / p95 / p99, error rates"]
        D2["Correlation Engine<br/>links errors to incidents"]
        D3["AI Reasoning Layer<br/>OpenRouter + Zod validation"]
        D4["GitHub Webhook Handler<br/>deployment tracking"]
        D5["Anomaly Detection<br/>5-min cron, auto-opens incidents"]
    end

    D --> D1
    D --> D2
    D --> D3
    D --> D4
    D --> D5
    D5 -->|"alerts"| S["Slack"]

    D1 & D2 & D3 & D4 & D5 -->|"Prisma ORM"| E[("PostgreSQL")]
    E -->|"REST API"| F["Next.js 15 Frontend"]
```

<details>
<summary>Plain-text version</summary>

```text
[External Services]
       │ (OTLP HTTP/gRPC)
       ▼
[OpenTelemetry Collector] ──(Batches & Routes)──▶ [Apache Kafka: telemetry.events]
                                                        │
                                                        ▼ (KafkaJS Consumer + payload validation)
                                                 [NestJS Backend]
                                                 ├─▶ Metrics Engine (p95, error rates)
                                                 ├─▶ Correlation Engine (links errors to incidents)
                                                 ├─▶ AI Reasoning Layer (OpenRouter + Zod)
                                                 ├─▶ GitHub Webhook Handler (deployments)
                                                 └─▶ Anomaly Detection (cron) ──▶ [Slack]
                                                        │
                                                        ▼ (Prisma ORM)
                                                 [PostgreSQL]
                                                        │
                                                        ▼ (REST API)
                                                 [Next.js 15 Frontend]
```

</details>

---

## 🛠️ Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | NestJS (Fastify adapter), TypeScript, Prisma ORM, KafkaJS |
| **Frontend** | Next.js 15 (App Router), React, Tailwind CSS, Recharts (separate repository) |
| **Infrastructure** | Docker, Docker Compose, Apache Kafka, OpenTelemetry Collector, Prometheus, Grafana, IPFS, starter Kubernetes manifests (`k8s/`, work in progress) |
| **Database** | PostgreSQL (local via Docker Compose, or any hosted instance such as Neon) |
| **AI / ML** | OpenRouter API, OpenAI SDK, Zod (structured output validation) |
| **Testing & CI** | Jest, ts-jest, ESLint, Prettier, GitHub Actions |

---

## ⚙️ Getting Started

### Prerequisites

- **Node.js** 20+
- **Docker** and **Docker Compose**
- An **[OpenRouter](https://openrouter.ai/) API key** (the app will not start without one)

No external database is needed: Docker Compose provides Postgres.

### 1. Clone and install

```bash
git clone https://github.com/Ranjan659/incidentlens-be.git
cd incidentlens-be
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Open `.env` and set `OPENROUTER_API_KEY`. The other defaults already point at the containers from the next step.

> [!NOTE]
> If port `5432` is already used on your machine, set `POSTGRES_PORT=5433` in `.env` and change the port in both database URLs to match.

### 3. Start infrastructure

```bash
docker compose up -d
```

This starts Postgres, Kafka, the OpenTelemetry Collector, Prometheus, Grafana and IPFS.

### 4. Run migrations and start the backend

```bash
npx prisma migrate deploy
npm run start:dev
```

Check that it is up:

```bash
curl http://localhost:3000/health
# {"status":"ok","timestamp":"2026-..."}
```

### 5. (Optional) Start the frontend

The dashboard lives in a separate repository. Clone it, run `npm install` and `npm run dev`; it is served on [http://localhost:3001](http://localhost:3001), which is the origin the backend allows through CORS.

---

## 🔧 Configuration

Variables are validated at startup with Zod (`src/config/env.validation.ts`); the app exits with a clear error if one is missing or malformed.

| Variable | Required | Description | Example |
| --- | :---: | --- | --- |
| `DATABASE_URL` | ✅ | PostgreSQL connection string. | `postgresql://incidentlens:incidentlens@localhost:5432/incidentlens` |
| `DIRECT_URL` | ✅ | Direct (non-pooled) PostgreSQL connection string. Same as `DATABASE_URL` locally. | same as above |
| `KAFKA_BROKERS` | ✅ | Kafka bootstrap address **as seen from the host**. | `localhost:9094` |
| `OPENROUTER_API_KEY` | ✅ | API key used for LLM analysis. The app will not start without it. | `sk-or-...` |
| `OPENROUTER_MODEL` | ❌ | Model identifier on OpenRouter. | `anthropic/claude-3-haiku-20240307` |
| `SLACK_WEBHOOK_URL` | ✅* | Slack incoming-webhook URL. *The variable must be present, but its value may be empty: Slack notifications are then skipped with a log message. | `https://hooks.slack.com/services/...` |
| `IPFS_API_URL` | ❌ | IPFS HTTP API used to publish post-mortems. | `http://localhost:5001` (default) |
| `POSTGRES_PORT` | ❌ | Docker Compose only: host port for the Postgres container. | `5433` (default `5432`) |
| `PORT`, `HOST`, `NODE_ENV` | ❌ | HTTP server settings. | `3000`, `0.0.0.0`, `development` |

For a hosted database (for example Neon), replace both database URLs and append `?sslmode=require` if your provider needs it.

> [!NOTE]
> Never commit your `.env` file. It is listed in `.gitignore`; `.env.example` is the template and must only contain placeholders.

### Ports at a glance

| Service | Port | Purpose |
| --- | --- | --- |
| NestJS backend | `3000` | REST API and webhooks |
| Postgres | `5432` (`POSTGRES_PORT`) | Application database |
| OTel Collector | `4317` (gRPC), `4318` (HTTP) | OTLP trace ingestion |
| Kafka (host listener) | `9094` | Access from NestJS running on your machine |
| Kafka (internal listener) | `9092` | Access between Docker containers (`kafka:9092`) |
| Prometheus | `9090` | Scrapes the backend every 15 s |
| Grafana | `3002` | Dashboards (default login `admin` / `admin`, **local use only**) |
| IPFS | `5001` (API), `8080` (gateway) | Post-mortem publishing |

---

## 🧪 Running Tests

```bash
npm test            # unit tests (no database, Kafka or network required)
npm run test:cov    # with coverage report
npm run build       # type-check and compile
npx eslint "{src,test}/**/*.ts"   # lint without auto-fixing (what CI runs)
```

The unit tests cover:

- **Metrics engine**: error and request counters, zero-duration spans, and nanosecond-timestamp precision (see [Nanosecond Precision Loss](#-engineering-challenges-solved)).
- **OTLP payload validation**: accepted and rejected shapes, including ID lengths, timestamp bounds and attribute typing.
- **Health endpoint**.

Collaborators such as Prisma are replaced with fakes, so the suite runs in under a second. GitHub Actions runs the build, tests and lint on every push to `main` and on every pull request.

---

## 🧪 Testing the Pipeline

Replace `YOUR_ORG_ID` with a valid organization ID from your database.

### 1. Create an incident

Use the UI or the API to create an incident with status `INVESTIGATING` (see [API Overview](#-api-overview)).

### 2. Simulate telemetry

Send a mock OpenTelemetry trace containing an HTTP 500 error:

```bash
curl -X POST http://localhost:4318/v1/traces \
  -H "Content-Type: application/json" \
  -d '{
    "resourceSpans": [{
      "resource": {
        "attributes": [
          { "key": "service.name",     "value": { "stringValue": "payment-gateway" } },
          { "key": "organization.id",  "value": { "stringValue": "YOUR_ORG_ID" } }
        ]
      },
      "scopeSpans": [{
        "spans": [{
          "name": "POST /api/checkout",
          "status": { "code": 2 },
          "attributes": [
            { "key": "http.status_code", "value": { "intValue": 500 } }
          ]
        }]
      }]
    }]
  }'
```

**Expected result:** a `CORRELATION_HINT` event appears on the active incident's timeline.

If a payload fails validation (for example a numeric `startTimeUnixNano`, where OTLP/JSON requires a string), the backend logs `Rejected invalid OTLP telemetry payload` and drops the message. There is no retry yet (see the [Roadmap](#-roadmap)).

### 3. Simulate a deployment

```bash
curl -X POST "http://localhost:3000/webhooks/github?organizationId=YOUR_ORG_ID" \
  -H "Content-Type: application/json" \
  -H "x-github-event: deployment" \
  -d '{
    "repository": { "name": "payment-gateway" },
    "deployment": { "sha": "a1b2c3d", "environment": "production" },
    "sender": { "login": "dev-user" }
  }'
```

**Expected result:** the incident is tagged with commit `a1b2c3d`.

### 4. Trigger AI analysis

Open the incident in the frontend and click **"Analyze with AI"**, or call the API directly:

```bash
curl -X POST http://localhost:3000/incidents/INCIDENT_ID/analyze
```

The system generates a data-driven root cause hypothesis using the metrics, correlated errors and deployment context. After the incident is resolved, `POST /incidents/INCIDENT_ID/generate-post-mortem` produces a structured post-mortem.

---

## 🔌 API Overview

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Liveness check |
| `POST` / `GET` | `/organizations`, `/organizations/:id` | Create and read organizations |
| `POST` / `GET` | `/users`, `/users/:id` | Create and read users |
| `POST` / `GET` | `/incidents`, `/incidents/:id` | Create, list and read incidents |
| `PATCH` | `/incidents/:id/status` | Update incident status |
| `POST` | `/incidents/:id/analyze` | Generate AI root-cause hypotheses |
| `POST` | `/incidents/:id/generate-post-mortem` | Generate a post-mortem |
| `POST` | `/incident-events` | Append an event to an incident timeline |
| `GET` | `/metrics/latency`, `/metrics/error-rate`, `/metrics/request-rate`, `/metrics/time-series` | Query computed metrics |
| `POST` | `/webhooks/github` | Receive GitHub deployment events |
| `POST` | `/warroom/:incidentId/register`, `/warroom/:incidentId/unregister` | Track responders present on an incident (in-memory) |
| `POST` | `/telemetry/simulate` | Push a test trace into the Kafka pipeline |

This table lists routes only; see the controllers in `src/` for request bodies and query parameters.

---

## 📁 Project Structure

```text
src/
├── telemetry/        Kafka consumer/producer and OTLP payload validation
├── metrics/          Metrics engine (ingest) and query endpoints (p50/p95/p99, rates)
├── correlation/      Links error spans to active incidents, per organization
├── anomaly/          Scheduled threshold checks that open incidents automatically
├── ai/               OpenRouter integration, Zod-validated hypotheses and post-mortems
├── post-mortem/      Post-mortem generation endpoint
├── ipfs/             Publishes post-mortems to IPFS
├── notification/     Slack webhook client
├── webhooks/         GitHub deployment webhook handler
├── incidents/        Incident CRUD and status transitions
├── incident-events/  Incident timeline events
├── organizations/    Tenants
├── users/            Users
├── warroom/          In-memory responder presence per incident
├── prometheus/       Self-metrics for Prometheus
├── config/           Environment validation (Zod)
├── common/           Shared filters and OTLP types
├── prisma/           Prisma service (pg adapter)
└── generated/        Generated Prisma client (do not edit)
prisma/               Schema and migrations
infrastructure/otel/  OpenTelemetry Collector configuration
k8s/                  Starter Kubernetes manifests (work in progress)
test/                 End-to-end test scaffold
```

---

## 🎯 Engineering Challenges Solved

<details>
<summary><strong>🔌 Kafka Advertised Listeners Trap</strong></summary>

<br>

**Problem:** The OTel Collector (inside Docker) and NestJS (on the host) both need to reach Kafka, but a single advertised listener can only be correct for one of them, causing connection refusals.

**Solution:** Configured **dual listeners**: `kafka:9092` for Docker-internal traffic and `localhost:9094` for host access.

</details>

<details>
<summary><strong>⚡ RxJS Lazy Evaluation</strong></summary>

<br>

**Problem:** `@nestjs/microservices` RPC abstractions rely on lazy RxJS observables, which made fire-and-forget delivery and partition assignment unreliable.

**Solution:** Bypassed the abstraction in favor of native `kafkajs` producers and consumers for guaranteed event delivery and correct partition assignment.

</details>

<details>
<summary><strong>🔢 Nanosecond Precision Loss</strong></summary>

<br>

**Problem:** OTel timestamps are nanosecond-scale integers (around 1.7 × 10¹⁸) that exceed JavaScript's safe integer range (about 9 × 10¹⁵), so floating-point math silently rounds them.

**Solution:** Native `BigInt` arithmetic for the conversion to milliseconds, converting to `Number` only after dividing:

```ts
const durationMs = Number((endTime - startTime) / 1_000_000n);
const timestampMs = Number(startTime / 1_000_000n);
```

A regression test pins this with a start timestamp just below a millisecond boundary, where plain `Number` math lands on the wrong millisecond. The test was verified to fail against the naive implementation.

</details>

<details>
<summary><strong>🛡️ Untrusted Telemetry Input</strong></summary>

<br>

**Problem:** Telemetry arrives from outside the system. One malformed message (wrong types, out-of-range timestamps, mixed attribute values) must not crash the consumer or pollute the metrics tables.

**Solution:** A dependency-free validator (`src/telemetry/otlp-validator.ts`) checks the OTLP/JSON structure at the boundary: 32- and 16-character hex trace and span IDs, uint64 timestamps encoded as strings, exactly one value type per attribute, and valid status codes. Invalid messages are logged and dropped, and the consumer's message handler never throws, so processing continues.

**Trade-off:** a message is accepted or rejected as a whole batch, and rejected or failed messages are not retried yet. A retry topic and dead-letter queue are on the roadmap.

</details>

<details>
<summary><strong>🧠 LLM Hallucination Prevention</strong></summary>

<br>

**Problem:** Free-form LLM output can invent causes that the data does not support.

**Solution:** Enforced strict JSON output with the OpenAI SDK's `zodResponseFormat`, so the AI returns only structured, parseable hypotheses with explicit **confidence levels** and **supporting evidence**.

</details>

---

## 🩺 Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| App exits at startup with a validation error | Missing or malformed variable | Check `.env` against `.env.example`. `OPENROUTER_API_KEY` must be set, and the `SLACK_WEBHOOK_URL` line must exist (it may be empty). |
| `ECONNREFUSED` to Kafka from NestJS | Wrong broker address | Use `localhost:9094` on the host, `kafka:9092` inside Docker. |
| Port 5432 already in use | Another Postgres on your machine | Set `POSTGRES_PORT=5433` in `.env`, change the port in both database URLs, then `docker compose up -d`. |
| No `CORRELATION_HINT` appears | No active incident or org ID mismatch | Ensure an `INVESTIGATING` incident exists and `organization.id` in the trace matches. |
| Traces accepted but nothing consumed | Kafka topic missing or consumer not running | Check `docker compose logs` and that the backend is running. |
| Log line `Rejected invalid OTLP telemetry payload` | The message failed validation | Check that 64-bit integers such as `startTimeUnixNano` are **strings**, trace IDs are 32 hex characters and span IDs 16. Rejected messages are not retried. |
| AI analysis fails | Invalid key or model name | Verify `OPENROUTER_API_KEY` and `OPENROUTER_MODEL`. |
| Prisma migration errors | Postgres not running or wrong URL | Run `docker compose ps` and confirm Postgres is healthy and the URL in `.env` matches its port. For hosted databases, add `?sslmode=require` if needed. |

---

## 🗺️ Roadmap

**Done**

- [x] Slack alerting
- [x] Automated incident creation from anomaly detection
- [x] AI-generated post-mortems
- [x] OTLP payload validation at the Kafka boundary
- [x] Unit tests and CI

**Next**

- [ ] Retry topic and dead-letter queue for rejected or failed telemetry messages
- [ ] Compare live metrics to rolling historical baselines (for example p95 vs. 7-day median) so AI hypotheses use relative deviation
- [ ] Authentication and role-based access control
- [ ] Configurable anomaly thresholds per organization
- [ ] PagerDuty integration
- [ ] Log and metric ingestion alongside traces
- [ ] Multi-model comparison for AI hypotheses

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes and run `npm test`, `npm run build` and `npx eslint "{src,test}/**/*.ts"`
4. Commit your changes: `git commit -m "feat: add amazing feature"`
5. Push the branch: `git push origin feature/amazing-feature`
6. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See [`LICENSE`](./LICENSE) for details.

---

<div align="center">

Built with ❤️ to make incident response faster and smarter.

</div>