import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'Unexpected error';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        readable = `${parsed.operationType || 'Database'}: ${parsed.error}`;
      }
    } catch {
      // plain error text
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('MIP SENTINEL ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f3f6fb] p-4">
          <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h1 className="text-base font-bold text-[#142b4a]">
                  စနစ်ချိတ်ဆက်မှု အမှားအယွင်း ဖြစ်ပေါ်နေပါသည်
                </h1>
                <p className="mt-1 text-xs text-slate-600 break-words">
                  {this.state.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#142b4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e4569]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>ပြန်လည်စတင်ရန် (Reload)</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
