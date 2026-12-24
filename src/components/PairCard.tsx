import React from 'react';
import { Clock, GraduationCap, MapPin, MessageSquareText, User } from 'lucide-react';
import { PairItem, PairType } from '../types';
import { DISCIPLINES } from '../data/scheduleData';
import { DisciplineIcon } from './DisciplineIcon';

interface PairCardProps {
  pair: PairItem;
  status: 'current' | 'next' | 'past' | 'upcoming';
  onSelectSubject?: (subjectId: string) => void;
}

const TYPE_LABELS: Record<PairType, { label: string; colorClass: string }> = {
  curs: { label: 'Лекция', colorClass: 'text-blue-700' },
  sem: { label: 'Семинар', colorClass: 'text-emerald-700' },
  lab: { label: 'Лабораторная', colorClass: 'text-violet-700' },
  consult: { label: 'Консультация', colorClass: 'text-amber-800' },
  exam: { label: 'Экзамен', colorClass: 'text-rose-700' },
};

export const PairCard: React.FC<PairCardProps> = ({
  pair,
  status,
  onSelectSubject,
}) => {
  const discipline = DISCIPLINES.find((d) => d.id === pair.subjectId);
  const typeConf = TYPE_LABELS[pair.type] || TYPE_LABELS.curs;

  const isExam = pair.type === 'exam';
  const isConsult = pair.type === 'consult';
  const isCurrent = status === 'current';
  const isPast = status === 'past';
  const isNext = status === 'next';

  const accent = isCurrent
    ? '#059669'
    : isExam
    ? '#e11d48'
    : isConsult
    ? '#d97706'
    : discipline?.accentColor || '#6d28d9';

  const cardSurfaceClass = isCurrent
    ? 'bg-emerald-50/85 border border-emerald-300 border-l-[3px] border-l-emerald-500 shadow-sm ring-1 ring-emerald-400/25'
    : isPast
    ? 'bg-slate-50/80 border border-slate-200/70 opacity-50 grayscale-[25%] hover:opacity-85'
    : isExam
    ? 'bg-rose-50/65 border border-rose-200/75 border-l-[3px] border-l-rose-500 shadow-xs hover:bg-rose-50/90'
    : isConsult
    ? 'bg-amber-50/70 border border-amber-200/75 border-l-[3px] border-l-amber-500 shadow-xs hover:bg-amber-50/95'
    : isNext
    ? 'bg-amber-50/40 border border-amber-200/80 shadow-2xs'
    : 'bg-white border border-slate-200/85 hover:border-slate-300 hover:shadow-xs';

  const iconBg = isCurrent
    ? '#d1fae5'
    : isPast
    ? '#e2e8f0'
    : isExam
    ? '#ffe4e6'
    : isConsult
    ? '#fef3c7'
    : `${accent}14`;

  const iconColor = isPast ? '#64748b' : isCurrent ? '#047857' : accent;

  return (
    <article
      className={`group rounded-2xl p-3.5 sm:p-4.5 transition-all duration-150 ${cardSurfaceClass}`}
    >
      <div className="flex items-start gap-3.5">
        {/* Discipline / event icon tile */}
        <button
          type="button"
          onClick={() => onSelectSubject && pair.subjectId && onSelectSubject(pair.subjectId)}
          className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 hover:scale-105 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
          style={{
            backgroundColor: iconBg,
            color: iconColor,
          }}
          title={
            isExam || isConsult
              ? 'Показать все экзамены и консультации'
              : discipline
              ? `Фильтровать по: ${discipline.ruTitle}`
              : undefined
          }
          aria-label={
            isExam
              ? `Экзамен: ${pair.title}`
              : isConsult
              ? `Консультация: ${pair.title}`
              : discipline
              ? `Фильтровать по предмету ${discipline.ruTitle}`
              : 'Фильтровать по предмету'
          }
        >
          {isExam ? (
            <GraduationCap className="w-5 h-5" />
          ) : isConsult ? (
            <MessageSquareText className="w-5 h-5" />
          ) : (
            <DisciplineIcon name={discipline?.icon || 'BookOpen'} className="w-5 h-5" />
          )}
        </button>

        {/* Main card content */}
        <div className="flex-1 min-w-0 space-y-2">
          {/* Clean metadata line with highlighted badge for live, exam & consultation */}
          <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
            <div className="flex items-center gap-2 flex-wrap text-slate-500">
              <span
                className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                  isCurrent
                    ? 'text-emerald-800'
                    : isPast
                    ? 'text-slate-500'
                    : 'text-slate-900'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {pair.time || '—'}
              </span>
              {String(pair.room || '').trim() !== '' && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span
                    className={`inline-flex items-center gap-1 font-medium ${
                      isPast ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    Ауд. {String(pair.room).trim()}
                  </span>
                </>
              )}
              {isExam ? (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                    isPast
                      ? 'bg-slate-200 text-slate-600'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  Экзамен
                </span>
              ) : isConsult ? (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                    isPast
                      ? 'bg-slate-200 text-slate-600'
                      : 'bg-amber-500 text-white'
                  }`}
                >
                  Консультация
                </span>
              ) : (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span
                    className={`font-semibold ${
                      isPast ? 'text-slate-400' : typeConf.colorClass
                    }`}
                  >
                    {typeConf.label}
                  </span>
                </>
              )}
            </div>

            {isCurrent && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold whitespace-nowrap shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
                <span>Идёт сейчас</span>
              </span>
            )}
            {isNext && (
              <span className="text-xs font-semibold text-amber-700 whitespace-nowrap">
                Следующая
              </span>
            )}
            {isPast && (
              <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
                Завершена
              </span>
            )}
          </div>

          {/* Subject title */}
          <h3
            className={`text-[15px] sm:text-base font-bold leading-snug ${
              isPast ? 'text-slate-500' : 'text-slate-900'
            }`}
          >
            {pair.title || discipline?.ruTitle || 'Занятие'}
          </h3>

          {/* Teacher row */}
          {String(pair.teacherName || '').trim() !== '' && (
            <div
              className={`flex items-center justify-between gap-2 text-xs pt-0.5 ${
                isPast ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate font-medium">{pair.teacherName}</span>
              </div>

              {pair.building && (
                <span className="text-slate-400 hidden sm:inline shrink-0">
                  {pair.building}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
