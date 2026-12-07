import { Component, ReactNode } from 'react';

interface Props { children: ReactNode; }
interface State { hasError: boolean; error: Error | null; }

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: any) {
    console.error('Page crash:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: 40, textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, backgroundColor: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16, fontSize: 28 }}>⚠️</div>
          <h2 style={{ fontSize: 18, fontWeight: 600, color: '#1F2937', marginBottom: 8 }}>Something went wrong</h2>
          <p style={{ fontSize: 14, color: '#6B7280', marginBottom: 16, maxWidth: 400 }}>
            {this.state.error?.message || 'An unexpected error occurred.'}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              // Force full page reload to reset everything
              window.location.hash = '#/';
              window.location.reload();
            }}
            style={{ padding: '8px 20px', borderRadius: 8, backgroundColor: '#2F7F7F', color: 'white', border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 500 }}>
            Go to Dashboard
          </button>
          <details style={{ marginTop: 20, fontSize: 12, color: '#9CA3AF', maxWidth: 500 }}>
            <summary style={{ cursor: 'pointer' }}>Error Details</summary>
            <pre style={{ textAlign: 'left', whiteSpace: 'pre-wrap', marginTop: 8 }}>{this.state.error?.stack}</pre>
          </details>
        </div>
      );
    }
    return this.props.children;
  }
}
