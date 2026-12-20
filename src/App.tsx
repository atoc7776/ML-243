import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Archive, ArrowRight, Calendar, CalendarClock, Coffee, RefreshCw } from 'lucide-react';
import {
  SCHEDULE_PAIRS,
  SCHEDULE_PAIRS_SEM2,
  SEMESTER_META,
  getDisciplinesBySemester,
} from './data/scheduleData';
import { PairItem, SemesterId } from './types';
import {
  getTodayDateString,
  getScheduleDateBounds,
  getCalendarDaysDiff,
  groupPairsByDate,
  calculateLiveStatus,
  getPairStatus,
  getDayInfo,
} from './utils/timeUtils';
import { Header } from './components/Header';
import { FilterBar, EXAMS_FILTER_ID } from './components/FilterBar';
import { DaysTabs } from './components/DaysTabs';
import { PairCard } from './components/PairCard';
import { ShareModal } from './components/ShareModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { clearAppCachesAndReload } from './utils/cacheUtils';

function parseInitialSemester(): SemesterId {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('sem') === '1' ? 1 : 2;
  } catch {
    return 2;
  }
}

function getSemesterPairs(sem: SemesterId): PairItem[] {
  return sem === 1 ? SCHEDULE_PAIRS : SCHEDULE_PAIRS_SEM2;
}

const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

function formatShortDateLabel(dateStr: string): string {
  const parts = dateStr.split('-');
  const day = Number(parts[2]);
  const monthIdx = Number(parts[1]) - 1;
  return `${day} ${MONTHS_SHORT[monthIdx] || ''}`.trim();
}

function findNearestDate(pairs: PairItem[], todayStr: string): { date: string; isUpcoming: boolean } | null {
  if (pairs.length === 0) return null;
  const dates = Array.from(new Set(pairs.map((p) => p.date))).sort();
  if (dates.includes(todayStr)) return { date: todayStr, isUpcoming: false };
  const nextUpcoming = dates.find((d) => d > todayStr);
  if (nextUpcoming) return { date: nextUpcoming, isUpcoming: true };
  return { date: dates[dates.length - 1], isUpcoming: false };
}

