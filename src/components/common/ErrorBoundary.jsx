import React from 'react';
import { RefreshCw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Intentionally avoid logging sensitive internals to client console in production
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090b] px-4 text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#ff5c00]">
            Unexpected Application Error
          </p>
          <h1 className="mt-3 text-2xl font-bold">Something went wrong</h1>
          <p className="mt-2 max-w-md text-sm text-zinc-400">
            Please reload the page to recover. If the issue persists, verify your configuration.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-orange-pill mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

