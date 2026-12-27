import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Plus,
  Upload,
} from 'lucide-react';
import type { AttendanceRecord, ClassItem, Language, Student } from '../types.ts';
import type { Translations } from '../i18n.ts';
import {
  buildMonthGrid,
  formatLongDate,
  formatMonthTitle,
  getTodayIso,
  getWeekdayHeaders,
  parseIsoDate,
  parseScheduleWeekdays,
} from '../lib/dateUtils.ts';

interface AttendanceCalendarProps {
  attendance: AttendanceRecord[];
  classes: ClassItem[];
  students: Student[];
  lang: Language;
  t: Translations;
  onLogSession: (prefill: { classId?: number; sessionDate: string }) => void;
  onOpenImport: (prefill?: { classId?: number; sessionDate?: string }) => void;
  onDownloadClassTemplate: (classId: number, sessionDate: string) => void;
}

interface DayClassSummary {
  classId: number;
  classCode: string;
  className: string;
  scheduleInfo: string | null;
  records: AttendanceRecord[];
  presentCount: number;
  missingHwCount: number;
}

export function AttendanceCalendar({
  attendance,
  classes,
  students,
  lang,
  t,
  onLogSession,
  onOpenImport,
  onDownloadClassTemplate,
}: AttendanceCalendarProps) {
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');

  // Anchor initial month to the latest attendance record if available, else today
  const defaultAnchor = useMemo(() => {
    const latest = attendance[0]?.sessionDate;
    const parsed = parseIsoDate(latest);
    if (parsed) {
      return { year: parsed.year, month: parsed.month, iso: latest };
    }
    const todayIso = getTodayIso();
    const todayParsed = parseIsoDate(todayIso)!;
    return { year: todayParsed.year, month: todayParsed.month, iso: todayIso };
  }, [attendance]);

  const [viewYear, setViewYear] = useState(defaultAnchor.year);
  const [viewMonth, setViewMonth] = useState(defaultAnchor.month);
  const [selectedDate, setSelectedDate] = useState(defaultAnchor.iso);
  const [didInit, setDidInit] = useState(false);

  useEffect(() => {
    if (!didInit && attendance.length > 0) {
      const parsed = parseIsoDate(attendance[0].sessionDate);
      if (parsed) {
        setViewYear(parsed.year);
        setViewMonth(parsed.month);
        setSelectedDate(attendance[0].sessionDate);
      }
      setDidInit(true);
    }
  }, [attendance, didInit]);

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const activeClasses = useMemo(() => {
    if (selectedClassFilter === 'all') return classes;
    return classes.filter((c) => String(c.id) === selectedClassFilter);
  }, [classes, selectedClassFilter]);

  const scopedAttendance = useMemo(() => {
    if (selectedClassFilter === 'all') return attendance;
    return attendance.filter((a) => String(a.classId) === selectedClassFilter);
  }, [attendance, selectedClassFilter]);

  // Map date -> list of DayClassSummary
  const sessionsByDate = useMemo(() => {
    const map = new Map<string, DayClassSummary[]>();
    const grouped = new Map<string, Map<number, AttendanceRecord[]>>();

    for (const rec of scopedAttendance) {
      let byClass = grouped.get(rec.sessionDate);
      if (!byClass) {
        byClass = new Map();
        grouped.set(rec.sessionDate, byClass);
      }
      const list = byClass.get(rec.classId) ?? [];
      list.push(rec);
      byClass.set(rec.classId, list);
    }

    for (const [iso, byClass] of grouped.entries()) {
      const summaries: DayClassSummary[] = [];
      for (const [classId, recs] of byClass.entries()) {
        const cls = classMap.get(classId);
        summaries.push({
          classId,
          classCode: cls?.code ?? `#${classId}`,
          className: cls?.name ?? `Class #${classId}`,
          scheduleInfo: cls?.scheduleInfo ?? null,
          records: recs,
          presentCount: recs.filter((r) => r.attendanceStatus === 'present').length,
          missingHwCount: recs.filter((r) => !r.hwSubmitted).length,
        });
      }
      summaries.sort((a, b) => a.classCode.localeCompare(b.classCode));
      map.set(iso, summaries);
    }
    return map;
  }, [scopedAttendance, classMap]);

  // Precompute weekday -> scheduled classes
  const classesByWeekday = useMemo(() => {
    const map = new Map<number, ClassItem[]>();
    for (const cls of activeClasses) {
      const days = parseScheduleWeekdays(cls.scheduleInfo);
      for (const wd of days) {
        const list = map.get(wd) ?? [];
        list.push(cls);
        map.set(wd, list);
      }
    }
    return map;
  }, [activeClasses]);

  const enrolledCountByClass = useMemo(() => {
    const counts = new Map<number, number>();
    for (const stu of students) {
      if (stu.status !== 'left' && stu.classId) {
        counts.set(stu.classId, (counts.get(stu.classId) ?? 0) + 1);
      }
    }
    return counts;
  }, [students]);

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const weekdays = useMemo(() => getWeekdayHeaders(lang), [lang]);
  const todayIso = getTodayIso();

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(todayIso);
  };

  const selectedDayParsed = parseIsoDate(selectedDate);
  const selectedWeekday = selectedDayParsed
    ? new Date(selectedDayParsed.year, selectedDayParsed.month, selectedDayParsed.day).getDay()
    : new Date().getDay();

  const selectedDaySessions = sessionsByDate.get(selectedDate) ?? [];
  const loggedClassIdsOnSelectedDay = new Set(selectedDaySessions.map((s) => s.classId));
  const scheduledUnloggedOnSelectedDay = (classesByWeekday.get(selectedWeekday) ?? []).filter(
    (cls) => !loggedClassIdsOnSelectedDay.has(cls.id),
  );
  const selectedDayRecordTotal = selectedDaySessions.reduce((acc, s) => acc + s.records.length, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Monthly Session Calendar Grid (8 cols) */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Calendar Toolbar */}
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={goPrevMonth}
                className="p-1.5 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goToday}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 border-x border-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.actions.today}
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                className="p-1.5 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-sm font-semibold text-slate-900 ml-1 whitespace-nowrap">
              {formatMonthTitle(viewYear, viewMonth, lang)}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus-brand max-w-[200px]"
            >
              <option value="all">{t.calendar.allClasses}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                onOpenImport({
                  classId: selectedClassFilter !== 'all' ? Number(selectedClassFilter) : undefined,
                  sessionDate: selectedDate,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium btn-secondary-outline rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              {t.actions.importAttendance}
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70">
          {weekdays.map((wd) => (
            <div
              key={wd}
              className="py-2 px-2 text-center text-xs font-medium text-slate-500 border-r last:border-r-0 border-slate-100"
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7">
          {cells.map((cell, idx) => {
            const isSelected = cell.iso === selectedDate;
            const isToday = cell.iso === todayIso;
            const recorded = sessionsByDate.get(cell.iso) ?? [];
            const loggedIds = new Set(recorded.map((r) => r.classId));
            const scheduled = cell.inCurrentMonth
              ? (classesByWeekday.get(cell.weekday) ?? []).filter((c) => !loggedIds.has(c.id))
              : [];

            const totalItems = recorded.length + scheduled.length;
            const visibleRecorded = recorded.slice(0, 2);
            const remainingSlots = Math.max(0, 3 - visibleRecorded.length);
            const visibleScheduled = scheduled.slice(0, remainingSlots);
            const overflow = totalItems - (visibleRecorded.length + visibleScheduled.length);

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => {
                  setSelectedDate(cell.iso);
                  if (!cell.inCurrentMonth) {
                    const parsed = parseIsoDate(cell.iso);
                    if (parsed) {
                      setViewYear(parsed.year);
                      setViewMonth(parsed.month);
                    }
                  }
                }}
                className={`min-h-[92px] sm:min-h-[104px] p-1.5 text-left align-top border-b border-r border-slate-100 flex flex-col gap-1 transition-colors cursor-pointer ${
                  (idx + 1) % 7 === 0 ? 'border-r-0' : ''
                } ${
                  isSelected
                    ? 'bg-brand-soft/60 ring-1 ring-inset ring-[var(--brand-primary)]'
                    : cell.inCurrentMonth
                      ? 'bg-white hover:bg-slate-50/80'
                      : 'bg-slate-50/40 text-slate-400 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`w-6 h-6 rounded-md text-xs font-mono-num inline-flex items-center justify-center ${
                      isSelected
                        ? 'btn-brand font-semibold'
                        : isToday
                          ? 'bg-brand-soft text-brand font-semibold'
                          : cell.inCurrentMonth
                            ? 'text-slate-800 font-medium'
                            : 'text-slate-400'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {recorded.length > 0 && (
                    <span className="text-[10px] font-mono-num text-slate-400 hidden sm:inline">
                      {recorded.reduce((s, item) => s + item.records.length, 0)}
                    </span>
                  )}
                </div>

                {/* Session chips (clean compact flat strips) */}
                <div className="space-y-0.5 w-full overflow-hidden">
                  {visibleRecorded.map((sess) => (
                    <div
                      key={sess.classId}
                      className={`px-1.5 py-0.5 rounded text-[11px] leading-tight truncate flex items-center justify-between gap-1 ${
                        sess.missingHwCount > 0
                          ? 'bg-[#FFF3E6] text-[#9A3412] font-medium'
                          : 'bg-brand-soft text-brand font-medium'
                      }`}
                    >
                      <span className="truncate font-mono-num">{sess.classCode}</span>
                      <span className="font-mono-num text-[10px] shrink-0">
                        {sess.presentCount}/{sess.records.length}
                      </span>
                    </div>
                  ))}

                  {visibleScheduled.map((cls) => (
                    <div
                      key={`sched-${cls.id}`}
                      className="px-1.5 py-0.5 rounded border border-dashed border-slate-200 text-[10px] leading-tight text-slate-500 truncate font-mono-num"
                    >
                      {cls.code}
                    </div>
                  ))}

                  {overflow > 0 && (
                    <div className="text-[10px] font-medium text-slate-400 px-1">
                      +{overflow}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Clean inline legend */}
        <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-200 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2 rounded-xs bg-brand-soft border border-[var(--brand-primary-vivid)]" />
            {t.calendar.recordedSessions}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2 rounded-xs bg-[#FFF3E6] border border-[#F27F12]" />
            {t.calendar.missingHwMarker}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2 rounded-xs border border-dashed border-slate-400 bg-white" />
            {t.calendar.scheduledClasses}
          </span>
        </div>
      </div>

      {/* Right: Selected Day & Class Session Inspector (4 cols) */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 leading-snug">
              {formatLongDate(selectedDate, lang)}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
              {selectedDayRecordTotal} {t.calendar.loggedCount}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onLogSession({
                classId: selectedClassFilter !== 'all' ? Number(selectedClassFilter) : undefined,
                sessionDate: selectedDate,
              })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium btn-brand rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.calendar.logForDate}
          </button>
        </div>

        <div className="divide-y divide-slate-100 max-h-[620px] overflow-y-auto">
          {/* Recorded class sessions for selected day */}
          {selectedDaySessions.map((sess) => (
            <div key={sess.classId} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-mono-num font-semibold text-brand">
                    {sess.classCode}
                  </div>
                  <div className="text-sm font-medium text-slate-900 truncate">
                    {sess.className}
                  </div>
                  {sess.scheduleInfo && (
                    <div className="text-xs text-slate-500 mt-0.5">{sess.scheduleInfo}</div>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onDownloadClassTemplate(sess.classId, selectedDate)}
                    className="p-1.5 text-slate-500 hover-brand-soft rounded-md transition-colors cursor-pointer"
                    title={t.calendar.downloadClassSheet}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenImport({ classId: sess.classId, sessionDate: selectedDate })}
                    className="p-1.5 text-slate-500 hover:text-[var(--brand-secondary)] hover:bg-[#FFF3E6] rounded-md transition-colors cursor-pointer"
                    title={t.actions.submitScores}
                  >
                    <Upload className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onLogSession({ classId: sess.classId, sessionDate: selectedDate })}
                    className="px-2 py-1 text-xs font-medium btn-brand-soft rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.calendar.logThisClass}
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {sess.records.map((rec) => {
                  const stu = studentMap.get(rec.studentId);
                  return (
                    <div key={rec.id} className="py-2 flex items-start justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 truncate">
                          {stu?.fullName ?? `#${rec.studentId}`}
                        </div>
                        <div className="text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span
                            className={
                              rec.attendanceStatus === 'present'
                                ? 'text-emerald-700 font-medium'
                                : rec.attendanceStatus === 'excused'
                                  ? 'text-amber-700 font-medium'
                                  : 'text-red-600 font-medium'
                            }
                          >
                            {t.attendanceStatuses[rec.attendanceStatus]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={rec.hwSubmitted ? 'text-emerald-700' : 'text-red-600 font-medium'}>
                            {rec.hwSubmitted ? t.modals.hwYes : t.modals.hwNo}
                          </span>
                        </div>
                        {rec.notes && (
                          <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[230px]">
                            {rec.notes}
                          </div>
                        )}
                      </div>
                      <div className="font-mono-num text-slate-700 whitespace-nowrap shrink-0">
                        {rec.hwScore !== null ? rec.hwScore : '—'} / {rec.testScore !== null ? rec.testScore : '—'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Scheduled classes not yet logged on this date */}
          {scheduledUnloggedOnSelectedDay.length > 0 && (
            <div className="p-4 space-y-2.5 bg-slate-50/40">
              <div className="text-xs font-semibold text-slate-600">
                {t.calendar.scheduledNotLogged}
              </div>
              <div className="divide-y divide-slate-200/70">
                {scheduledUnloggedOnSelectedDay.map((cls) => {
                  const enrolled = enrolledCountByClass.get(cls.id) ?? 0;
                  return (
                    <div key={cls.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-mono-num font-semibold text-slate-800">
                          {cls.code}
                        </div>
                        <div className="text-xs text-slate-700 truncate">{cls.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {cls.scheduleInfo} · {enrolled} {t.calendar.studentsInClass}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDownloadClassTemplate(cls.id, selectedDate)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          title={t.actions.downloadTemplate}
                        >
                          <FileSpreadsheet className="w-3 h-3 text-brand" />
                          {t.calendar.downloadClassSheet}
                        </button>
                        <button
                          type="button"
                          onClick={() => onLogSession({ classId: cls.id, sessionDate: selectedDate })}
                          className="px-2.5 py-1 text-[11px] font-medium btn-brand rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {t.calendar.logThisClass}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty day state */}
          {selectedDaySessions.length === 0 && scheduledUnloggedOnSelectedDay.length === 0 && (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-slate-500 leading-relaxed">{t.calendar.noSessionsOnDay}</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onLogSession({
                      classId: selectedClassFilter !== 'all' ? Number(selectedClassFilter) : undefined,
                      sessionDate: selectedDate,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium btn-brand rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.calendar.logForDate}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenImport({
                      classId: selectedClassFilter !== 'all' ? Number(selectedClassFilter) : undefined,
                      sessionDate: selectedDate,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium btn-secondary-outline rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {t.actions.importAttendance}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
