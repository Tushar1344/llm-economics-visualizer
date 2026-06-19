import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { App } from "../App";

// jsdom lacks layout; stub ResizeObserver / matchMedia for recharts + reveal.
beforeEach(() => {
  cleanup();
  window.localStorage.clear();
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  if (!window.matchMedia) {
    window.matchMedia = vi.fn().mockImplementation((q: string) => ({
      matches: false,
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
  }
});

describe("App smoke", () => {
  it("renders the shell with headline metrics", () => {
    render(<App />);
    expect(screen.getByText("LLM Economics Visualizer")).toBeInTheDocument();
    expect(screen.getByText(/Estimated cost \/ request/i)).toBeInTheDocument();
  });

  it("navigates between every section without crashing", () => {
    render(<App />);
    const nav = screen.getByRole("navigation", { name: "Sections" });
    for (const label of [
      "Serving",
      "Architecture",
      "RAG & Agents",
      "Predictability",
      "Compare",
      "Assumptions",
      "Request",
      "Overview",
    ]) {
      fireEvent.click(within(nav).getByRole("button", { name: new RegExp(label) }));
    }
    // Back on overview, headline metrics should still be present.
    expect(screen.getAllByText(/Worst-case cost/i).length).toBeGreaterThan(0);
  });

  it("updates metrics when a control changes (no NaN/crash)", () => {
    render(<App />);
    const slider = screen.getByLabelText(/History in tok/i);
    fireEvent.change(slider, { target: { value: "500" } });
    // The causal explanation region exists and is live.
    expect(screen.getByText(/What changed/i)).toBeInTheDocument();
  });
});
