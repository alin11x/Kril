import { Component, type ErrorInfo, type ReactNode } from 'react';
import { COPY } from '../i18n/translations';
import type { Language } from '../types';

interface ErrorBoundaryProps {
  language: Language;
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled gracefully in UI
  }

  handleRecover = () => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }
      const t = COPY[this.props.language];
      return (
        <div className="max-w-xl mx-auto my-16 px-6 py-10 rounded-2xl bg-white dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-[#102c40] dark:text-[#f7fafc]">
            {t.errorBoundary.title}
          </h2>
          <p className="text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75">
            {t.errorBoundary.body}
          </p>
          <button
            type="button"
            onClick={this.handleRecover}
            className="kril-btn inline-flex items-center px-5 py-2.5 min-h-[44px] text-sm font-bold text-[#102c40] bg-[#dbff00] hover:bg-[#c9eb00] rounded-lg cursor-pointer"
          >
            {t.errorBoundary.retryBtn}
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
