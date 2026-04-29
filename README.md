# Beem RAG Microservice (TypeScript)

A minimal but production-aware Retrieval-Augmented Generation (RAG) microservice in Node.js + TypeScript.

## Tech choices

- **HTTP layer:** Express
- **Embeddings:** OpenAI `text-embedding-3-small` or local free hashed embeddings (`AI_MODE=local`)
- **LLM generation:** OpenAI `gpt-4o-mini` or local free extractive answer mode (`AI_MODE=local`)
- **Vector store:** In-memory cosine similarity (hand-rolled)
- **Validation:** Zod

Why these choices:
- `text-embedding-3-small` is fast and cost-efficient for FAQ retrieval.
- `gpt-4o-mini` provides strong instruction following for grounded answers at low latency/cost.
- In-memory store keeps setup simple.
- Local mode works without API credits and keeps the pipeline fully runnable.

## Endpoints

- `POST /ingest`  
  Loads `data/beem_faqs.json`, chunks + embeds, and upserts into in-memory store. Idempotent by deterministic chunk IDs.

- `POST /query`  
  Accepts user question, retrieves top-k relevant chunks, calls LLM with retrieved context, and returns:
  - `answer`
  - `sources` (FAQ IDs)
  - `latency_ms` (wall-clock retrieval + generation pipeline)

- `GET /health`  
  Returns service status and in-memory vector document count.

## Project structure

```txt
.
├── data/beem_faqs.json
├── src
│   ├── config.ts
│   ├── server.ts
│   ├── store.ts
│   ├── types.ts
│   ├── routes
│   │   ├── ingest.ts
│   │   ├── query.ts
│   │   └── health.ts
│   └── rag
│       ├── chunking.ts
│       ├── embeddings.ts
│       ├── generate.ts
│       ├── llmClient.ts
│       └── vectorStore.ts
├── .env.example
└── README.md
```

## Chunking strategy and reasoning

- **Unit of chunking:** one chunk per FAQ item (20 total).
- **Chunk text:** `category + question + answer` together.
  - Improves recall for both direct user phrasing and detailed answer clauses.
- **Metadata:** category and FAQ id are stored separately for:
  - source tracing (`sources` field),
  - optional category filtering (`category` in `/query` request).
- **No sub-splitting right now:** answer sizes are short enough for one chunk each.
  - With larger docs, I would split into ~250-350 token chunks with ~40 token overlap.

## Setup and run

### 1) Prerequisites

- Node.js 18+ (Node 20 recommended)
- npm
- OpenAI API key (only if `AI_MODE=openai`)

### 2) Install dependencies

```bash
npm install
```

### 3) Create environment file

```bash
cp .env.example .env
```

Use one of these `.env` options:

```env
AI_MODE=local
OPENAI_API_KEY=
PORT=3000
EMBEDDING_MODEL=text-embedding-3-small
CHAT_MODEL=gpt-4o-mini
```

Or OpenAI mode:

```env
AI_MODE=openai
OPENAI_API_KEY=sk-...
PORT=3000
EMBEDDING_MODEL=text-embedding-3-small
CHAT_MODEL=gpt-4o-mini
```

### 4) Start dev server

```bash
npm run dev
```

### 5) Build and run production-style

```bash
npm run build
npm run start
```

## Sample curl requests

These responses were captured from a live local run with `AI_MODE=local`.

### 1) Ingest FAQs

```bash
curl -X POST http://localhost:3000/ingest
```

Example response:

```json
{
  "message": "Ingestion completed.",
  "ingested_chunks": 20,
  "total_chunks": 20
}
```

### 2) Query Everdraft

```bash
curl -X POST http://localhost:3000/query \
  -H "Content-Type: application/json" \
  -d '{"question":"How do I get a cash advance with Beem?","top_k":3}'
```

Example response:

```json
{
  "answer": "Beem shares your data only in the following circumstances: with its FDIC-member banking partner to provide banking services; with credit bureaus as part of the credit-building feature (opt-in); with payment processors to execute your transactions; and when required by law or regulatory order. Once your direct deposit is set up with Beem, the system analyzes your deposit history to determine your advance limit. Everdraft is Beem's flagship instant cash advance product. (Source-grounded from Beem FAQs)",
  "sources": ["FAQ-001", "FAQ-002", "FAQ-018"],
  "latency_ms": 1
}
```

### 3) Query FDIC coverage

```bash
curl -X POST http://localhost:3000/query \
  -H "Content-Type: application/json" \
  -d '{"question":"Is my Beem account FDIC insured?","top_k":3}'
```

Example response:

```json
{
  "answer": "Beem's direct deposit accounts are FDIC-insured up to $250,000 per depositor through Beem's banking partner. You receive a Beem Visa debit card for purchases and ATM withdrawals, a routing number and account number for direct deposits and bill payments, access to a network of 55,000+ fee-free ATMs, and the ability to send and receive money via ACH or peer-to-peer transfer within the Beem app. To close your Beem account: ensure any outstanding Everdraft advance is repaid (this happens automatically on your next paycheck, or you can manually repay via the app). (Source-grounded from Beem FAQs)",
  "sources": ["FAQ-007", "FAQ-016", "FAQ-009"],
  "latency_ms": 0
}
```

### 4) Query data sold to advertisers

```bash
curl -X POST http://localhost:3000/query \
  -H "Content-Type: application/json" \
  -d '{"question":"Is my data sold to advertisers?","top_k":3}'
```

Example response:

```json
{
  "answer": "Beem shares your data only in the following circumstances: with its FDIC-member banking partner to provide banking services; with credit bureaus as part of the credit-building feature (opt-in); with payment processors to execute your transactions; and when required by law or regulatory order. Beem does not sell, rent, or share your personal financial data with advertisers or data brokers. Transaction data is used internally to power AI credit models and personalized features. (Source-grounded from Beem FAQs)",
  "sources": ["FAQ-017", "FAQ-018", "FAQ-016"],
  "latency_ms": 0
}
```
### 5) Health

```bash
curl http://localhost:3000/health
```

Example response:

```json
{
  "status": "ok",
  "documents": 20
}
```

## Known limitations / future improvements

- Current retrieval uses only cosine similarity; no reranking.
- In-memory storage resets on process restart.
- No auth/rate limiting 
- Could add retrieval score thresholding to reduce low-confidence context.
- Could add evaluation harness with golden Q/A tests for regression safety.
