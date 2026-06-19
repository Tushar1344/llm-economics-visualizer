# 05 — Visualization specification

## Global chart requirements

Every chart must include:

- title;
- one-sentence question it answers;
- axis labels with units;
- legend when multiple series exist;
- current-scenario marker;
- baseline marker when pinned;
- accessible textual summary;
- assumption link;
- invalid/OOM annotation;
- tooltip with raw values and concise interpretation.

Use logarithmic axes for context length and parameter count where it improves legibility. Provide a linear/log toggle.

Do not use dual y-axes unless the relationship is otherwise impossible to read. When comparing different units, prefer aligned small multiples.

## Chart 1 — Token composition

Question: **What occupies the request context?**

Type: stacked horizontal bar.

Segments:

- system;
- user prompt;
- history;
- retrieved context;
- tool schemas;
- tool results;
- generated output shown separately or as a second bar.

Interaction:

- clicking a segment focuses the corresponding control;
- show percentage and absolute token count;
- show context-window headroom.

Key teaching point: user prompt is often only a fraction of total context.

## Chart 2 — Context length versus latency

Question: **How does longer context change prefill, decode, and total latency?**

Type: line chart.

X:

- context tokens, logarithmic by default.

Y:

- seconds.

Series:

- prefill;
- decode;
- total.

Controls held constant:

- output tokens;
- batch size;
- model;
- attention mode.

Annotations:

- selected context;
- context-window limit;
- OOM boundary;
- point where prefill becomes dominant.

## Chart 3 — Output length versus cost

Question: **How does response length affect provider and self-hosted cost?**

Type: line chart or small multiples.

X:

- output tokens.

Y:

- dollars per request.

Series:

- API expected cost;
- self-hosted allocated cost;
- optional short/medium/long-context comparisons.

Key teaching point: output generation adds sequential decode steps.

## Chart 4 — Cache hit rate versus cost and latency

Question: **How valuable is stable-prefix reuse?**

Type: two aligned line charts.

X:

- cache hit rate.

Y1:

- dollars/request.

Y2:

- time to first token.

Annotate:

- current hit rate;
- savings versus zero cache;
- stable-prefix token count.

## Chart 5 — Batch size versus throughput

Question: **Where does batching stop helping?**

Type: line chart.

X:

- batch size.

Y:

- requests/s or tokens/s.

Series:

- raw throughput;
- effective throughput after memory/queue penalties.

Annotate:

- current batch;
- saturation point;
- OOM boundary.

## Chart 6 — Batch size versus latency

Question: **What throughput gain is purchased with latency?**

Type: line chart or Pareto scatter.

X:

- throughput.

Y:

- p95 latency.

Each point:

- one batch size.

Highlight:

- points satisfying SLA;
- Pareto frontier;
- current selection.

This is often more useful than dual axes.

## Chart 7 — KV-cache heatmap

Question: **Which context and concurrency combinations fit in memory?**

Type: custom heatmap.

X:

- context length.

Y:

- active sequences or batch size.

Color:

- total memory usage as fraction of available GPU memory.

Regions:

- safe: below 70%;
- caution: 70–90%;
- critical: 90–100%;
- OOM: above 100%.

Do not rely on color alone. Add labels, patterns, or icons.

Hover:

- weight memory;
- KV memory;
- reserved memory;
- remaining headroom.

## Chart 8 — Context versus maximum concurrency

Question: **How quickly does long context consume concurrency?**

Type: line chart.

X:

- context tokens.

Y:

- maximum memory-feasible active requests.

Optional series:

- FP16 KV;
- FP8 KV;
- INT8 KV;
- GQA/MQA alternatives.

## Chart 9 — Attention scaling comparison

Question: **Which strategies avoid full all-to-all attention growth?**

Type: normalized log-log line chart.

X:

- sequence length.

Y:

- normalized attention work.

Series:

- exact full;
- Flash exact;
- sliding window;
- block sparse;
- linear/state-space proxy;
- bounded retrieval context.

Must include this warning:

> This chart compares normalized work under simplified assumptions. It does not predict provider invoices or model quality.

## Chart 10 — Total parameters versus memory

Question: **How much memory is required to hold the model?**

Type: line chart.

X:

- total parameters.

Y:

- GB.

Series:

- FP16/BF16;
- INT8/FP8;
- INT4.

Overlay:

- GPU memory capacities as horizontal bands if configured.

## Chart 11 — Active parameters versus normalized token compute

Question: **How does active model size affect per-token work?**

Type: scatter.

X:

- active parameters.

Y:

- normalized compute or calibrated cost/token.

Point size:

- total parameters.

Point category:

- dense;
- MoE.

Tooltip:

- routing/communication penalty;
- total and active parameters.

## Chart 12 — Load versus tail latency

Question: **Why does latency become unstable near saturation?**

Type: line chart.

X:

- offered load or utilization `rho`.

Y:

- latency.

Series:

- p50;
- p95;
- p99.

Mark `rho = 1` as unstable.

## Chart 13 — Tool-call amplification

Question: **How do tools amplify cost and latency?**

Type: stacked bar or area chart.

X:

- maximum tool calls or expected steps.

Stacks:

- model input;
- model output;
- tool API cost;
- tool latency;
- retry overhead.

A second compact chart can show context growth from accumulated tool results.

## Chart 14 — Retrieval chunks versus cost and quality proxy

Question: **Where is the retrieval sweet spot?**

Type: aligned small multiples.

X:

- retrieved chunk count.

Top Y:

- cost/request.

Bottom Y:

- quality proxy.

Mark:

- plateau point;
- overload/noise region;
- context-budget limit.

## Chart 15 — Expected versus worst-case cost

Question: **How much uncertainty remains?**

Type: grouped bar or interval chart.

Categories:

- model tokens;
- tools;
- retries;
- retrieval;
- infrastructure.

Series:

- expected;
- worst-case.

Show ratio:

```text
worst-case / expected
```

## Chart 16 — Cost per successful task

Question: **Which routing strategy is economically best after failure?**

Type: bar chart.

Categories:

- always small;
- always medium;
- always large;
- small → medium fallback;
- small → medium → large.

Y:

- dollars/successful task.

Also display:

- success probability;
- expected latency;
- worst-case latency.

## Chart 17 — Scenario comparison table

Question: **Which scenario wins for the stated objective?**

Columns:

- scenario;
- expected cost;
- worst-case cost;
- p95 latency;
- throughput;
- max concurrency;
- success probability;
- cost/success;
- memory headroom.

Allow sorting by metric. Do not auto-declare a single winner without an objective function.

## Recommended first-release chart set

Build these first:

1. Token composition
2. Context vs latency
3. KV heatmap
4. Context vs concurrency
5. Batch throughput/latency frontier
6. Attention scaling comparison
7. Tool-call amplification
8. Expected vs worst-case cost

This set is sufficient to create a strong causal understanding.
