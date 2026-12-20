import React, { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X, MoreVertical } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isSafari, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="flex items-center justify-center gap-1.5 min-h-[38px] px-3 sm:px-3.5 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 active:bg-violet-200/70 text-violet-800 border border-violet-200 text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
        title="Установить приложение ML-243 на устройство"
        aria-label="Установить приложение на устройство"
      >
        <Download className="w-3.5 h-3.5 text-violet-700 shrink-0" />
        <span>Установить</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/55 backdrop-blur-xs"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div
            className="w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200/90 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile drag affordance */}
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto -mt-1 sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icon-header.png"
                  alt="ML-243"
                  className="w-11 h-11 rounded-xl shrink-0"
                />
                <div>
                  <h3 id="pwa-install-title" className="text-base font-bold text-slate-900 leading-tight">
                    Установить ML-243
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Быстрый доступ с экрана и работа офлайн
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shrink-0"
                aria-label="Закрыть окно"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS || isSafari ? (
              <div className="space-y-3 bg-violet-50/60 border border-violet-100 rounded-2xl p-4">
                <p className="text-xs font-semibold text-violet-900 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                  <span>Установка на {isIOS ? 'iPhone / iPad (Safari)' : 'Safari'}</span>
                </p>
                <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-white border border-violet-200 text-violet-700 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span className="flex items-center gap-1 flex-wrap">
                      Нажмите кнопку
                      <strong className="inline-flex items-center gap-1 text-slate-900 font-semibold">
                        <Share className="w-3.5 h-3.5 text-violet-600" />
                        Поделиться
                      </strong>
                      в панели Safari.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-white border border-violet-200 text-violet-700 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span className="flex items-center gap-1 flex-wrap">
                      Прокрутите вниз и выберите
                      <strong className="inline-flex items-center gap-1 text-slate-900 font-semibold">
                        <PlusSquare className="w-3.5 h-3.5 text-violet-600" />
                        На экран «Домой»
                      </strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-white border border-violet-200 text-violet-700 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      Нажмите <strong className="text-slate-900 font-semibold">Добавить</strong> в правом верхнем углу.
                    </span>
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3 bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
                <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                  <span>Установка через меню браузера</span>
                </p>
                <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-white border border-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span className="flex items-center gap-1 flex-wrap">
                      Откройте меню браузера
                      <MoreVertical className="w-3.5 h-3.5 text-slate-500" />
                      или значок установки в адресной строке.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-white border border-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Выберите <strong className="text-slate-900 font-semibold">Установить приложение</strong> или <strong className="text-slate-900 font-semibold">Добавить на главный экран</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[42px] rounded-xl bg-violet-700 hover:bg-violet-800 active:bg-violet-900 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
};
