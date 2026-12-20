import React from 'react';
import { Share2 } from 'lucide-react';
import { GROUP_NAME } from '../data/scheduleData';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  onOpenShare: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenShare }) => {
  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Brand zone */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
          <img
            src="/icon-header.png"
            alt={`Логотип ${GROUP_NAME}`}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl shrink-0 shadow-xs"
          />
          <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight whitespace-nowrap">
            <span className="sm:hidden">{GROUP_NAME}</span>
            <span className="hidden sm:inline">Расписание {GROUP_NAME}</span>
          </span>
        </div>

        {/* Actions: compact PWA install + share */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            onClick={onOpenShare}
            className="flex items-center justify-center gap-1.5 min-h-[38px] px-3 sm:px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 active:bg-violet-900 text-white text-xs font-semibold transition-all duration-150 shadow-xs cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
            aria-label="Поделиться расписанием"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Поделиться</span>
          </button>
        </div>
      </div>
    </header>
  );
};
