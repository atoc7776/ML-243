import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Calendar } from 'lucide-react';
import {
  SCHEDULE_PAIRS,
  DISCIPLINES,
} from './data/scheduleData';
import {
  getTodayDateString,
  getScheduleDateBounds,
  groupPairsByDate,
  getPairStatus,
  getDayInfo
} from './utils/timeUtils';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { DaysTabs } from './components/DaysTabs';
import { PairCard } from './components/PairCard';
import { ShareModal } from './components/ShareModal';

export default function App() {
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  
  // Real current calendar date (YYYY-MM-DD), never substituted with a fallback schedule date
  const currentYear = currentTime.getFullYear();
  const currentMonth = currentTime.getMonth();
  const currentDay = currentTime.getDate();

  const todayDateStr = useMemo(() => {
    return getTodayDateString(new Date(currentYear, currentMonth, currentDay));
  }, [currentYear, currentMonth, currentDay]);

  const scheduleBounds = useMemo(() => {
    return getScheduleDateBounds(SCHEDULE_PAIRS);
  }, []);

  const isScheduleExpired = Boolean(scheduleBounds.maxDate && todayDateStr > scheduleBounds.maxDate);
  const isScheduleNotStarted = Boolean(scheduleBounds.minDate && todayDateStr < scheduleBounds.minDate);
  const todayInfo = useMemo(() => getDayInfo(todayDateStr), [todayDateStr]);

  // Selected date in schedule viewer (always defaults to real today on entry)
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return getTodayDateString(new Date());
  });

  // Popup "no pairs today": shown on entry whenever real today has no pairs in schedule
  const [isNoPairsOpen, setIsNoPairsOpen] = useState<boolean>(() => {
    const realToday = getTodayDateString(new Date());
    return !SCHEDULE_PAIRS.some((p) => p.date === realToday);
  });

  // Selected discipline filter ('all' or discipline id)
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('subject') || 'all';
  });

  // Share modal state
  const [isShareOpen, setIsShareOpen] = useState(false);

  // Update clock every 30 seconds for relative pair status badges (e.g. "Идёт сейчас")
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Clean up any stale ?day= from address bar so browser doesn't lock into a past date
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('day')) {
      params.delete('day');
      const newQuery = params.toString();
      const newUrl = newQuery ? `${window.location.pathname}?${newQuery}` : window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, []);

  // Keep discipline in URL only if filtered
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (selectedDiscipline !== 'all') {
      params.set('subject', selectedDiscipline);
    } else {
      params.delete('subject');
    }

    const newQuery = params.toString();
    const newUrl = newQuery ? `${window.location.pathname}?${newQuery}` : window.location.pathname;
    window.history.replaceState({}, '', newUrl);
  }, [selectedDiscipline]);

  // Filter pairs by selected discipline
  const filteredPairs = useMemo(() => {
    if (selectedDiscipline === 'all') {
      return SCHEDULE_PAIRS;
    }
    return SCHEDULE_PAIRS.filter((pair) => pair.subjectId === selectedDiscipline);
  }, [selectedDiscipline]);

  // Group pairs by date
  const scheduleDays = useMemo(() => {
    return groupPairsByDate(filteredPairs, todayDateStr);
  }, [filteredPairs, todayDateStr]);

  // Current selected day's pairs
  const activeDayPairs = useMemo(() => {
    const day = scheduleDays.find((d) => d.date === selectedDate);
    return day ? day.pairs : [];
  }, [scheduleDays, selectedDate]);

  const selectedDayInfo = useMemo(() => {
    return getDayInfo(selectedDate);
  }, [selectedDate]);

  const handleGoToToday = useCallback(() => {
    setSelectedDate(todayDateStr);
  }, [todayDateStr]);

  const activeDisciplineInfo = useMemo(() => {
    return DISCIPLINES.find((d) => d.id === selectedDiscipline);
  }, [selectedDiscipline]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      
      {/* Header */}
      <Header
        currentTime={currentTime}
        onOpenShare={() => setIsShareOpen(true)}
      />

      {/* Main schedule view */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-4">
        
        {/* Discipline tablets filter */}
        <FilterBar
          selectedDiscipline={selectedDiscipline}
          onSelectDiscipline={(subjectId) => setSelectedDiscipline(subjectId)}
          totalPairsCount={filteredPairs.length}
        />

        {/* Schedule Section */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 shadow-xs space-y-4">
          
          {/* Days navigation tabs */}
          <DaysTabs
            days={scheduleDays}
            selectedDate={selectedDate}
            todayDateStr={todayDateStr}
            onSelectDate={(d) => setSelectedDate(d)}
            onGoToToday={handleGoToToday}
          />

          {/* Active day header */}
          <div className="flex items-baseline justify-between border-b border-slate-100 pb-2.5 pt-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {selectedDayInfo.dayName}
              </h2>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {selectedDayInfo.formattedDate}
              </span>
              {selectedDate === todayDateStr && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Сегодня
                </span>
              )}
            </div>
            <div className="text-xs font-bold text-slate-500">
              {activeDayPairs.length}{' '}
              {activeDayPairs.length === 1
                ? 'занятие'
                : activeDayPairs.length < 5
                ? 'занятия'
                : 'занятий'}
            </div>
          </div>

          {/* Schedule list for selected day */}
          {activeDayPairs.length === 0 ? (
            <div className="text-center py-10 px-4 bg-slate-50/80 rounded-2xl border border-dashed border-slate-200 space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Calendar className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">
                {selectedDiscipline !== 'all'
                  ? `В этот день нет пар по предмету «${activeDisciplineInfo?.shortTitle || ''}»`
                  : selectedDate === todayDateStr && isScheduleExpired
                  ? `Сегодня (${todayInfo.formattedDate}) пар нет — расписание устарело`
                  : selectedDate === todayDateStr && isScheduleNotStarted
                  ? `Сегодня (${todayInfo.formattedDate}) занятий по этому расписанию ещё нет`
                  : 'В этот день занятий нет'}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {selectedDiscipline !== 'all'
                  ? 'Выберите другой предмет или сбросьте фильтр.'
                  : selectedDate === todayDateStr && isScheduleExpired
                  ? 'Загруженное расписание действовало с 19 сентября по 5 октября 2026 года и не содержит занятий на текущую дату.'
                  : selectedDate === todayDateStr && isScheduleNotStarted
                  ? 'Загруженное расписание начинается с 19 сентября 2026 года.'
                  : 'Свободный от занятий день или выходной.'}
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                {selectedDiscipline !== 'all' && (
                  <button
                    onClick={() => setSelectedDiscipline('all')}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-white border border-slate-200 px-3.5 py-1.5 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    Показать все предметы
                  </button>
                )}
                {selectedDate === todayDateStr && isScheduleExpired && scheduleBounds.maxDate && (
                  <button
                    onClick={() => setSelectedDate(scheduleBounds.maxDate!)}
                    className="text-xs font-bold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 px-3.5 py-1.5 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    Открыть архив (5 окт)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {activeDayPairs.map((pair) => {
                const pairStatus = getPairStatus(pair, todayDateStr, currentTime);
                return (
                  <PairCard
                    key={pair.id}
                    pair={pair}
                    status={pairStatus}
                    onSelectSubject={(sId) => setSelectedDiscipline(sId)}
                  />
                );
              })}
            </div>
          )}
        </div>

      </main>

      {/* Share Modal */}
      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        selectedDate={selectedDate}
      />

      {/* "No pairs today" popup */}
      {isNoPairsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
          onClick={() => setIsNoPairsOpen(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-xl max-w-sm w-full p-6 text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <Calendar className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <p className="text-base font-extrabold text-slate-900">
                Сегодня пар нет — чудеса случаются даже в расписании
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                {isScheduleExpired
                  ? `Сегодня ${todayInfo.formattedDate}. Расписание было загружено до 5 октября 2026 и больше не актуально.`
                  : isScheduleNotStarted
                  ? `Сегодня ${todayInfo.formattedDate}. Загруженное расписание начинается с 19 сентября 2026.`
                  : `Сегодня ${todayInfo.formattedDate} — совпадений с учебными днями в расписании нет.`}
              </p>
            </div>
            <button
              onClick={() => setIsNoPairsOpen(false)}
              className="text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-xl transition-colors cursor-pointer"
            >
              Понятно
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
