import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  label: string;
  onReset?: () => void;
}
interface State {
  error: Error | null;
}

/** Isolates a visualization / import section so one calculation error cannot
 *  blank the whole app. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Surfaced in dev tools; no remote logging.
    console.error(`[${this.props.label}]`, error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div className="error-boundary" role="alert">
          <p className="eyebrow" style={{ color: "var(--red)" }}>
            {this.props.label} failed to render
          </p>
          <p style={{ margin: "6px 0 12px", fontSize: 13 }}>
            A calculation produced an unexpected value. The rest of the app is
            unaffected.
          </p>
          <code style={{ fontSize: 11.5 }}>{this.state.error.message}</code>
          <div style={{ marginTop: 12 }}>
            <button
              className="btn"
              onClick={() => {
                this.setState({ error: null });
                this.props.onReset?.();
              }}
            >
              Reset this section
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
