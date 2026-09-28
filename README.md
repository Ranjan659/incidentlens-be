<div align="center">

# 🔍 IncidentLens

**AI-assisted, event-driven incident investigation and observability platform.**

Ingest OpenTelemetry traces, compute real-time performance metrics, correlate errors with active incidents, and let an LLM generate **evidence-based** root cause hypotheses.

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
- [Testing the Pipeline](#-testing-the-pipeline)
- [Engineering Challenges Solved](#-engineering-challenges-solved)
- [Troubleshooting](#-troubleshooting)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🧭 Overview

During an incident, engineers waste precious minutes jumping between dashboards, logs, and deployment history. **IncidentLens** brings that context into one place:

1. Services emit **OpenTelemetry traces**.
2. Traces flow through **Kafka** into a **NestJS** consumer.
3. A **metrics engine** computes latency percentiles and error rates.
4. A **correlation engine** links 5xx errors to open incidents.
5. **GitHub deployment webhooks** tag incidents with recent commits.
6. An **LLM**, constrained by a strict schema, proposes root causes grounded in the collected data.

---

## ✨ Key Features

| Feature | Description |
| --- | --- |
| **Event-Driven Telemetry Pipeline** | Ingests OTLP traces via OpenTelemetry Collector → Apache Kafka → NestJS consumer. |
| **Custom Metrics Engine** | Calculates real-time **p50 / p95 / p99** latency and error rates, stored in a time-series optimized PostgreSQL schema. |
| **Automatic Correlation** | Detects HTTP 5xx errors in incoming traces and appends `CORRELATION_HINT` events to active incident timelines. |
| **Evidence-First AI Reasoning** | Uses OpenRouter with strict **Zod** schema validation to produce root-cause hypotheses grounded in quantitative metrics, reducing hallucinations. |
| **CI/CD Integration** | Listens to GitHub Deployment webhooks and tags incidents with recent commit hashes, giving the AI deployment context. |
| **Modern Dashboard** | Next.js 15 frontend with responsive Recharts latency trends and an interactive, color-coded incident timeline. |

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
    end

    D --> D1
    D --> D2
    D --> D3
    D --> D4

    D1 & D2 & D3 & D4 -->|"Prisma ORM"| E[("Neon PostgreSQL")]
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
                                                        ▼ (KafkaJS Consumer)
                                                 [NestJS Backend]
                                                 ├─▶ Metrics Engine (p95, error rates)
                                                 ├─▶ Correlation Engine (links errors to incidents)
                                                 ├─▶ AI Reasoning Layer (OpenRouter + Zod)
                                                 └─▶ GitHub Webhook Handler (deployments)
                                                        │
                                                        ▼ (Prisma ORM)
                                                 [Neon PostgreSQL]
                                                        │
                                                        ▼ (REST API)
                                                 [Next.js 15 Frontend]
```

</details>

---

## 🛠️ Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | NestJS, TypeScript, Prisma ORM, KafkaJS |
| **Frontend** | Next.js 15 (App Router), React, Tailwind CSS, Recharts |
| **Infrastructure** | Docker, Docker Compose, Apache Kafka, OpenTelemetry Collector |
| **Database** | PostgreSQL (Neon) |
| **AI / ML** | OpenRouter API, OpenAI SDK, Zod (structured output validation) |

---

## ⚙️ Getting Started

### Prerequisites

- **Node.js** 20+
- **Docker** and **Docker Compose**
- An **[OpenRouter](https://openrouter.ai/) API key**
- A PostgreSQL database (e.g. a free [Neon](https://neon.tech/) project)

### 1. Clone and install

```bash
git clone https://github.com/your-username/incidentlens.git
cd incidentlens
```

### 2. Start infrastructure

```bash
cd be
docker compose up -d
```

This starts Kafka and the OpenTelemetry Collector.

### 3. Configure environment

Create a `.env` file in the `be/` directory (see [Configuration](#-configuration)):

```env
DATABASE_URL="postgresql://..."
KAFKA_BROKERS="localhost:9094"
OPENROUTER_API_KEY="your_openrouter_key_here"
OPENROUTER_MODEL="anthropic/claude-3-haiku-20240307"
```

### 4. Run migrations and start the backend

```bash
npm install
npx prisma migrate dev
npm run start:dev
```

### 5. Start the frontend

```bash
cd ../fe
npm install
npm run dev
```

The dashboard will be available at [http://localhost:3001](http://localhost:3001) (or the port Next.js prints in your terminal).

---

## 🔧 Configuration

| Variable | Required | Description | Example |
| --- | :---: | --- | --- |
| `DATABASE_URL` | ✅ | PostgreSQL connection string (Neon). | `postgresql://user:pass@host/db` |
| `KAFKA_BROKERS` | ✅ | Kafka bootstrap address **as seen from the host**. | `localhost:9094` |
| `OPENROUTER_API_KEY` | ✅ | API key used for LLM analysis. | `sk-or-...` |
| `OPENROUTER_MODEL` | ✅ | Model identifier on OpenRouter. | `anthropic/claude-3-haiku-20240307` |

> [!NOTE]
> Never commit your `.env` file. Make sure it is listed in `.gitignore`.

### Ports at a glance

| Service | Port | Purpose |
| --- | --- | --- |
| OTel Collector (HTTP) | `4318` | OTLP/HTTP trace ingestion |
| Kafka (host listener) | `9094` | Access from NestJS running on your machine |
| Kafka (internal listener) | `9092` | Access between Docker containers (`kafka:9092`) |
| NestJS backend | `3000` | REST API and webhooks |

---

## 🧪 Testing the Pipeline

Replace `YOUR_ORG_ID` with a valid organization ID from your database.

### 1. Create an incident

Use the UI or API to create an incident with status `INVESTIGATING`.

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

Open the incident in the frontend and click **"Analyze with AI"**. The system will generate a data-driven root cause hypothesis using the metrics, correlated errors, and deployment context.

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

**Problem:** OTel timestamps are nanosecond-scale integers that exceed JavaScript's safe integer range, so floating-point math corrupts them.

**Solution:** Native `BigInt` arithmetic for the conversion to milliseconds:

```ts
const durationMs = (endTime - startTime) / 1_000_000n;
```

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
| `ECONNREFUSED` to Kafka from NestJS | Wrong broker address | Use `localhost:9094` on the host, `kafka:9092` inside Docker. |
| No `CORRELATION_HINT` appears | No active incident or org ID mismatch | Ensure an `INVESTIGATING` incident exists and `organization.id` matches. |
| Traces accepted but nothing consumed | Kafka topic missing or consumer not running | Check `docker compose logs` and that the backend is running. |
| AI analysis fails | Invalid key or model name | Verify `OPENROUTER_API_KEY` and `OPENROUTER_MODEL`. |
| Prisma migration errors | Bad `DATABASE_URL` | Confirm the connection string and that SSL settings match Neon's requirements. |

---

## 🗺️ Roadmap

- [ ] Alerting integrations (Slack, PagerDuty)
- [ ] Log and metric ingestion alongside traces
- [ ] Multi-model comparison for AI hypotheses
- [ ] Authentication and role-based access control
- [ ] Automated incident creation from anomaly detection

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m "feat: add amazing feature"`
4. Push the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See [`LICENSE`](./LICENSE) for details.

---

<div align="center">

Built with ❤️ to make incident response faster and smarter.

</div># Observability Complete
Observability stack complete.
