import { Component } from "react";

import {
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
    };
  }

  static getDerivedStateFromError() {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error(
      "BuildWise application error:",
      error,
      errorInfo
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">

          <div className="bg-white border border-slate-200 rounded-2xl p-10 max-w-lg w-full text-center shadow-sm">

            <AlertTriangle
              size={60}
              className="mx-auto text-amber-500 mb-6"
            />

            <h1 className="text-3xl font-bold text-slate-900">
              Something went wrong
            </h1>

            <p className="text-slate-500 mt-4">
              BuildWise encountered an unexpected error.
              Please reload the application.
            </p>

            <button
              onClick={() => window.location.reload()}
              className="flex items-center justify-center gap-2 bg-slate-900 text-white rounded-lg px-6 py-3 mx-auto mt-6"
            >
              <RefreshCw size={20} />
              Reload Application
            </button>

          </div>

        </div>
      );
    }

    return this.props.children;
  }
}