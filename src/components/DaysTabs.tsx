import React, { useEffect, useRef, useCallback } from 'react';
import { Calendar, CalendarCheck } from 'lucide-react';
import { ScheduleDay } from '../types';
import { DISCIPLINES } from '../data/scheduleData';

interface DaysTabsProps {
  days: ScheduleDay[];
  selectedDate: string;
  todayDateStr: string;
  periodLabel: string;
  onSelectDate: (date: string) => void;
  onGoToToday: () => void;
}

const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

export const DaysTabs: React.FC<DaysTabsProps> = ({
  days,
  selectedDate,
  todayDateStr,
  periodLabel,
  onSelectDate,
  onGoToToday,
}) => {
  const isTodaySelected = selectedDate === todayDateStr;
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const centerTab = useCallback(
    (dateStr: string, smooth: boolean = true) => {
      const container = containerRef.current;
      if (!container) return;

      const btn = tabRefs.current.get(dateStr);
      if (!btn) {
        if (days.length > 0 && dateStr < days[0].date) {
          container.scrollTo({ left: 0, behavior: smooth ? 'smooth' : 'auto' });
        }
        return;
      }

      const containerWidth = container.clientWidth;
      const btnLeft = btn.offsetLeft;
      const btnWidth = btn.offsetWidth;
      const targetScrollLeft = btnLeft - containerWidth / 2 + btnWidth / 2;

      container.scrollTo({
        left: Math.max(0, targetScrollLeft),
        behavior: smooth ? 'smooth' : 'auto',
      });
    },
    [days]
  );

  useEffect(() => {
    const target = selectedDate || todayDateStr;
    centerTab(target, false);
    const timer = setTimeout(() => centerTab(target, false), 60);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days.length]);

  useEffect(() => {
    if (selectedDate) {
      centerTab(selectedDate, true);
    }
  }, [selectedDate, centerTab]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5 text-xs">
          <Calendar className="w-3.5 h-3.5 text-violet-600 shrink-0" />
          <span className="font-semibold text-slate-700">Дни занятий</span>
          <span className="text-slate-400" aria-hidden="true">·</span>
          <span className="text-slate-500">{periodLabel}</span>
        </div>

        {!isTodaySelected && (
          <button
            type="button"
            onClick={() => {
              onGoToToday();
              centerTab(todayDateStr, true);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900 bg-violet-50 hover:bg-violet-100 border border-violet-200/80 px-2.5 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <CalendarCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Сегодня</span>
          </button>
        )}
      </div>

      <div
        ref={containerRef}
        className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5 scrollbar-none scroll-smooth -mx-1 px-1"
      >
        {days.map((day) => {
          const isSelected = day.date === selectedDate;
          const isToday = day.date === todayDateStr;
          const parts = day.date.split('-');
          const dayNum = Number(parts[2]);
          const monthShort = MONTHS_SHORT[Number(parts[1]) - 1] || '';

          // Collect color indicators (highlight exams/consultations prominently)
          const hasExam = day.pairs.some((p) => p.type === 'exam');
          const hasConsult = day.pairs.some((p) => p.type === 'consult');
          const indicatorColors: string[] = [];
          if (hasExam) indicatorColors.push('#e11d48');
          if (hasConsult) indicatorColors.push('#d97706');
          const regularSubjectIds = Array.from(
            new Set(
              day.pairs
                .filter((p) => p.type !== 'exam' && p.type !== 'consult')
                .map((p) => p.subjectId)
            )
          );
          regularSubjectIds.forEach((id) => {
            if (indicatorColors.length < 4) {
              const match = DISCIPLINES.find((d) => d.id === id);
              indicatorColors.push(match?.accentColor || '#7c3aed');
            }
          });

          const pairCountLabel =
            day.pairs.length === 1
              ? 'пара'
              : day.pairs.length < 5
              ? 'пары'
              : 'пар';

          return (
            <button
              key={day.date}
              type="button"
              ref={(el) => {
                if (el) tabRefs.current.set(day.date, el);
                else tabRefs.current.delete(day.date);
              }}
              onClick={() => {
                onSelectDate(day.date);
                centerTab(day.date, true);
              }}
              className={`flex flex-col items-center justify-center min-w-[66px] sm:min-w-[78px] min-h-[66px] py-1.5 px-2 rounded-2xl border transition-all duration-150 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
                isSelected
                  ? 'bg-violet-700 text-white border-violet-700 shadow-sm'
                  : isToday
                  ? 'bg-emerald-50/80 text-emerald-950 border-emerald-300 hover:bg-emerald-100/70'
                  : 'bg-slate-50/80 text-slate-700 border-slate-200/80 hover:bg-white hover:border-slate-300'
              }`}
              aria-pressed={isSelected}
              aria-label={`${day.dayOfWeekRu}, ${dayNum} ${monthShort}, ${day.pairs.length} ${pairCountLabel}`}
            >
              <span
                className={`text-[11px] font-semibold ${
                  isSelected
                    ? 'text-violet-200'
                    : isToday
                    ? 'text-emerald-700'
                    : 'text-slate-400'
                }`}
              >
                {isToday ? 'Сег.' : day.shortDayRu}
              </span>

              <div className="flex items-baseline gap-1 mt-0.5">
                <span
                  className={`text-lg font-extrabold tabular-nums leading-none ${
                    isSelected
                      ? 'text-white'
                      : isToday
                      ? 'text-emerald-950'
                      : 'text-slate-900'
                  }`}
                >
                  {dayNum}
                </span>
                <span
                  className={`text-[10px] font-medium ${
                    isSelected
                      ? 'text-violet-200'
                      : isToday
                      ? 'text-emerald-700'
                      : 'text-slate-400'
                  }`}
                >
                  {monthShort}
                </span>
              </div>

              {/* Discipline-colored pair indicators */}
              <div className="flex items-center gap-1 mt-2" aria-hidden="true">
                {indicatorColors.map((color, idx) => (
                  <span
                    key={`${day.date}-dot-${idx}`}
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      backgroundColor: isSelected ? 'rgba(255,255,255,0.85)' : color,
                    }}
                  />
                ))}
                <span
                  className={`text-[10px] font-semibold tabular-nums ml-0.5 ${
                    isSelected ? 'text-violet-100' : 'text-slate-500'
                  }`}
                >
                  {day.pairs.length}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
