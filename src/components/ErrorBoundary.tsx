import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { clearAppCachesAndReload } from '../utils/cacheUtils';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isClearing: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
    isClearing: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      message: error?.message || 'Неизвестная ошибка при загрузке расписания',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ML-243 ErrorBoundary]', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetCache = async () => {
    this.setState({ isClearing: true });
    await clearAppCachesAndReload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-lg p-6 text-center space-y-4">
            <img
              src="/icon-header.png"
              alt="ML-243"
              className="w-12 h-12 rounded-2xl mx-auto shadow-xs"
            />
            <div className="space-y-1.5">
              <h1 className="text-base font-extrabold text-slate-900">
                Не удалось отобразить расписание
              </h1>
              <p className="text-xs text-slate-500 leading-relaxed">
                Возможно, в кэше сохранилась старая версия приложения. Попробуйте перезагрузить страницу или сбросить кэш.
              </p>
            </div>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Перезагрузить</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetCache}
                disabled={this.state.isClearing}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${this.state.isClearing ? 'animate-spin' : ''}`} />
                <span>{this.state.isClearing ? 'Сбрасываем кэш…' : 'Обновить кэш и перезагрузить'}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
