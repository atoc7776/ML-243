import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Archive, ArrowRight, Calendar, Clock } from 'lucide-react';
import {
  SCHEDULE_PAIRS,
  SCHEDULE_PAIRS_SEM2,
  SEMESTER_META,
  getDisciplinesBySemester,
} from './data/scheduleData';
import { SemesterId } from './types';
import {
  getTodayDateString,
  getScheduleDateBounds,
  groupPairsByDate,
  getPairStatus,
  getDayInfo,
} from './utils/timeUtils';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { DaysTabs } from './components/DaysTabs';
import { PairCard } from './components/PairCard';
import { ShareModal } from './components/ShareModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DisciplineIcon } from './components/DisciplineIcon';

function parseInitialSemester(): SemesterId {
  const params = new URLSearchParams(window.location.search);
  return params.get('sem') === '1' ? 1 : 2;
}

export default function App() {
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());

  const currentYear = currentTime.getFullYear();
  const currentMonth = currentTime.getMonth();
  const currentDay = currentTime.getDate();

  const todayDateStr = useMemo(
    () => getTodayDateString(new Date(currentYear, currentMonth, currentDay)),
    [currentYear, currentMonth, currentDay]
  );

  const [activeSemester, setActiveSemester] = useState<SemesterId>(parseInitialSemester);
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('subject') || 'all';
  });
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateString(new Date()));
  const [isShareOpen, setIsShareOpen] = useState(false);

  // Refresh clock every 30s for live pair status
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const semesterPairs = useMemo(
    () => (activeSemester === 1 ? SCHEDULE_PAIRS : SCHEDULE_PAIRS_SEM2),
    [activeSemester]
  );

  const semesterDisciplines = useMemo(
    () => getDisciplinesBySemester(activeSemester),
    [activeSemester]
  );

  const scheduleBounds = useMemo(
    () => getScheduleDateBounds(semesterPairs),
    [semesterPairs]
  );

  const sem1Bounds = useMemo(() => getScheduleDateBounds(SCHEDULE_PAIRS), []);

  const isScheduleExpired = Boolean(
    scheduleBounds.maxDate && todayDateStr > scheduleBounds.maxDate
  );
  const isScheduleNotStarted = Boolean(
    scheduleBounds.minDate && todayDateStr < scheduleBounds.minDate
  );
  const todayInfo = useMemo(() => getDayInfo(todayDateStr), [todayDateStr]);
  const semesterMeta = SEMESTER_META[activeSemester];

  // Validate selected discipline exists in active semester
  useEffect(() => {
    if (
      selectedDiscipline !== 'all' &&
      !semesterDisciplines.some((d) => d.id === selectedDiscipline)
    ) {
      setSelectedDiscipline('all');
    }
  }, [semesterDisciplines, selectedDiscipline]);

  // Keep URL query params clean and shareable
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.delete('day');
    if (activeSemester === 1) {
      params.set('sem', '1');
    } else {
      params.delete('sem');
    }
    if (selectedDiscipline !== 'all') {
      params.set('subject', selectedDiscipline);
    } else {
      params.delete('subject');
    }
    const qs = params.toString();
    const newUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState({}, '', newUrl);
  }, [activeSemester, selectedDiscipline]);

  const pairCountsBySubject = useMemo(() => {
    const counts: Record<string, number> = {};
    semesterPairs.forEach((p) => {
      counts[p.subjectId] = (counts[p.subjectId] || 0) + 1;
    });
    return counts;
  }, [semesterPairs]);

  const filteredPairs = useMemo(() => {
    if (selectedDiscipline === 'all') return semesterPairs;
    return semesterPairs.filter((pair) => pair.subjectId === selectedDiscipline);
  }, [semesterPairs, selectedDiscipline]);

  const scheduleDays = useMemo(
    () => groupPairsByDate(filteredPairs, todayDateStr),
    [filteredPairs, todayDateStr]
  );

  const activeDayPairs = useMemo(() => {
    const day = scheduleDays.find((d) => d.date === selectedDate);
    return day ? day.pairs : [];
  }, [scheduleDays, selectedDate]);

  const selectedDayInfo = useMemo(() => getDayInfo(selectedDate), [selectedDate]);

  const activeDisciplineInfo = useMemo(
    () => semesterDisciplines.find((d) => d.id === selectedDiscipline),
    [semesterDisciplines, selectedDiscipline]
  );

  const handleSwitchSemester = useCallback(
    (nextSem: SemesterId, targetDate?: string) => {
      setActiveSemester(nextSem);
      setSelectedDiscipline('all');

      if (targetDate) {
        setSelectedDate(targetDate);
        return;
      }

      if (nextSem === 1) {
        const hasTodayInSem1 = SCHEDULE_PAIRS.some((p) => p.date === todayDateStr);
        if (hasTodayInSem1) {
          setSelectedDate(todayDateStr);
        } else if (sem1Bounds.maxDate) {
          setSelectedDate(sem1Bounds.maxDate);
        }
      } else {
        setSelectedDate(todayDateStr);
      }
    },
    [todayDateStr, sem1Bounds.maxDate]
  );

  const handleOpenArchive = useCallback(() => {
    handleSwitchSemester(1, sem1Bounds.maxDate || '2026-10-05');
  }, [handleSwitchSemester, sem1Bounds.maxDate]);

  const handleGoToToday = useCallback(() => {
    setSelectedDate(todayDateStr);
  }, [todayDateStr]);

  const formattedHeaderDate = currentTime.toLocaleDateString('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
  });

  const pairWord = (n: number) =>
    n === 1 ? 'занятие' : n > 1 && n < 5 ? 'занятия' : 'занятий';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      <Header onOpenShare={() => setIsShareOpen(true)} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
        {/* Workspace toolbar: Semester switcher + clean date context */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl self-start"
            role="tablist"
            aria-label="Переключатель семестров"
          >
            {([2, 1] as SemesterId[]).map((sem) => {
              const isActive = activeSemester === sem;
              const meta = SEMESTER_META[sem];
              return (
                <button
                  key={sem}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSwitchSemester(sem)}
                  className={`flex items-center gap-1.5 min-h-[36px] px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{meta.label}</span>
                  {sem === 1 && (
                    <span
                      className={`text-[10px] font-medium ${
                        isActive ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      архив
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="capitalize font-medium text-slate-700">
              {formattedHeaderDate}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{semesterMeta.subtitle}</span>
          </div>
        </section>

        {/* Discipline filters */}
        <FilterBar
          disciplines={semesterDisciplines}
          selectedDiscipline={selectedDiscipline}
          onSelectDiscipline={setSelectedDiscipline}
          pairCountsBySubject={pairCountsBySubject}
          hasSchedulePairs={semesterPairs.length > 0}
        />

        {/* Schedule container */}
        <section className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-6 shadow-xs space-y-5">
          {semesterPairs.length === 0 ? (
            /* Semester 2 empty state with discipline cards & archive jump */
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div className="flex items-start gap-3.5">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: activeDisciplineInfo
                        ? `${activeDisciplineInfo.accentColor}16`
                        : '#f5f3ff',
                      color: activeDisciplineInfo
                        ? activeDisciplineInfo.accentColor
                        : '#6d28d9',
                    }}
                  >
                    {activeDisciplineInfo ? (
                      <DisciplineIcon name={activeDisciplineInfo.icon} className="w-6 h-6" />
                    ) : (
                      <Clock className="w-6 h-6" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                      {activeDisciplineInfo
                        ? activeDisciplineInfo.ruTitle
                        : 'Расписание 2 семестра готовится'}
                    </h1>
                    <p className="text-sm text-slate-500 max-w-xl leading-relaxed">
                      {activeDisciplineInfo
                        ? 'Даты, время и аудитории по этому предмету появятся сразу после публикации расписания.'
                        : 'Список дисциплин уже обновлён. Даты и пары появятся здесь после загрузки нового расписания — пока можно открыть архив 1 семестра.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOpenArchive}
                  className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 active:bg-violet-900 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  <Archive className="w-4 h-4 shrink-0" />
                  <span>Архив 1 семестра</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>

              {/* Interactive discipline overview for Semester 2 */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-500">
                  Дисциплины 2 семестра ({semesterDisciplines.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {semesterDisciplines.map((d) => {
                    const isSelected = selectedDiscipline === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() =>
                          setSelectedDiscipline(isSelected ? 'all' : d.id)
                        }
                        className={`group text-left rounded-2xl border p-4 transition-all duration-150 cursor-pointer flex items-center gap-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
                          isSelected
                            ? 'bg-slate-50 border-slate-300 shadow-xs'
                            : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                      >
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105"
                          style={{
                            backgroundColor: isSelected
                              ? d.accentColor
                              : `${d.accentColor}15`,
                            color: isSelected ? '#ffffff' : d.accentColor,
                          }}
                        >
                          <DisciplineIcon name={d.icon} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-slate-900 leading-snug">
                            {d.ruTitle}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5 truncate">
                            {d.roTitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* Semester 1 active schedule & archive view */
            <>
              <DaysTabs
                days={scheduleDays}
                selectedDate={selectedDate}
                todayDateStr={todayDateStr}
                periodLabel={semesterMeta.period}
                onSelectDate={setSelectedDate}
                onGoToToday={handleGoToToday}
              />

              {/* Active day heading */}
              <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                    {selectedDayInfo.dayName}
                  </h2>
                  <span className="text-xs sm:text-sm font-medium text-slate-500">
                    {selectedDayInfo.formattedDate}
                  </span>
                  {selectedDate === todayDateStr && (
                    <span className="text-xs font-semibold text-emerald-700">
                      · Сегодня
                    </span>
                  )}
                </div>
                <div className="text-xs font-semibold text-slate-500 tabular-nums whitespace-nowrap">
                  {activeDayPairs.length} {pairWord(activeDayPairs.length)}
                </div>
              </div>

              {activeDayPairs.length === 0 ? (
                <div className="text-center py-10 px-4 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mx-auto">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900">
                      {selectedDiscipline !== 'all'
                        ? `В этот день нет пар по предмету «${activeDisciplineInfo?.shortTitle || ''}»`
                        : selectedDate === todayDateStr && isScheduleExpired
                        ? `Сегодня (${todayInfo.formattedDate}) пар нет — это архив 1 семестра`
                        : selectedDate === todayDateStr && isScheduleNotStarted
                        ? `Сегодня (${todayInfo.formattedDate}) занятий по этому расписанию ещё нет`
                        : 'В этот день занятий нет'}
                    </p>
                    <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                      {selectedDiscipline !== 'all'
                        ? 'Выберите другой день выше или сбросьте фильтр по предмету.'
                        : 'Архив 1 семестра охватывает период с 19 сентября по 5 октября 2026 года.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                    {selectedDiscipline !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setSelectedDiscipline('all')}
                        className="min-h-[38px] text-xs font-semibold text-violet-700 hover:text-violet-900 bg-white border border-violet-200 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                      >
                        Показать все предметы
                      </button>
                    )}
                    {scheduleBounds.minDate && (
                      <button
                        type="button"
                        onClick={() => setSelectedDate(scheduleBounds.minDate!)}
                        className="min-h-[38px] text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                      >
                        Начало (19 сен)
                      </button>
                    )}
                    {scheduleBounds.maxDate && (
                      <button
                        type="button"
                        onClick={() => setSelectedDate(scheduleBounds.maxDate!)}
                        className="min-h-[38px] text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                      >
                        Последний день (5 окт)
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
            </>
          )}
        </section>
      </main>

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        selectedDate={selectedDate}
      />

      <OfflineIndicator />
    </div>
  );
}
