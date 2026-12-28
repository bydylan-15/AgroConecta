import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado en la aplicación.',
    };
  }

  handleRecargar = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-tierra-50 px-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 shadow-card p-7 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">Algo salió mal en AgroConecta</h1>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{this.state.errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={this.handleRecargar}
              className="inline-flex items-center justify-center gap-2 bg-agro-700 hover:bg-agro-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
