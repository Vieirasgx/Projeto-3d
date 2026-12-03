import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Erro inesperado na aplicação.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#dfe9d3] dark:bg-[#1d2a19] text-[#1f2e18] dark:text-[#e6eedb] p-6">
          <div className="max-w-md w-full bg-[#fafcf6] dark:bg-[#182215] border border-[#3f7a2a]/35 rounded-2xl p-6 shadow-xl space-y-3 text-center">
            <h1 className="font-[var(--font-display)] font-bold text-lg">
              Algo interrompeu a sessão
            </h1>
            <p className="text-xs opacity-80 break-words">
              Ocorreu uma falha ao sincronizar os dados. Você pode recarregar para continuar explorando a escola.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-xl text-sm font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
