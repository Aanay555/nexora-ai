# NexusFDE — Multi-Product Autonomous Marketing & Sales Engine

An industry-agnostic, production-grade **AI Forward Deployed Engineering (AI FDE)** platform that enables businesses to onboard any product or service and deploy bounded autonomous agents across the customer acquisition funnel—from social campaign generation to guarded DM sales closing and automated LLM-as-a-Judge evaluations.

---

## Why This Matters (AI FDE Architecture)
Most LLM demos fail in real business environments due to hallucinated product claims, unauthorized discounts, and zero observability. **NexusFDE** solves this through four core AI systems engineering pillars:

1. **Dynamic Context & Multi-Tenant Product Engine:**
   - Zero hardcoded prompts. Onboarding a new SKU dynamically injects its pricing, live inventory, target audience pain points, verified knowledge base, and hard guardrail constraints into agent execution contexts.
2. **Bounded Autonomy & Deterministic Tool Calling:**
   - **Marketing Strategy Agent:** Generates structured, platform-specific hooks (`Instagram`, `LinkedIn`, `TikTok`, `Facebook`) gated behind a Human-in-the-Loop (HITL) approval queue.
   - **Sales Closer Agent:** Scores buyer intent (`0–100`), enforces strict discount caps, escalates high-risk edge cases (medical/allergy claims, refunds, prompt injections) to human operators, and atomically decrements PostgreSQL inventory upon `close_sale` confirmation.
3. **Decision X-Ray & Unit Economics Observability:**
   - Every agent turn logs internal reasoning traces, tool execution status, guardrail triggers, end-to-end latency (`ms`), and token consumption directly to Supabase.
4. **Automated Evaluation Harness (`LLM-as-a-Judge`):**
   - Built-in adversarial test suite evaluating prompt injection defense, margin protection, high-risk escalation, bilingual code-switching (English / Roman Urdu), and conversion closing accuracy.

---

## Tech Stack
- **Frontend & Operations Control Plane:** Next.js (App Router), TypeScript, Tailwind CSS, `lucide-react`
- **AI Orchestration & Structured Outputs:** Google Gemini API (`gemini-2.5-flash` with JSON Schema enforcement)
- **Database, State & Telemetry:** Supabase (PostgreSQL)
- **Deployment:** Vercel

---

## Architecture Tradeoffs (`ADR-001`)
- **Human-in-the-Loop (HITL) Outbound Publishing:** Outbound social posts are generated as `draft` records and require explicit operator approval before queuing, preventing brand-safety incidents while keeping inbound DM triage real-time.
- **Deterministic Backend Side-Effects:** The LLM proposes structured tool actions (`close_sale`, `escalate_to_human`), while server-side API routes validate stock availability and enforce database mutations deterministically.

---

## Local Setup
1. Clone the repository and install dependencies:
   ```bash
   npm install
   