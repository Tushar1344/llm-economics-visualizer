# 01 — Product brief

## Product name

**LLM Economics Visualizer**

## Problem

Teams discuss LLM cost using a single number such as price per million tokens. That framing hides the system effects that determine actual economics:

- prefill and decode behave differently;
- context length increases both compute and KV-cache pressure;
- batch size trades latency for throughput;
- total and active parameters have different consequences;
- provider pricing and self-hosted cost are different models;
- tool calls, retries, and retrieval create multiplicative workflows;
- queueing and tail latency become nonlinear near saturation;
- cost per successful task may invert the apparent ranking of models;
- long-context capability does not mean long-context use is economically rational.

The application should create intuition through direct manipulation rather than static explanation.

## Target users

Primary:

- product managers evaluating LLM features;
- ML platform engineers;
- technical founders;
- infrastructure and finance partners;
- developers deciding between API and self-hosted systems.

Secondary:

- students and analysts learning LLM inference economics;
- sales engineers explaining deployment tradeoffs;
- researchers comparing architecture choices.

## Jobs to be done

1. “Help me understand which variable is driving my cost.”
2. “Show me why long context hurts concurrency.”
3. “Show me whether batching lowers unit cost enough to justify latency.”
4. “Help me compare dense and MoE deployment economics.”
5. “Show me how retrieval, caching, and summaries change scaling.”
6. “Help me set budgets that bound worst-case cost.”
7. “Help me compare two architecture or product strategies.”
8. “Give me a shareable scenario that another person can inspect.”

## Core narrative

The application should repeatedly reinforce this causal chain:

```text
Request shape
→ prefill/decode work
→ weights and KV-cache memory
→ batch and concurrency feasibility
→ throughput and queueing
→ expected and worst-case cost
→ successful-task economics
```

## North-star interaction

A user moves the context-length slider from 8k to 128k and sees:

1. token composition grow;
2. prefill latency increase;
3. decode speed decline due to live-context pressure;
4. KV-cache memory increase;
5. max concurrency decrease;
6. p95 latency rise at the same incoming RPS;
7. per-request cost increase;
8. a contextual recommendation to retrieve, summarize, or use a bounded attention window.

This single interaction should explain more than a page of prose.

## Non-goals

- Reproducing exact vendor benchmarks without calibration data.
- Claiming hardware-accurate FLOP counts for every architecture.
- Predicting answer quality from first principles.
- Replacing a production capacity-planning tool.
- Recommending a specific model vendor.
- Hiding model assumptions behind a “magic score.”
- Treating every visual relationship as universally monotonic.

## Success metrics

Qualitative:

- Users can accurately describe the prefill/decode split.
- Users understand why KV cache reduces concurrency.
- Users understand why cost prediction needs hard caps.
- Users can identify at least three sub-quadratic strategies.

Behavioral:

- Users interact with at least three control groups.
- Users compare at least two scenarios.
- Users open the assumption drawer at least once.
- Users export or share a scenario.

Product:

- Scenario results are deterministic.
- Every chart has accessible labels and a textual summary.
- No invalid inputs produce silent numerical failures.
