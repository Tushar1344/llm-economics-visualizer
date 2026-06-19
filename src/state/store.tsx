import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from "react";
import type {
  AgentConfig,
  ModelConfig,
  PricingConfig,
  RequestBudgets,
  RequestShape,
  RetrievalConfig,
  Scenario,
  ServingConfig,
  CalibrationMode,
} from "../domain/types";
import { instantiatePreset } from "../data/presets";

export type SectionId =
  | "overview"
  | "request"
  | "serving"
  | "architecture"
  | "rag-agents"
  | "predictability"
  | "compare"
  | "assumptions";

export type AxisScale = "log" | "linear";

export interface UiState {
  activeSection: SectionId;
  contextAxisScale: AxisScale;
  paramAxisScale: AxisScale;
  drawerOpen: boolean;
  showAdvanced: boolean;
  kvResidency: "expected-half" | "worst-full";
}

export interface AppState {
  currentScenario: Scenario;
  baselineScenario?: Scenario;
  comparedScenarios: Scenario[];
  ui: UiState;
}

type Patch<T> = Partial<T>;

export type Action =
  | { type: "updateRequest"; patch: Patch<RequestShape> }
  | { type: "updateModel"; patch: Patch<ModelConfig> }
  | { type: "updateServing"; patch: Patch<ServingConfig> }
  | { type: "updateAgent"; patch: Patch<AgentConfig> }
  | { type: "updateRetrieval"; patch: Patch<RetrievalConfig> }
  | { type: "updatePricing"; patch: Patch<PricingConfig> }
  | { type: "updateBudgets"; patch: Patch<RequestBudgets> }
  | { type: "renameScenario"; name: string }
  | { type: "applyPreset"; presetId: string }
  | { type: "loadScenario"; scenario: Scenario }
  | { type: "resetScenario" }
  | { type: "duplicateScenario" }
  | { type: "pinBaseline" }
  | { type: "clearBaseline" }
  | { type: "addComparison"; scenario?: Scenario }
  | { type: "removeComparison"; id: string }
  | { type: "clearComparisons" }
  | { type: "setCalibrationMode"; mode: CalibrationMode }
  | { type: "setSection"; section: SectionId }
  | { type: "setUi"; patch: Patch<UiState> };

const STORAGE_KEY = "llm-econ-viz/v1";

function touch(scenario: Scenario): Scenario {
  return { ...scenario, updatedAt: new Date().toISOString() };
}

function freshId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function initialState(): AppState {
  const base: AppState = {
    currentScenario: instantiatePreset("conversational-assistant"),
    baselineScenario: undefined,
    comparedScenarios: [],
    ui: {
      activeSection: "overview",
      contextAxisScale: "log",
      paramAxisScale: "log",
      drawerOpen: false,
      showAdvanced: false,
      kvResidency: "expected-half",
    },
  };
  if (typeof window === "undefined") return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<AppState>;
    return {
      ...base,
      currentScenario: saved.currentScenario ?? base.currentScenario,
      baselineScenario: saved.baselineScenario,
      comparedScenarios: saved.comparedScenarios ?? [],
      ui: { ...base.ui, ...(saved.ui ?? {}) },
    };
  } catch {
    return base;
  }
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "updateRequest":
      return {
        ...state,
        currentScenario: touch({
          ...state.currentScenario,
          request: { ...state.currentScenario.request, ...action.patch },
          mode: state.currentScenario.mode === "calibrated" ? "calibrated" : "illustrative",
        }),
      };
    case "updateModel":
      return {
        ...state,
        currentScenario: touch({
          ...state.currentScenario,
          model: { ...state.currentScenario.model, ...action.patch },
        }),
      };
    case "updateServing":
      return {
        ...state,
        currentScenario: touch({
          ...state.currentScenario,
          serving: { ...state.currentScenario.serving, ...action.patch },
        }),
      };
    case "updateAgent":
      return {
        ...state,
        currentScenario: touch({
          ...state.currentScenario,
          agent: { ...state.currentScenario.agent, ...action.patch },
        }),
      };
    case "updateRetrieval":
      return {
        ...state,
        currentScenario: touch({
          ...state.currentScenario,
          retrieval: { ...state.currentScenario.retrieval, ...action.patch },
        }),
      };
    case "updatePricing":
      return {
        ...state,
        currentScenario: touch({
          ...state.currentScenario,
          pricing: { ...state.currentScenario.pricing, ...action.patch },
        }),
      };
    case "updateBudgets":
      return {
        ...state,
        currentScenario: touch({
          ...state.currentScenario,
          budgets: { ...state.currentScenario.budgets, ...action.patch },
        }),
      };
    case "renameScenario":
      return {
        ...state,
        currentScenario: touch({ ...state.currentScenario, name: action.name }),
      };
    case "applyPreset":
      return {
        ...state,
        currentScenario: instantiatePreset(action.presetId),
      };
    case "loadScenario":
      return { ...state, currentScenario: action.scenario };
    case "resetScenario": {
      // Reset to the preset matching the current scenario id stem, else base.
      const presetId = state.currentScenario.id.replace(/^preset-/, "");
      const map: Record<string, string> = {
        conversation: "conversational-assistant",
        "bounded-memory": "bounded-memory",
        interactive: "interactive-api",
        "offline-batch": "offline-batch",
        rag: "enterprise-rag",
        docqa: "document-qa",
        agent: "research-agent",
        long: "long-context-analysis",
      };
      return {
        ...state,
        currentScenario: instantiatePreset(
          map[presetId] ?? "conversational-assistant",
        ),
      };
    }
    case "duplicateScenario": {
      const copy: Scenario = touch({
        ...state.currentScenario,
        id: freshId("scn"),
        name: `${state.currentScenario.name} (copy)`,
      });
      return { ...state, currentScenario: copy };
    }
    case "pinBaseline":
      return {
        ...state,
        baselineScenario: structuredClone(state.currentScenario),
      };
    case "clearBaseline":
      return { ...state, baselineScenario: undefined };
    case "addComparison": {
      const toAdd = action.scenario ?? state.currentScenario;
      if (state.comparedScenarios.length >= 4) return state;
      if (state.comparedScenarios.some((s) => s.id === toAdd.id)) return state;
      return {
        ...state,
        comparedScenarios: [
          ...state.comparedScenarios,
          structuredClone({ ...toAdd, id: freshId("cmp") }),
        ],
      };
    }
    case "removeComparison":
      return {
        ...state,
        comparedScenarios: state.comparedScenarios.filter(
          (s) => s.id !== action.id,
        ),
      };
    case "clearComparisons":
      return { ...state, comparedScenarios: [] };
    case "setCalibrationMode":
      return {
        ...state,
        currentScenario: touch({ ...state.currentScenario, mode: action.mode }),
      };
    case "setSection":
      return { ...state, ui: { ...state.ui, activeSection: action.section } };
    case "setUi":
      return { ...state, ui: { ...state.ui, ...action.patch } };
    default:
      return state;
  }
}

interface StoreContextValue {
  state: AppState;
  dispatch: Dispatch<Action>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function ScenarioProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage may be unavailable; ignore */
    }
  }, [state]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within ScenarioProvider");
  return ctx;
}
