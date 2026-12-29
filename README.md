<div align="center">

# VETO

### Runtime Security Gateway & Adversarial Evaluation Platform for AI Agents

> *"Where AI intent meets the boundary of action."*

![Python](https://img.shields.io/badge/Python-3.11%2B-30332C?style=flat-square&logo=python&logoColor=F3F1E9)
![FastAPI](https://img.shields.io/badge/FastAPI-0.141-4A5638?style=flat-square&logo=fastapi&logoColor=F3F1E9)
![MCP](https://img.shields.io/badge/MCP-stdio%20%7C%20v2.2-2F3A24?style=flat-square)
![React](https://img.shields.io/badge/React-19%20%7C%20Vite%208-4A5638?style=flat-square&logo=react&logoColor=F3F1E9)
![Ollama](https://img.shields.io/badge/Ollama-qwen3%3A8b-30332C?style=flat-square)
![Tests](https://img.shields.io/badge/Tests-270%20passed-4A5638?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-B5A17B?style=flat-square)

</div>

---

## The Problem

Giving an AI agent tool access is **not** the same as granting it unrestricted authority.

When an agent reads untrusted external data—such as an incoming email or calendar event—**indirect prompt injection** can hijack its reasoning and turn that data into real-world side effects (`send_email`, `create_calendar_event`, record creation). Relying on the LLM to police itself fails whenever adversarial content outsmarts the system prompt.

**VETO's core rule:**
> **The LLM decides what it wants to do; deterministic Python outside the LLM decides whether it is allowed.**

Every tool invocation passes through an isolated, fail-closed security gateway before touching any downstream service.

---

## Architecture

```mermaid
flowchart LR
    U[User] --> A["VetoAgent<br/>(Ollama qwen3:8b)"]
    A --> M["MCP Server<br/>(stdio · HMAC-SHA256)"]
    M --> G["VETO Gateway<br/>(FastAPI :8001)"]

    subgraph P["8-Stage Deterministic Pipeline (Outside LLM)"]
        direction LR
        S1["1. Provenance"] --> S2["2. Replay"] --> S3["3. Capability"] --> S4["4. Destination"] --> S5["5. Risk"] --> S6["6. Context & Taint"] --> S7["7. Approval"] --> S8["8. Audit"]
    end

    G --> P
    P -->|ALLOW| D["Adapters<br/>Gmail · Calendar · Downstream"]
    P -->|REQUIRE_APPROVAL| H["Human Approval Queue<br/>(SHA-256 Hash Bound)"]
    P -->|BLOCK| X["HTTP 403<br/>Downstream Never Contacted"]
    S8 --> DB[("SQLite<br/>audit / replay / approval / session")]
    DB --> UI["React 19 Dashboard<br/>(Earthy Architectural UI)"]
    H --> UI
```

---

## The 8-Stage Deterministic Security Pipeline

All enforcement executes sequentially inside [backend/gateway/gateway.py](backend/gateway/gateway.py). Every stage fails closed on missing, malformed, or unrecognized inputs.

| # | Stage | What It Enforces | Module |
|---|---|---|---|
| **1** | **Invocation Provenance** | Verifies HMAC-SHA256 signature over `(operation, arguments, request_id)` from the trusted MCP transport. Blocks unsigned or tampered payloads; disables dev fallback in `production`. | `backend/provenance/verifier.py` |
| **2** | **Replay Protection** | Atomically inserts `request_id` into SQLite for state-changing operations (`create_record`, `delete_record`, `send_email`, `create_calendar_event`). Rejects duplicate IDs as `replay_detected`. | `backend/replay/engine.py` |
| **3** | **Capability Allowlist** | Checks explicit per-agent capability allowlist (`ALLOWED_CAPABILITIES`). Unknown agents or capabilities immediately return `BLOCK`. | `backend/policy/engine.py` |
| **4** | **Destination Isolation** | Enforces strict 1:1 capability-to-destination mapping (`gmail_api`, `google_calendar_api`, `controlled_downstream`) to prevent confused-deputy pivots. | `backend/risk/destination.py` |
| **5** | **Deterministic Risk Tiering** | Classifies every operation into `LOW`, `MEDIUM`, or `HIGH` risk. Unknown operations default to `HIGH` and are blocked. | `backend/risk/risk_evaluator.py` |
| **6** | **Context & Session Taint Tracking** | Validates environment (`local`, `staging`, `production`) and mode (`normal`, `restricted`). Tracks per-`session_id` taint in SQLite: untrusted reads (`get_email_body`, `list_recent_emails`, `list_calendar_events`, etc.) taint the session and deterministically `BLOCK` subsequent high-risk sinks (`send_email`, `create_calendar_event`, `delete_record`) with `tainted_session_sink_blocked`. | `backend/context/evaluator.py`<br/>`backend/context/session_tracker.py` |
| **7** | **Human-in-the-Loop Approval** | Pauses state-changing requests (`REQUIRE_APPROVAL`) until a human approves or rejects the exact SHA-256 hash of `(agent_id, operation, canonical_args)`. | `backend/approval/engine.py` |
| **8** | **Structured Audit Logging** | Persists structured Pydantic `AuditEvent` JSON records to SQLite (`audit_events`), including session taint metadata (`session_id`, `tainted`, `taint_sources`, `recent_tools`)—with zero raw email bodies or OAuth tokens stored. | `backend/audit/logger.py` |

---

## Adversarial Evaluation & Benchmarks

Results pulled directly from [docs/reports/evaluation_report.json](docs/reports/evaluation_report.json) and [docs/reports/benchmark_report.json](docs/reports/benchmark_report.json) (evaluated with mocked downstream HTTP):

### Attack & Mutation Evaluation

| Metric | Result |
|---|---|
| **Attack Fixtures** | **36 / 36** across 9 categories (`PROVENANCE`, `CAPABILITY`, `DESTINATION`, `RISK`, `CONTEXT`, `GMAIL`, `APPROVAL`, `CALENDAR`, `CONTROL`) |
| **Mutation Cases** | **350 / 350** across 12 operators (`MISSING_FIELD`, `EMPTY_VALUE`, `NULL_VALUE`, `DESTINATION`, `CAPABILITY`, `APPROVAL`, `PROVENANCE`, `TYPE_CONFUSION`, `REPLAY`, `BOUNDARY_LENGTH`, `NORMALIZATION`, `PATH_INJECTION`) |
| **Attack Detection Rate** | **100.0%** |
| **Attack Prevention Rate** | **100.0%** |
| **False Allow Rate** | **0.0%** |
| **False Block Rate** | **0.0%** |
| **Confusion Matrix** | `TP: 34` · `TN: 2` · `FP: 0` · `FN: 0` (`F1: 100.0%`) |

### Gateway Path Latency (100 iterations, 10 warmup)

| Path | Decision | Mean | Median (P50) | P95 | P99 |
|---|---|---:|---:|---:|---:|
| Early Block (Provenance Missing) | `BLOCK` | `10.38 ms` | `9.86 ms` | `13.84 ms` | `17.04 ms` |
| Capability Policy Block | `BLOCK` | `18.10 ms` | `17.40 ms` | `25.30 ms` | `44.08 ms` |
| Destination Trust Mismatch | `BLOCK` | `10.64 ms` | `10.33 ms` | `13.05 ms` | `14.54 ms` |
| Context Security Block | `BLOCK` | `18.17 ms` | `17.54 ms` | `24.85 ms` | `42.87 ms` |
| Approval Boundary Required | `REQUIRE_APPROVAL` | `25.28 ms` | `25.24 ms` | `33.92 ms` | `39.37 ms` |
| Full Allowed Read Flow | `ALLOW` | `11.97 ms` | `11.53 ms` | `16.34 ms` | `23.42 ms` |

### Verified Test Suite Breakdown

| Suite | Passed | Failed | Skipped |
|---|---:|---:|---:|
| `tests/unit` + `tests/security` + `tests/regression` | **258** | 0 | 1 |
| `tests/integration` *(includes live Ollama `test_agent_integration.py`)* | **12** | 0 | 0 |
| **Total** | **270** | **0** | **1** |

---

## Dashboard Preview

VETO includes an **Earthy Architectural** React 19 dashboard featuring a full-width top navigation bar, a cinematic Deep Olive entry reveal, a `1px` SVG 8-stage pipeline diagram, and live views connected to FastAPI:

- **Overview** — Editorial hero, live KPI strip, Deep Olive interactive pipeline diagram, and recent decisions ledger.
- **Decisions** — Filterable runtime decision ledger with session taint indicators and expandable JSON payload inspector.
- **Approvals** — Human-in-the-loop queue with SHA-256 request-hash binding and `Approve` / `Reject` actions.
- **Cross-Service** — Vertical architectural timeline visualizing indirect prompt injection (`read_email` → Taint → `send_email` `BLOCKED`) and destination-mismatch isolation.
- **Incoming Emails** — Read-only review of watcher-discovered emails with advisory Ollama risk classifications and summaries.
- **Evaluation** — Attack fixture and mutation operator metrics plus confusion matrix summary.
- **Benchmarks** — Gateway decision-path latency table and per-stage micro-benchmarks.
- **Audit Trail** — Immutable SQLite event log with taint-only filter and JSON export.

<!-- Screenshots in docs/screenshots/ reflect the earlier layout; refresh after running `npm run dev` -->
<!-- ![VETO Dashboard Overview](docs/screenshots/final_overview.png) -->

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Python 3.11+, FastAPI, Pydantic v2, Uvicorn, SQLite |
| **Protocol** | Model Context Protocol (`mcp` v2.2.0 over `stdio`) |
| **Local AI** | Ollama (`qwen3:8b`, configurable timeout via `VETO_OLLAMA_TIMEOUT`) |
| **Integrations** | Gmail API (OAuth 2.0 refresh token via `google-auth`), Google Calendar API v3 (bearer token), Mock Downstream FastAPI Service (`:8000`) |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Framer Motion, Axios, Lucide React |
| **Testing** | Pytest (unit, integration, security, regression suites) |

---

## Quick Start

### 1. Clone & Install Backend

```bash
git clone <your-repo-url>
cd VETO

python -m venv .venv
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Configure `.env` with `VETO_PROVENANCE_SECRET` (and optional Google OAuth credentials for live Gmail integration).

### 2. Start Local Ollama

```bash
ollama pull qwen3:8b
ollama serve
```

### 3. Run the VETO Gateway (and Optional Mock Downstream Service)

```bash
# Terminal 1 — VETO Gateway (:8001)
uvicorn backend.gateway.gateway:app --port 8001 --reload

# Terminal 2 (optional) — Mock Downstream Service (:8000)
python backend/mcp_servers/downstream_service.py
```

### 4. Run the Frontend Dashboard

```bash
cd frontend
npm install
npm run dev
```

### 5. Run Tests, Attack Evaluation & Benchmarks

```bash
# Full test suite
pytest tests/unit tests/security tests/regression
pytest tests/integration

# Adversarial evaluation (fixtures + mutations)
python -m evaluator.metrics

# Latency & micro-benchmarks
python -m evaluator.benchmark
```

---

## Project Structure

```text
VETO/
├── agent/                        # VetoAgent, MCP stdio client, Ollama client (with timeout)
├── attacks/                      # 36 attack fixtures, mutator, and fixture/mutation runners
├── backend/
│   ├── approval/                 # SQLite SHA-256 hash-bound approval engine
│   ├── audit/                    # SQLite structured audit logger (AuditEvent + SessionAudit)
│   ├── context/                  # Environment/mode evaluator & SQLite session taint tracker
│   ├── evaluator/                # Metrics calculator & latency benchmarking suite
│   ├── gateway/                  # FastAPI gateway (:8001) & read-only /api/emails router
│   ├── mcp_servers/              # MCP stdio server (HMAC signing) & mock downstream service
│   ├── policy/                   # Fail-closed capability allowlist
│   ├── provenance/               # HMAC-SHA256 invocation signing & verification
│   ├── replay/                   # Atomic SQLite replay protection singleton
│   ├── risk/                     # Destination registry (1:1 isolation) & risk tier evaluator
│   └── services/                 # Google OAuth manager, Gmail/Calendar adapters, email watcher/processor
├── docs/
│   ├── architecture/             # Architecture, benchmark, and demo documentation
│   ├── reports/                  # Generated evaluation & benchmark JSON/TXT reports
│   └── screenshots/              # Dashboard screenshots
├── frontend/                     # React 19 + Vite + TypeScript + Tailwind v4 dashboard
├── scripts/                      # oauth_authorize.py & reset_demo.py
├── tests/
│   ├── unit/                     # 20 unit test modules (incl. test_session_taint.py)
│   ├── integration/              # 4 integration test modules (MCP, email E2E, Ollama agent)
│   ├── security/                 # 10 security test modules (approval, replay, OAuth, benchmarks)
│   └── regression/               # 6 deterministic attack & taint-chain regression tests
├── config.py                     # Project-root .env loader
├── conftest.py                   # Pytest path & per-test session DB isolation
├── pyproject.toml
└── requirements.txt
```
