# 09 — Testing and acceptance

## Unit-test principles

Test pure domain functions independently from React.

Required categories:

1. token accounting;
2. API pricing;
3. weight memory;
4. KV-cache memory;
5. memory feasibility;
6. attention scaling;
7. prefill/decode latency;
8. queue instability;
9. expected agent steps;
10. fallback routing;
11. worst-case budgets;
12. input validation.

Use `specs/test-vectors.json`.

## Core invariants

Unless a selected model explicitly changes the relationship:

- increasing output tokens must not reduce decode latency;
- increasing context must not reduce KV memory;
- increasing total parameters must not reduce weight memory;
- increasing cache hit rate must not increase API input cost when cached price is lower;
- increasing available GPU memory must not reduce memory-feasible concurrency;
- active parameters must not exceed total parameters;
- worst-case cost must be greater than or equal to expected cost;
- cost per successful task must be at least expected cost when success probability is at most one;
- queue status is unstable when offered load is at least one;
- OOM is true when total memory exceeds available memory.

## Numerical safety tests

All outputs must be finite for valid inputs.

Explicitly test:

- zero output tokens;
- zero tool calls;
- zero retrieval calls;
- context equal to one token;
- huge but allowed context;
- cache hit of zero and one;
- extremely low utilization;
- active parameters equal total parameters;
- available KV memory equal zero;
- retry probability equal zero and one;
- maximum steps equal one.

## UI acceptance criteria

### Scenario controls

- Every slider has a synchronized numeric input.
- Keyboard adjustment works.
- Units are visible.
- Invalid values produce an error message.
- Reset restores preset defaults.
- Baseline remains unchanged when current scenario changes.

### Charts

- All axes have labels and units.
- Selected scenario is visible.
- Baseline comparison is visible when enabled.
- OOM/unstable regions are labeled.
- Every chart has a text summary.
- Tooltips show raw values.
- Log-axis charts handle zero safely.
- Resize does not clip labels.

### Import/export

- Exported JSON reimports without losing values.
- Invalid JSON produces a useful message.
- Unsupported schema versions are rejected or migrated.
- Imported scenario names are sanitized for display.

### Accessibility

- Complete control flow is usable with keyboard.
- Focus order is logical.
- Screen reader can access metric values and chart summaries.
- Color is not the only status signal.
- Reduced-motion preference is respected.

## End-to-end flows

### E2E 1 — Context shock

1. Load conversational preset.
2. Pin baseline.
3. Increase history from 4k to 64k.
4. Confirm:
   - total input increases;
   - KV memory increases;
   - max concurrency decreases;
   - p95 latency increases at fixed RPS;
   - causal explanation mentions KV cache.
5. Apply bounded-memory preset.
6. Confirm improvement against baseline.

### E2E 2 — Batch frontier

1. Load interactive API preset.
2. Sweep batch size from 1 to 32.
3. Confirm throughput initially increases.
4. Confirm SLA-invalid or OOM points are visibly marked.
5. Switch to offline batch preset.
6. Confirm a larger batch becomes acceptable.

### E2E 3 — Agent budget

1. Load research-agent preset.
2. Increase max tool calls and retries.
3. Confirm worst-case cost grows.
4. Set max dollar budget below current worst case.
5. Confirm budget violation appears.
6. Choose `reduce-tools` degradation policy.
7. Confirm proposed safe configuration.

### E2E 4 — Dense versus MoE

1. Compare dense and MoE presets.
2. Confirm MoE point has:
   - larger total than active parameters;
   - weight memory based on total parameters;
   - compute proxy based mainly on active parameters;
   - visible communication penalty.
3. Confirm no claim that MoE equals dense active-size cost exactly.

### E2E 5 — Scenario portability

1. Modify a scenario.
2. Export JSON.
3. Reset.
4. Import JSON.
5. Confirm all values and calibration mode are restored.

## Visual-regression targets

Capture:

- desktop overview;
- mobile overview;
- KV heatmap safe and OOM cases;
- comparison table;
- assumption drawer;
- validation errors;
- dark mode if supported.

## Performance acceptance

On a typical laptop:

- control-to-headline update under 50 ms for ordinary inputs;
- chart update under 150 ms;
- heatmap update under 300 ms;
- no more than 100 line points per series by default;
- no main-thread blocking loops over enormous token domains.
