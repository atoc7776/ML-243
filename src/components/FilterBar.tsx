import React from 'react';
import { GraduationCap, Layers, RotateCcw } from 'lucide-react';
import { DisciplineInfo } from '../types';
import { DisciplineIcon } from './DisciplineIcon';

export const EXAMS_FILTER_ID = 'exams_consults';

interface FilterBarProps {
  disciplines: DisciplineInfo[];
  selectedDiscipline: string;
  onSelectDiscipline: (disciplineId: string) => void;
  pairCountsBySubject: Record<string, number>;
  examConsultCount: number;
  hasSchedulePairs: boolean;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  disciplines,
  selectedDiscipline,
  onSelectDiscipline,
  pairCountsBySubject,
  examConsultCount,
  hasSchedulePairs,
}) => {
  const isExamsSelected = selectedDiscipline === EXAMS_FILTER_ID;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="text-[11px] font-semibold text-slate-500">
          Дисциплины
        </span>
        {selectedDiscipline !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectDiscipline('all')}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 hover:text-violet-900 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Сбросить</span>
          </button>
        )}
      </div>

      {/* Compact horizontal filter buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none -mx-1 px-1">
        <button
          type="button"
          onClick={() => onSelectDiscipline('all')}
          className={`flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 shrink-0 cursor-pointer border whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
            selectedDiscipline === 'all'
              ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
              : 'bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50 hover:border-slate-300'
          }`}
        >
          <span
            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
              selectedDiscipline === 'all'
                ? 'bg-white/15 text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Layers className="w-3 h-3" />
          </span>
          <span>Все предметы</span>
        </button>

        {examConsultCount > 0 && (
          <button
            type="button"
            onClick={() =>
              onSelectDiscipline(isExamsSelected ? 'all' : EXAMS_FILTER_ID)
            }
            className={`flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 shrink-0 cursor-pointer border whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
              isExamsSelected
                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                : 'bg-rose-50/70 text-rose-800 border-rose-200/90 hover:bg-rose-100/70 hover:border-rose-300'
            }`}
            title="Показать экзамены и консультации"
            aria-label="Экзамены и консультации"
          >
            <span
              className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                isExamsSelected
                  ? 'bg-white/22 text-white'
                  : 'bg-rose-500/15 text-rose-600'
              }`}
            >
              <GraduationCap className="w-3 h-3" />
            </span>
            <span>Экзамены</span>
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                isExamsSelected ? 'text-white/85' : 'text-rose-600/80'
              }`}
            >
              {examConsultCount}
            </span>
          </button>
        )}

        {disciplines.map((d) => {
          const isSelected = selectedDiscipline === d.id;
          const count = pairCountsBySubject[d.id] || 0;

          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDiscipline(isSelected ? 'all' : d.id)}
              style={
                isSelected
                  ? {
                      backgroundColor: d.accentColor,
                      borderColor: d.accentColor,
                      color: '#ffffff',
                    }
                  : undefined
              }
              className={`flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 shrink-0 cursor-pointer border whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
                isSelected
                  ? 'shadow-xs'
                  : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <span
                className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors"
                style={{
                  backgroundColor: isSelected
                    ? 'rgba(255, 255, 255, 0.22)'
                    : `${d.accentColor}16`,
                  color: isSelected ? '#ffffff' : d.accentColor,
                }}
              >
                <DisciplineIcon name={d.icon} className="w-3 h-3" />
              </span>
              <span>{d.shortTitle}</span>
              {hasSchedulePairs && count > 0 && (
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    isSelected ? 'text-white/80' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
