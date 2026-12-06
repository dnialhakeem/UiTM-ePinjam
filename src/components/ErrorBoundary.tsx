import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ralat aplikasi yang tidak dijangka telah berlaku.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('UiTM ePinjam ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error) {
          friendly = `Operasi Firestore (${parsed.operationType} · ${parsed.path}) gagal: ${parsed.error}`;
        }
      } catch {
        // Plain error message
      }

      return (
        <div className="min-h-screen ambient-mesh flex items-center justify-center p-4">
          <div className="glass-card rounded-xl p-6 max-w-md w-full space-y-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-error-container text-danger flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[26px]">error</span>
            </div>
            <h1 className="font-display text-lg font-bold text-on-surface">
              Ralat Sistem / System Error
            </h1>
            <p className="text-sm text-text-secondary break-words">{friendly}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary-hover transition-colors"
            >
              Cuba Semula / Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
