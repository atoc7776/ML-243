import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Share2, QrCode } from 'lucide-react';
import { GROUP_NAME } from '../data/scheduleData';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setQrFailed(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentUrl = window.location.origin + window.location.pathname;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
    } catch {
      const input = document.createElement('input');
      input.value = currentUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Расписание занятий ${GROUP_NAME}`,
          text: `Актуальное расписание занятий группы ${GROUP_NAME}`,
          url: currentUrl,
        });
      } catch {
        // User cancelled share dialog
      }
    } else {
      handleCopyLink();
    }
  };

  const qrSvgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    currentUrl
  )}&bgcolor=ffffff&color=3b0764&margin=6`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div
        className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto -mt-1 sm:hidden" />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 id="share-modal-title" className="text-base font-bold text-slate-900 leading-tight">
                Поделиться расписанием
              </h3>
              <p className="text-xs text-slate-500">
                Группа {GROUP_NAME} · Прямой доступ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            aria-label="Закрыть окно"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Link copy box */}
        <div className="space-y-1.5">
          <label htmlFor="share-url-input" className="text-xs font-semibold text-slate-700">
            Ссылка на расписание
          </label>
          <div className="flex items-center gap-2">
            <input
              id="share-url-input"
              type="text"
              readOnly
              value={currentUrl}
              className="flex-1 min-w-0 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 select-all focus:outline-none focus:border-violet-400"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 active:bg-violet-900 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Скопировано' : 'Копировать'}</span>
            </button>
          </div>
        </div>

        {/* QR code with offline fallback */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 flex flex-col items-center justify-center text-center space-y-2">
          <div className="p-2 bg-white rounded-xl border border-slate-200 w-40 h-40 flex items-center justify-center">
            {qrFailed ? (
              <div className="flex flex-col items-center justify-center text-slate-400 gap-1.5 px-2">
                <QrCode className="w-10 h-10 text-violet-300" />
                <span className="text-[11px] leading-snug">
                  QR-код доступен при подключении к сети
                </span>
              </div>
            ) : (
              <img
                src={qrSvgUrl}
                alt="QR-код для перехода к расписанию"
                referrerPolicy="no-referrer"
                onError={() => setQrFailed(true)}
                className="w-36 h-36 rounded-lg object-contain"
              />
            )}
          </div>
          <p className="text-xs text-slate-500">
            Наведите камеру смартфона для быстрого перехода
          </p>
        </div>

        <button
          type="button"
          onClick={handleNativeShare}
          className="w-full min-h-[42px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-800 text-xs font-semibold border border-violet-200 transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4 text-violet-700" />
          <span>Отправить в Telegram / соцсети</span>
        </button>
      </div>
    </div>
  );
};
