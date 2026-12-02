'use client';
// Localised error boundary with a light-glass recovery card.
import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode; label?: string }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[Capital Watch] UI error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="max-w-lg mx-auto mt-10 bg-white/95 backdrop-blur-md border border-rose-200 rounded-2xl p-6 text-center shadow-sm">
        <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
        <h2 className="text-base font-bold text-slate-900 mt-3">{this.props.label || 'This section hit an unexpected error'}</h2>
        <p className="text-xs text-slate-600 mt-1 font-mono break-words">{this.state.error.message}</p>
        <button
          onClick={() => this.setState({ error: null })}
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Try again
        </button>
      </div>
    );
  }
}

