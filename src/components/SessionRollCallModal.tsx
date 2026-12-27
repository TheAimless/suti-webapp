import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus, ClassItem, Language, Student } from '../types.ts';
import type { Translations } from '../i18n.ts';
import { getTodayIso, parseScheduleWeekdays } from '../lib/dateUtils.ts';
import { DatePickerInput } from './DatePickerInput.tsx';

export interface SessionRollCallEntry {
  studentId: number;
  attendanceStatus: AttendanceStatus;
  hwSubmitted: boolean;
  notes: string;
}

interface SessionRollCallModalProps {
  students: Student[];
  classes: ClassItem[];
  existingAttendance: AttendanceRecord[];
  initialClassId?: number;
  initialSessionDate?: string;
  lang: Language;
  t: Translations;
  onClose: () => void;
  onSubmit: (payload: {
    classId: number;
    sessionDate: string;
    entries: SessionRollCallEntry[];
  }) => Promise<void>;
}

export function SessionRollCallModal({
  students,
  classes,
  existingAttendance,
  initialClassId,
  initialSessionDate,
  lang,
  t,
  onClose,
  onSubmit,
}: SessionRollCallModalProps) {
  const [classId, setClassId] = useState<string>(
    initialClassId ? String(initialClassId) : classes[0]?.id ? String(classes[0].id) : '',
  );
  const [sessionDate, setSessionDate] = useState<string>(initialSessionDate || getTodayIso());
  const [rows, setRows] = useState<Record<number, SessionRollCallEntry>>({});
  const [saving, setSaving] = useState(false);

  const numericClassId = classId ? Number(classId) : null;

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === numericClassId),
    [classes, numericClassId],
  );

  const scheduledWeekdays = useMemo(
    () => parseScheduleWeekdays(selectedClass?.scheduleInfo),
    [selectedClass],
  );

  const loggedDatesForClass = useMemo(() => {
    const set = new Set<string>();
    for (const rec of existingAttendance) {
      if (!numericClassId || rec.classId === numericClassId) {
        set.add(rec.sessionDate);
      }
    }
    return set;
  }, [existingAttendance, numericClassId]);

  const classRoster = useMemo(() => {
    if (!numericClassId) return [];
    return students
      .filter((s) => s.classId === numericClassId && s.status !== 'left')
      .sort((a, b) => a.studentCode.localeCompare(b.studentCode));
  }, [students, numericClassId]);

  const existingForSession = useMemo(() => {
    const map = new Map<number, AttendanceRecord>();
    if (!numericClassId || !sessionDate) return map;
    for (const rec of existingAttendance) {
      if (rec.classId === numericClassId && rec.sessionDate === sessionDate) {
        const prev = map.get(rec.studentId);
        if (!prev || rec.id > prev.id) {
          map.set(rec.studentId, rec);
        }
      }
    }
    return map;
  }, [existingAttendance, numericClassId, sessionDate]);

  // Auto-populate roster with everyone checked Present & HW Done (or load existing session if already submitted)
  useEffect(() => {
    const next: Record<number, SessionRollCallEntry> = {};
    for (const stu of classRoster) {
      const existing = existingForSession.get(stu.id);
      if (existing) {
        next[stu.id] = {
          studentId: stu.id,
          attendanceStatus: existing.attendanceStatus,
          hwSubmitted: existing.hwSubmitted,
          notes: existing.notes ?? '',
        };
      } else {
        next[stu.id] = {
          studentId: stu.id,
          attendanceStatus: 'present',
          hwSubmitted: true,
          notes: '',
        };
      }
    }
    setRows(next);
  }, [classRoster, existingForSession]);

  const handleResetAllChecked = () => {
    const next: Record<number, SessionRollCallEntry> = {};
    for (const stu of classRoster) {
      next[stu.id] = {
        studentId: stu.id,
        attendanceStatus: 'present',
        hwSubmitted: true,
        notes: rows[stu.id]?.notes ?? '',
      };
    }
    setRows(next);
  };

  const togglePresent = (stuId: number) => {
    setRows((prev) => {
      const cur = prev[stuId] ?? {
        studentId: stuId,
        attendanceStatus: 'present' as AttendanceStatus,
        hwSubmitted: true,
        notes: '',
      };
      const isCurrentlyPresent = cur.attendanceStatus === 'present';
      return {
        ...prev,
        [stuId]: {
          ...cur,
          attendanceStatus: isCurrentlyPresent ? 'unexcused' : 'present',
        },
      };
    });
  };

  const setAbsentType = (stuId: number, status: 'excused' | 'unexcused') => {
    setRows((prev) => {
      const cur = prev[stuId];
      if (!cur) return prev;
      return {
        ...prev,
        [stuId]: {
          ...cur,
          attendanceStatus: status,
        },
      };
    });
  };

  const toggleHw = (stuId: number) => {
    setRows((prev) => {
      const cur = prev[stuId];
      if (!cur) return prev;
      return {
        ...prev,
        [stuId]: {
          ...cur,
          hwSubmitted: !cur.hwSubmitted,
        },
      };
    });
  };

  const updateNotes = (stuId: number, notes: string) => {
    setRows((prev) => {
      const cur = prev[stuId];
      if (!cur) return prev;
      return {
        ...prev,
        [stuId]: {
          ...cur,
          notes,
        },
      };
    });
  };

  const summary = useMemo(() => {
    let present = 0;
    let absent = 0;
    let missingHw = 0;
    for (const stu of classRoster) {
      const entry = rows[stu.id];
      if (!entry || entry.attendanceStatus === 'present') {
        present += 1;
      } else {
        absent += 1;
      }
      if (entry && !entry.hwSubmitted) {
        missingHw += 1;
      }
    }
    return { present, absent, missingHw, total: classRoster.length };
  }, [classRoster, rows]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!numericClassId || !sessionDate || classRoster.length === 0) return;
    setSaving(true);
    try {
      const entries: SessionRollCallEntry[] = classRoster.map((stu) => {
        const entry = rows[stu.id];
        return (
          entry ?? {
            studentId: stu.id,
            attendanceStatus: 'present',
            hwSubmitted: true,
            notes: '',
          }
        );
      });
      await onSubmit({
        classId: numericClassId,
        sessionDate,
        entries,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const isEditingExisting = existingForSession.size > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{t.rollCall.title}</h3>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              {t.rollCall.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Class & Date Selector */}
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-7">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.tables.classDivision}
              </label>
              <select
                required
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus-brand"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.tables.sessionDate}
              </label>
              <DatePickerInput
                value={sessionDate}
                onChange={setSessionDate}
                lang={lang}
                todayLabel={t.actions.today}
                highlightedDates={loggedDatesForClass}
                scheduledWeekdays={scheduledWeekdays}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className={isEditingExisting ? 'text-brand font-medium' : 'text-slate-500'}>
              {isEditingExisting ? t.rollCall.editingExisting : t.rollCall.autoCheckedHint}
            </span>
            {classRoster.length > 0 && (
              <button
                type="button"
                onClick={handleResetAllChecked}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                {t.rollCall.checkAll}
              </button>
            )}
          </div>
        </div>

        {/* Auto-Populated Student Checklist */}
        <div className="overflow-y-auto flex-1">
          {classRoster.length === 0 ? (
            <div className="py-12 px-6 text-center text-xs text-slate-500">
              {t.rollCall.noStudentsInClass}
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500 z-10">
                <tr>
                  <th className="py-2.5 px-5">{t.tables.studentName}</th>
                  <th className="py-2.5 px-4">{t.rollCall.presentCol}</th>
                  <th className="py-2.5 px-4">{t.rollCall.hwCol}</th>
                  <th className="py-2.5 px-5">{t.tables.notes}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {classRoster.map((stu) => {
                  const entry = rows[stu.id] ?? {
                    studentId: stu.id,
                    attendanceStatus: 'present' as AttendanceStatus,
                    hwSubmitted: true,
                    notes: '',
                  };
                  const isPresent = entry.attendanceStatus === 'present';

                  return (
                    <tr
                      key={stu.id}
                      className={`transition-colors ${
                        !isPresent ? 'bg-red-50/35' : !entry.hwSubmitted ? 'bg-amber-50/30' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3 px-5">
                        <div className="font-medium text-slate-900">{stu.fullName}</div>
                        <div className="text-xs font-mono-num text-slate-500">
                          {stu.studentCode} · {stu.sessionsRemaining} {t.alerts.sessionsRemainingUnit}
                        </div>
                      </td>

                      {/* Present Checkbox + Excused/Unexcused toggle when unticked */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => togglePresent(stu.id)}
                            className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer w-fit"
                          >
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                                isPresent
                                  ? 'btn-brand'
                                  : 'bg-white border-red-300 text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" strokeWidth={3} />
                            </span>
                            <span className={isPresent ? 'text-slate-900' : 'text-red-600'}>
                              {isPresent
                                ? t.attendanceStatuses.present
                                : t.attendanceStatuses[entry.attendanceStatus]}
                            </span>
                          </button>

                          {!isPresent && (
                            <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md w-fit">
                              <button
                                type="button"
                                onClick={() => setAbsentType(stu.id, 'unexcused')}
                                className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                                  entry.attendanceStatus === 'unexcused'
                                    ? 'bg-white text-red-600 shadow-2xs'
                                    : 'text-slate-500 hover:text-slate-800'
                                }`}
                              >
                                {t.rollCall.unexcusedToggle}
                              </button>
                              <button
                                type="button"
                                onClick={() => setAbsentType(stu.id, 'excused')}
                                className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                                  entry.attendanceStatus === 'excused'
                                    ? 'bg-white text-amber-700 shadow-2xs'
                                    : 'text-slate-500 hover:text-slate-800'
                                }`}
                              >
                                {t.rollCall.excusedToggle}
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* HW Submitted Checkbox */}
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggleHw(stu.id)}
                          className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer whitespace-nowrap"
                        >
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                              entry.hwSubmitted
                                ? 'btn-brand'
                                : 'bg-white border-amber-400 text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={3} />
                          </span>
                          <span className={entry.hwSubmitted ? 'text-slate-800' : 'text-red-600'}>
                            {entry.hwSubmitted ? t.modals.hwYes : t.modals.hwNo}
                          </span>
                        </button>
                      </td>

                      {/* Optional Quick Note */}
                      <td className="py-3 px-5">
                        <input
                          type="text"
                          value={entry.notes}
                          onChange={(e) => updateNotes(stu.id, e.target.value)}
                          placeholder={t.rollCall.notesPlaceholder}
                          className="w-full min-w-[140px] px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-800 focus-brand"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer with live summary counts & submit */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num text-slate-600">
            <span className="text-emerald-700 font-medium">
              {t.rollCall.presentCount}: {summary.present}/{summary.total}
            </span>
            <span aria-hidden="true">·</span>
            <span className={summary.absent > 0 ? 'text-red-600 font-medium' : 'text-slate-500'}>
              {t.rollCall.absentCount}: {summary.absent}
            </span>
            <span aria-hidden="true">·</span>
            <span className={summary.missingHw > 0 ? 'text-amber-700 font-medium' : 'text-slate-500'}>
              {t.rollCall.missingHwCount}: {summary.missingHw}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              {t.actions.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || classRoster.length === 0}
              className="px-4 py-2 text-sm font-medium btn-brand disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {saving
                ? t.rollCall.submitting
                : `${t.rollCall.submitButton} (${classRoster.length})`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
