import { useStore, type SectionId } from "../state/store";

const SECTIONS: { id: SectionId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "request", label: "Request" },
  { id: "serving", label: "Serving" },
  { id: "architecture", label: "Architecture" },
  { id: "rag-agents", label: "RAG & Agents" },
  { id: "predictability", label: "Predictability" },
  { id: "compare", label: "Compare" },
  { id: "assumptions", label: "Assumptions" },
];

export function Navigation() {
  const { state, dispatch } = useStore();
  return (
    <nav className="nav-tabs" aria-label="Sections">
      {SECTIONS.map((sec, i) => (
        <button
          key={sec.id}
          className={`nav-tab ${state.ui.activeSection === sec.id ? "active" : ""}`}
          aria-current={state.ui.activeSection === sec.id ? "page" : undefined}
          onClick={() => {
            dispatch({ type: "setSection", section: sec.id });
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <span className="idx">{String(i + 1).padStart(2, "0")}</span>
          {sec.label}
        </button>
      ))}
    </nav>
  );
}
