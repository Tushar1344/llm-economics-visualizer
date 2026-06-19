# 03 — Information architecture

## Global layout

```text
┌──────────────────────────────────────────────────────────────┐
│ Header: title, scenario, compare, import/export, assumptions │
├───────────────┬──────────────────────────────────────────────┤
│ Control rail  │ Main content                                 │
│               │                                              │
│ Request       │ Headline metrics                             │
│ Model         │ Causal explanation                           │
│ Serving       │ Active chart section                         │
│ RAG/Agent     │                                              │
│ Pricing       │                                              │
│ Budgets       │                                              │
├───────────────┴──────────────────────────────────────────────┤
│ Formula/assumption drawer                                    │
└──────────────────────────────────────────────────────────────┘
```

Desktop:

- Left control rail: 280–360 px.
- Main chart canvas: flexible.
- Sticky headline metric strip.
- Optional right-side explanation drawer on very wide screens.

Mobile:

- Controls become an accordion or bottom sheet.
- Headline cards become a horizontal scroll region or two-column grid.
- Charts remain single-column.
- Comparisons use compact metric rows rather than dense tables.

## Main navigation

1. Overview
2. Request
3. Serving
4. Architecture
5. RAG & Agents
6. Predictability
7. Compare
8. Assumptions

The navigation may be tabs, a side rail, or route-based. Preserve URLs if practical.

## Control hierarchy

### Request

- User prompt tokens
- Conversation-history tokens
- Retrieved-context tokens
- Tool-schema tokens
- Tool-result tokens
- Output tokens
- Cache hit rate

### Model

- Architecture: dense or MoE
- Total parameters
- Active parameters
- Layers
- Hidden size
- KV heads
- Head dimension
- Weight precision
- KV precision
- Attention mode
- Sliding-window size or sparsity coefficient

### Serving

- GPUs
- Memory per GPU
- GPU hourly cost
- Base prefill tokens/s
- Base decode tokens/s
- Batch size
- Incoming RPS
- Utilization target
- Scheduler mode
- Interconnect penalty
- Reserved overhead memory

### RAG and agent

- Corpus size
- Retrieved chunks
- Chunk size
- Reranking enabled
- Retrieval latency
- Retrieval cost per call
- Tool calls
- Average tool latency
- Average tool result tokens
- Tool API cost
- Retry probability
- Max retries
- Max agent steps

### Pricing

- Provider mode or self-hosted mode
- Fresh input price
- Cached input price
- Output price
- Optional provider batch discount
- Optional storage/retrieval costs

### Budgets

- Maximum input tokens
- Maximum output tokens
- Maximum tool calls
- Maximum retries
- Maximum latency
- Maximum dollars per request
- Degradation policy

## Headline metrics

Show six primary cards:

1. Estimated cost per request
2. Worst-case request cost
3. Total latency
4. Throughput
5. Maximum concurrency
6. Total GPU memory used

Optional secondary cards:

- Cost per successful task
- Cache savings
- Queue utilization
- OOM headroom
- Expected agent steps
- Carbon or energy proxy, only if assumptions are explicit

## Contextual explanation panel

After a user changes a control, generate a deterministic explanation:

```text
Context increased 8×.
KV cache increased approximately 8× per active request.
Maximum concurrency fell from 212 to 27 requests.
At the current arrival rate, queue utilization rose from 52% to 88%,
which explains most of the p95 latency increase.
```

Do not use an LLM to produce this explanation. Generate it from metric deltas and rule-based templates.

## Scenario system

A scenario contains:

- all input parameters;
- calibration metadata;
- selected pricing mode;
- selected units;
- UI preferences;
- a user-editable name;
- an optional description;
- creation and modification timestamps;
- schema version.

Support:

- reset to preset;
- duplicate;
- pin as baseline;
- compare up to four;
- export/import JSON;
- encode compact scenario state in URL if practical.