function pickDefaultDate(pairs: PairItem[], todayStr: string): string {
  const nearest = findNearestDate(pairs, todayStr);
  return nearest ? nearest.date : todayStr;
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
  // Always initialize to the user's real calendar date — never substitute a future schedule date
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateString(new Date()));
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isRefreshingCache, setIsRefreshingCache] = useState(false);

  const handleRefreshCache = useCallback(async () => {
    setIsRefreshingCache(true);
    await clearAppCachesAndReload();
  }, []);

  // Refresh clock every 30s for live pair status
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const semesterPairs = useMemo(
    () => getSemesterPairs(activeSemester),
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

  const semesterMeta = SEMESTER_META[activeSemester];

  // Validate selected discipline exists in active semester (or is the exams filter)
  useEffect(() => {
    if (selectedDiscipline === 'all') return;
    if (selectedDiscipline === EXAMS_FILTER_ID) {
      const hasExams = semesterPairs.some(
        (p) => p.type === 'exam' || p.type === 'consult'
      );
      if (!hasExams) setSelectedDiscipline('all');
      return;
    }
    if (!semesterDisciplines.some((d) => d.id === selectedDiscipline)) {
      setSelectedDiscipline('all');
    }
  }, [semesterDisciplines, semesterPairs, selectedDiscipline]);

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

  const examConsultCount = useMemo(
    () =>
      semesterPairs.filter((p) => p.type === 'exam' || p.type === 'consult')
        .length,
    [semesterPairs]
  );

  const filteredPairs = useMemo(() => {
    if (selectedDiscipline === 'all') return semesterPairs;
    if (selectedDiscipline === EXAMS_FILTER_ID) {
      return semesterPairs.filter(
        (pair) => pair.type === 'exam' || pair.type === 'consult'
      );
    }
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
  const selectedYear = selectedDate.split('-')[0];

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
      } else {
        setSelectedDate(todayDateStr);
      }
    },
    [todayDateStr]
  );

  const handleSelectDiscipline = useCallback(
    (subjectId: string) => {
      // If clicking an exam/consult icon from a Sem 1 subject while in Sem 2, switch to Exams filter
      const normalizedId =
        subjectId !== 'all' &&
        subjectId !== EXAMS_FILTER_ID &&
        !semesterDisciplines.some((d) => d.id === subjectId)
          ? EXAMS_FILTER_ID
          : subjectId;

      setSelectedDiscipline(normalizedId);
      if (normalizedId === 'all') return;

      const matchingPairs =
        normalizedId === EXAMS_FILTER_ID
          ? semesterPairs.filter((p) => p.type === 'exam' || p.type === 'consult')
          : semesterPairs.filter((p) => p.subjectId === normalizedId);

      if (matchingPairs.length === 0) return;
      const hasCurrentDay = matchingPairs.some((p) => p.date === selectedDate);
      if (!hasCurrentDay) {
        setSelectedDate(pickDefaultDate(matchingPairs, todayDateStr));
      }
    },
    [semesterDisciplines, semesterPairs, selectedDate, todayDateStr]
  );

  const handleOpenArchive = useCallback(() => {
    handleSwitchSemester(1, pickDefaultDate(SCHEDULE_PAIRS, todayDateStr));
  }, [handleSwitchSemester, todayDateStr]);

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

  const todayInfo = useMemo(() => getDayInfo(todayDateStr), [todayDateStr]);
  const nearestTarget = useMemo(
    () => findNearestDate(semesterPairs, todayDateStr),
    [semesterPairs, todayDateStr]
  );

  const todayAllPairs = useMemo(
    () =>
      semesterPairs
        .filter((p) => p.date === todayDateStr)
        .sort((a, b) => String(a.startTime || '').localeCompare(String(b.startTime || ''))),
    [semesterPairs, todayDateStr]
  );

  const liveTodayStatus = useMemo(
    () => calculateLiveStatus(todayAllPairs, todayDateStr, currentTime, todayDateStr),
    [todayAllPairs, todayDateStr, currentTime]
  );

  // Days until session start (18.01.2027) — strictly disappears on/after minDate
  const isBeforeSessionStart = Boolean(
    activeSemester === 2 && scheduleBounds.minDate && todayDateStr < scheduleBounds.minDate
  );
  const daysUntilSessionStart = useMemo(() => {
    if (!isBeforeSessionStart || !scheduleBounds.minDate) return 0;
    return Math.max(0, getCalendarDaysDiff(todayDateStr, scheduleBounds.minDate));
  }, [isBeforeSessionStart, scheduleBounds.minDate, todayDateStr]);

  // Days until nearest upcoming day during an active semester gap (no pairs today)
  const daysUntilNearestDay = useMemo(() => {
    if (isBeforeSessionStart || !nearestTarget || !nearestTarget.isUpcoming) return 0;
    return Math.max(0, getCalendarDaysDiff(todayDateStr, nearestTarget.date));
  }, [isBeforeSessionStart, nearestTarget, todayDateStr]);

  const firstFilteredDate = scheduleDays.length > 0 ? scheduleDays[0].date : null;
  const isViewingRealToday = selectedDate === todayDateStr;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      <Header onOpenShare={() => setIsShareOpen(true)} />

      <main className="max-w-5xl mx-auto px-3.5 sm:px-6 py-3 sm:py-5 space-y-3 sm:space-y-4">
        {/* Workspace toolbar: Semester switcher + clean date context */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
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
                  className={`flex items-center justify-center min-h-[32px] px-3.5 sm:px-4 py-1 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 px-0.5">
            <span className="capitalize font-medium text-slate-700">
              {formattedHeaderDate}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{semesterMeta.subtitle}</span>
          </div>
        </section>

        {/* Live session / break status banner */}
        {isBeforeSessionStart && scheduleBounds.minDate && (
          <button
            type="button"
            onClick={() => setSelectedDate(scheduleBounds.minDate!)}
            className="w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-violet-50/90 border border-violet-200/80 text-left hover:bg-violet-100/75 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-violet-600/10 text-violet-700 flex items-center justify-center shrink-0">
                <CalendarClock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-violet-950 leading-snug truncate">
                  До старта сессии {formatShortDateLabel(scheduleBounds.minDate)} ·{' '}
                  <span className="tabular-nums">{daysUntilSessionStart} дн.</span>
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-violet-600 shrink-0" />
          </button>
        )}

        {!isBeforeSessionStart && liveTodayStatus.state === 'break' && (
          <div className="w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-amber-50/90 border border-amber-200/90">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
                <Coffee className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-amber-950 leading-snug">
                  Перерыв — время на кофе и перекус
                </p>
                {liveTodayStatus.nextPair && typeof liveTodayStatus.minutesUntilNext === 'number' && (
                  <p className="text-[11px] text-amber-800/80 truncate tabular-nums">
                    Ещё {liveTodayStatus.minutesUntilNext} мин · следующая в {liveTodayStatus.nextPair.startTime}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {!isBeforeSessionStart && liveTodayStatus.state === 'current' && liveTodayStatus.currentPair && (
          <button
            type="button"
            onClick={handleGoToToday}
            className="w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-emerald-50/90 border border-emerald-200/90 text-left hover:bg-emerald-100/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0 ml-1" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-emerald-950 truncate">
                  Идёт пара: {liveTodayStatus.currentPair.title}
                </p>
                {typeof liveTodayStatus.minutesRemainingInCurrent === 'number' && (
                  <p className="text-[11px] text-emerald-800/80 tabular-nums">
                    Осталось {liveTodayStatus.minutesRemainingInCurrent} мин
                  </p>
                )}
              </div>
            </div>
          </button>
        )}

        {!isBeforeSessionStart && todayAllPairs.length === 0 && daysUntilNearestDay > 0 && nearestTarget && (
          <button
            type="button"
            onClick={() => setSelectedDate(nearestTarget.date)}
            className="w-full flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-100/90 border border-slate-200/80 text-left hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CalendarClock className="w-4 h-4 text-violet-600 shrink-0" />
              <p className="text-xs font-semibold text-slate-800 truncate">
                До ближайшего дня ({formatShortDateLabel(nearestTarget.date)}):{' '}
                <span className="tabular-nums font-bold">{daysUntilNearestDay} дн.</span>
              </p>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          </button>
        )}

        {/* Single discipline filter bar */}
        <FilterBar
          disciplines={semesterDisciplines}
          selectedDiscipline={selectedDiscipline}
          onSelectDiscipline={handleSelectDiscipline}
          pairCountsBySubject={pairCountsBySubject}
          examConsultCount={examConsultCount}
          hasSchedulePairs={semesterPairs.length > 0}
        />

        {/* Schedule container */}
        <section className="bg-white rounded-3xl border border-slate-200/80 p-3 sm:p-5 shadow-xs space-y-3 sm:space-y-4">
          {semesterPairs.length === 0 ? (
            <div className="text-center py-10 px-4 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mx-auto">
                <Calendar className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Расписание пока не загружено
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                  Даты и пары появятся здесь сразу после публикации. Пока можно открыть архив 1 семестра.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenArchive}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 active:bg-violet-900 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer whitespace-nowrap"
              >
                <Archive className="w-4 h-4 shrink-0" />
                <span>Открыть архив 1 семестра</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          ) : (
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
              <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-2">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <h2 className="text-[15px] sm:text-lg font-extrabold text-slate-900">
                    {selectedDayInfo.dayName}
                  </h2>
                  <span className="text-xs sm:text-sm font-medium text-slate-500">
                    {selectedDayInfo.formattedDate} {selectedYear}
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
                <div className="text-center py-9 sm:py-11 px-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mx-auto">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-base font-extrabold text-slate-900">
                      {selectedDiscipline === EXAMS_FILTER_ID
                        ? 'В этот день нет экзаменов или консультаций'
                        : selectedDiscipline !== 'all'
                        ? `В этот день нет пар по предмету «${activeDisciplineInfo?.shortTitle || ''}»`
                        : isViewingRealToday
                        ? 'Сегодня пар нет — да, чудеса случаются!'
                        : 'В этот день занятий нет'}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                      {selectedDiscipline !== 'all'
                        ? 'Выберите другой день выше или сбросьте фильтр.'
                        : isViewingRealToday
                        ? `На ${todayInfo.formattedDate} занятий и экзаменов не запланировано. Можно спокойно отдохнуть (или чуть-чуть подготовиться).`
                        : `Доступны учебные дни периода ${semesterMeta.period}.`}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                    {selectedDiscipline !== 'all' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setSelectedDiscipline('all')}
                          className="min-h-[38px] text-xs font-semibold text-violet-700 hover:text-violet-900 bg-white border border-violet-200 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                        >
                          Показать все предметы
                        </button>
                        {firstFilteredDate && (
                          <button
                            type="button"
                            onClick={() => setSelectedDate(firstFilteredDate)}
                            className="min-h-[38px] text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 px-4 py-2 rounded-xl transition-colors cursor-pointer shadow-xs"
                          >
                            Открыть ближайший день ({formatShortDateLabel(firstFilteredDate)})
                          </button>
                        )}
                      </>
                    ) : nearestTarget && nearestTarget.date !== selectedDate ? (
                      <button
                        type="button"
                        onClick={() => setSelectedDate(nearestTarget.date)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 active:bg-violet-900 px-4 py-2 rounded-xl transition-colors cursor-pointer shadow-xs"
                      >
                        <span>
                          {nearestTarget.isUpcoming
                            ? `Открыть ближайший день (${formatShortDateLabel(nearestTarget.date)})`
                            : `Открыть последний день (${formatShortDateLabel(nearestTarget.date)})`}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    ) : (
                      scheduleBounds.maxDate && selectedDate !== scheduleBounds.maxDate && (
                        <button
                          type="button"
                          onClick={() => setSelectedDate(scheduleBounds.maxDate!)}
                          className="min-h-[38px] text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                        >
                          Последний день
                        </button>
                      )
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activeDayPairs.map((pair) => {
                    const pairStatus = getPairStatus(pair, todayDateStr, currentTime);
                    return (
                      <PairCard
                        key={pair.id}
                        pair={pair}
                        status={pairStatus}
                        onSelectSubject={handleSelectDiscipline}
                      />
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <footer className="max-w-5xl mx-auto px-4 sm:px-6 pt-2 pb-4 flex items-center justify-between gap-3 text-xs text-slate-400">
        <span>ML-243 · Расписание занятий</span>
        <button
          type="button"
          onClick={handleRefreshCache}
          disabled={isRefreshingCache}
          className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-violet-700 hover:bg-violet-50 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingCache ? 'animate-spin' : ''}`} />
          <span>{isRefreshingCache ? 'Обновляем…' : 'Обновить кэш'}</span>
        </button>
      </footer>

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        selectedDate={selectedDate}
      />

      <OfflineIndicator />
    </div>
  );
}
