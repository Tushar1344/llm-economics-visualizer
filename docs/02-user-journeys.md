# 02 — User journeys

## Journey A: Why did my chat become expensive?

Starting preset: `Conversational assistant`

1. User increases conversation history from 4k to 64k tokens.
2. Token composition highlights history as the dominant segment.
3. Prefill latency rises.
4. KV-cache memory per request rises.
5. Max concurrency falls.
6. Queueing chart shows tail latency worsening at the same RPS.
7. The app proposes:
   - rolling summary;
   - last-N-turn window;
   - retrieval of relevant prior turns;
   - stable-prefix caching.
8. User applies `Bounded memory strategy`.
9. Context is capped while total conversation archive size can continue growing.
10. The comparison view shows baseline and optimized scenarios.

Learning outcome: conversation archive size and model context size do not need to be equal.

## Journey B: Why is a long answer expensive?

Starting preset: `Document Q&A`

1. User keeps prompt context fixed and increases output from 256 to 4,096 tokens.
2. Decode latency rises almost linearly with output length.
3. Total latency becomes decode-dominated.
4. API output-token cost rises.
5. Self-hosted occupied GPU time rises.
6. The app suggests answer modes and progressive disclosure.

Learning outcome: long output is a sequential workload, not simply “more input.”

## Journey C: Batch for throughput without destroying latency

Starting preset: `Interactive API`

1. User raises batch size from 1 to 32.
2. Throughput initially rises.
3. p50 latency rises moderately.
4. At high batch/context combinations, KV pressure and queueing produce a sharp p95 rise.
5. OOM or SLA-invalid regions are marked.
6. User switches to `Offline batch`.
7. The acceptable frontier shifts because the latency SLA is relaxed.

Learning outcome: optimal batch size depends on context, memory, and latency target.

## Journey D: Dense versus MoE

Starting comparison:

- Dense 70B
- MoE 46.7B total / 12.9B active

1. Weight-memory chart shows total-parameter deployment cost.
2. Active-parameter chart shows lower normalized per-token compute for the MoE case.
3. Communication/routing penalty remains visible.
4. The app does not claim MoE cost equals a dense model with the same active parameter count.
5. User toggles interconnect penalty to see sensitivity.

Learning outcome: active parameters and total parameters answer different economic questions.

## Journey E: Make an agent predictable

Starting preset: `Tool-using research agent`

1. User increases max tool calls from 3 to 20.
2. Worst-case cost envelope expands much faster than expected cost.
3. Tool-result tokens increase future model-input cost.
4. Retry probability amplifies the expected number of steps.
5. User sets:
   - max tool calls;
   - max tool-result tokens;
   - max retries;
   - dollar budget;
   - latency budget.
6. App shows graceful degradation:
   - reduce search breadth;
   - summarize evidence;
   - return partial result;
   - escalate to asynchronous job.

Learning outcome: predictable agents require budgets and termination rules.

## Journey F: Scale with corpus size

Starting preset: `Enterprise RAG`

1. Corpus size grows from 1M to 1B tokens.
2. Naive “stuff everything” curve becomes impossible.
3. Bounded top-k retrieval keeps model context nearly constant.
4. Indexing, storage, and retrieval costs still increase and remain visible.
5. User changes top-k and chunk size.
6. Cost increases while proxy quality rises and then plateaus.

Learning outcome: RAG can make query-time model cost sublinear in corpus size, but the total system still has indexing and retrieval economics.

## Journey G: Calibrate to a real deployment

1. User opens calibration mode.
2. User enters observed:
   - prefill tokens/s;
   - decode tokens/s;
   - GPU hourly cost;
   - memory capacity;
   - measured p50 latency at two reference points.
3. App fits or updates selected coefficients.
4. All visuals are relabeled `calibrated estimate`.
5. Calibration can be exported with the scenario.

Learning outcome: the simulator is a transparent model, not an oracle.
