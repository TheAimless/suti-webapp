import { useMemo, useState, type FormEvent } from 'react';
import { Calendar, Check, Clock, Plus, Trash2, X } from 'lucide-react';
import type { Translations } from '../i18n.ts';
import type {
  Branch,
  ClassItem,
  DutyAttendanceStatus,
  Language,
  StaffUser,
  TaDutyLog,
  TimelinessStatus,
} from '../types.ts';
import { DatePickerInput } from './DatePickerInput.tsx';

interface TaOperationsPanelProps {
  logs: TaDutyLog[];
  staff: StaffUser[];
  classes: ClassItem[];
  branches: Branch[];
  lang: Language;
  t: Translations;
  canEdit: boolean;
  onCreateLog: (payload: {
    taUserId: number;
    classId: number | null;
    branchId: number | null;
    dutyDate: string;
    shiftLabel: string;
    dutyStatus: DutyAttendanceStatus;
    journalStatus: TimelinessStatus;
    hwGradingStatus: TimelinessStatus;
    notes: string;
  }) => Promise<void>;
  onUpdateLog: (
    id: number,
    patch: {
      dutyStatus?: DutyAttendanceStatus;
      journalStatus?: TimelinessStatus;
      hwGradingStatus?: TimelinessStatus;
    },
  ) => Promise<void>;
  onDeleteLog: (id: number) => Promise<void>;
}

const SHIFT_PRESETS = [
  'Ca sáng (08:30 - 11:00)',
  'Ca chiều (15:00 - 17:30)',
  'Ca tối (18:00 - 19:30)',
  'Ca tối (19:30 - 21:00)',
];

function formatMonthLabel(ym: string, lang: Language): string {
  const [y, m] = ym.split('-');
  if (!y || !m) return ym;
  return lang === 'vi' ? `Tháng ${Number(m)}/${y}` : `${y}-${m}`;
}

export function TaOperationsPanel({
  logs,
  staff,
  classes,
  branches,
  lang,
  t,
  canEdit,
  onCreateLog,
  onUpdateLog,
  onDeleteLog,
}: TaOperationsPanelProps) {
  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);
  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);

  const taCandidates = useMemo(() => {
    const tas = staff.filter((s) => s.role === 'ta' || s.role === 'assistant');
    return tas.length > 0 ? tas : staff;
  }, [staff]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    const currentYm = new Date().toISOString().slice(0, 7);
    set.add(currentYm);
    for (const log of logs) {
      if (log.dutyDate && log.dutyDate.length >= 7) {
        set.add(log.dutyDate.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [logs]);

  const defaultMonth = useMemo(() => {
    if (logs.length > 0 && logs[0].dutyDate.length >= 7) {
      return logs[0].dutyDate.slice(0, 7);
    }
    return new Date().toISOString().slice(0, 7);
  }, [logs]);

  const [selectedMonth, setSelectedMonth] = useState<string>(defaultMonth);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);

  // Add Form state
  const [taUserId, setTaUserId] = useState<string>(() => String(taCandidates[0]?.id ?? ''));
  const [classId, setClassId] = useState<string>('');
  const [dutyDate, setDutyDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [shiftLabel, setShiftLabel] = useState<string>(SHIFT_PRESETS[2]);
  const [dutyStatus, setDutyStatus] = useState<DutyAttendanceStatus>('present');
  const [journalStatus, setJournalStatus] = useState<TimelinessStatus>('on_time');
  const [hwGradingStatus, setHwGradingStatus] = useState<TimelinessStatus>('on_time');
  const [notes, setNotes] = useState<string>('');

  const monthLogs = useMemo(() => {
    if (selectedMonth === 'all') return logs;
    return logs.filter((l) => l.dutyDate.startsWith(selectedMonth));
  }, [logs, selectedMonth]);

  const summary = useMemo(() => {
    let totalAttendedShifts = 0;
    let totalAbsentShifts = 0;
    let journalOnTime = 0;
    let journalLate = 0;
    let hwOnTime = 0;
    let hwLate = 0;

    const byTa = new Map<
      number,
      {
        taId: number;
        attendedShifts: number;
        lateArrivals: number;
        absentShifts: number;
        journalOnTime: number;
        journalLate: number;
        hwOnTime: number;
        hwLate: number;
      }
    >();

    // Ensure all TAs appear in the monthly summary even if 0 shifts
    for (const s of staff.filter((u) => u.role === 'ta')) {
      byTa.set(s.id, {
        taId: s.id,
        attendedShifts: 0,
        lateArrivals: 0,
        absentShifts: 0,
        journalOnTime: 0,
        journalLate: 0,
        hwOnTime: 0,
        hwLate: 0,
      });
    }

    for (const log of monthLogs) {
      const entry = byTa.get(log.taUserId) ?? {
        taId: log.taUserId,
        attendedShifts: 0,
        lateArrivals: 0,
        absentShifts: 0,
        journalOnTime: 0,
        journalLate: 0,
        hwOnTime: 0,
        hwLate: 0,
      };

      if (log.dutyStatus === 'present' || log.dutyStatus === 'late') {
        totalAttendedShifts += 1;
        entry.attendedShifts += 1;
        if (log.dutyStatus === 'late') entry.lateArrivals += 1;
      } else {
        totalAbsentShifts += 1;
        entry.absentShifts += 1;
      }

      if (log.journalStatus === 'on_time') {
        journalOnTime += 1;
        entry.journalOnTime += 1;
      } else if (log.journalStatus === 'late') {
        journalLate += 1;
        entry.journalLate += 1;
      }

      if (log.hwGradingStatus === 'on_time') {
        hwOnTime += 1;
        entry.hwOnTime += 1;
      } else if (log.hwGradingStatus === 'late') {
        hwLate += 1;
        entry.hwLate += 1;
      }

      byTa.set(log.taUserId, entry);
    }

    const perTaRows = Array.from(byTa.values()).sort((a, b) => b.attendedShifts - a.attendedShifts);
    const activeTasCount = perTaRows.filter((r) => r.attendedShifts > 0).length;

    return {
      totalAttendedShifts,
      totalAbsentShifts,
      journalOnTime,
      journalLate,
      hwOnTime,
      hwLate,
      activeTasCount,
      perTaRows,
    };
  }, [monthLogs, staff]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericTaId = Number(taUserId || taCandidates[0]?.id);
    if (!numericTaId) return;

    const selectedClass = classId ? classMap.get(Number(classId)) : undefined;
    const selectedTa = staffMap.get(numericTaId);
    const resolvedBranchId = selectedClass?.branchId ?? selectedTa?.branchId ?? null;

    setSaving(true);
    try {
      await onCreateLog({
        taUserId: numericTaId,
        classId: selectedClass ? selectedClass.id : null,
        branchId: resolvedBranchId,
        dutyDate,
        shiftLabel: shiftLabel.trim() || SHIFT_PRESETS[2],
        dutyStatus,
        journalStatus,
        hwGradingStatus,
        notes: notes.trim(),
      });
      if (selectedMonth !== 'all' && !dutyDate.startsWith(selectedMonth)) {
        setSelectedMonth(dutyDate.slice(0, 7));
      }
      setNotes('');
      setShowAddForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Month Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{t.taOps.title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{t.taOps.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label={t.taOps.monthFilter}
              className="text-xs font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="all">{t.taOps.allMonths}</option>
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthLabel(ym, lang)}
                </option>
              ))}
            </select>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold btn-brand rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {showAddForm ? t.actions.cancel : t.taOps.addLog}
            </button>
          )}
        </div>
      </div>

      {/* Add TA Duty Shift Form */}
      {showAddForm && canEdit && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="text-sm font-semibold text-slate-900">{t.taOps.formTitle}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t.taOps.selectTa}
              </label>
              <select
                value={taUserId || String(taCandidates[0]?.id ?? '')}
                onChange={(e) => setTaUserId(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus-brand"
              >
                {taCandidates.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} ({t.roles[u.role]})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t.taOps.selectClassOptional}
              </label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus-brand"
              >
                <option value="">—</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t.taOps.dutyDateCol}
              </label>
              <DatePickerInput
                value={dutyDate}
                onChange={setDutyDate}
                lang={lang}
                todayLabel={t.actions.today}
                clearLabel={t.actions.clearDate}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t.taOps.shiftCol}
              </label>
              <input
                type="text"
                list="suti-shift-presets"
                value={shiftLabel}
                onChange={(e) => setShiftLabel(e.target.value)}
                placeholder={t.taOps.shiftPlaceholder}
                required
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus-brand"
              />
              <datalist id="suti-shift-presets">
                {SHIFT_PRESETS.map((preset) => (
                  <option key={preset} value={preset} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t.taOps.dutyAttendanceCol}
              </label>
              <select
                value={dutyStatus}
                onChange={(e) => setDutyStatus(e.target.value as DutyAttendanceStatus)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus-brand"
              >
                <option value="present">{t.taOps.present}</option>
                <option value="late">{t.taOps.lateArrival}</option>
                <option value="absent">{t.taOps.absent}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t.taOps.journalCol}
              </label>
              <select
                value={journalStatus}
                onChange={(e) => setJournalStatus(e.target.value as TimelinessStatus)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus-brand"
              >
                <option value="on_time">{t.taOps.onTime}</option>
                <option value="late">{t.taOps.late}</option>
                <option value="pending">{t.taOps.pending}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t.taOps.hwGradingCol}
              </label>
              <select
                value={hwGradingStatus}
                onChange={(e) => setHwGradingStatus(e.target.value as TimelinessStatus)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus-brand"
              >
                <option value="on_time">{t.taOps.onTime}</option>
                <option value="late">{t.taOps.late}</option>
                <option value="pending">{t.taOps.pending}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.taOps.notesPlaceholder}
              className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus-brand"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold btn-brand rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              {t.taOps.saveLog}
            </button>
          </div>
        </form>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">{t.taOps.totalShiftsMonth}</div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-brand">
            {summary.totalAttendedShifts}{' '}
            <span className="text-sm font-sans font-medium text-slate-500">{t.taOps.shiftsUnit}</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {t.taOps.totalShiftsSub}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">{t.taOps.journalSummary}</div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900">
            <span className="text-emerald-700">{summary.journalOnTime}</span>
            <span className="text-slate-300 mx-1.5">/</span>
            <span className={summary.journalLate > 0 ? 'text-red-600' : 'text-slate-400'}>
              {summary.journalLate}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {t.taOps.onTime} / {t.taOps.late}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">{t.taOps.hwGradingSummary}</div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900">
            <span className="text-emerald-700">{summary.hwOnTime}</span>
            <span className="text-slate-300 mx-1.5">/</span>
            <span className={summary.hwLate > 0 ? 'text-red-600' : 'text-slate-400'}>
              {summary.hwLate}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {t.taOps.onTime} / {t.taOps.late}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">{t.taOps.activeTasMonth}</div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900">
            {summary.activeTasCount}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {t.taOps.activeTasSub}
          </div>
        </div>
      </div>

      {/* Monthly Total Duty Shifts Per TA */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{t.taOps.monthlySummaryTitle}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{t.taOps.monthlySummarySub}</p>
          </div>
          <span className="text-xs font-mono-num font-medium text-slate-500">
            {selectedMonth === 'all' ? t.taOps.allMonths : formatMonthLabel(selectedMonth, lang)}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">{t.taOps.taNameCol}</th>
                <th className="py-3 px-4">{t.tables.branch}</th>
                <th className="py-3 px-4 text-right">{t.taOps.monthlyTotalCol}</th>
                <th className="py-3 px-4 text-right">{t.taOps.journalCol}</th>
                <th className="py-3 px-4 text-right">{t.taOps.hwGradingCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {summary.perTaRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                    {t.taOps.noLogs}
                  </td>
                </tr>
              ) : (
                summary.perTaRows.map((row) => {
                  const member = staffMap.get(row.taId);
                  const br = member?.branchId ? branchMap.get(member.branchId) : undefined;
                  return (
                    <tr key={row.taId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{member?.fullName ?? `#${row.taId}`}</div>
                        <div className="text-xs text-slate-500">{member ? t.roles[member.role] : '—'}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {br ? br.code : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num">
                        <span className="text-sm font-bold text-brand">
                          {row.attendedShifts} {t.taOps.shiftsUnit}
                        </span>
                        {(row.lateArrivals > 0 || row.absentShifts > 0) && (
                          <div className="text-[11px] text-slate-500 font-sans mt-0.5">
                            {row.lateArrivals > 0 ? `${row.lateArrivals} ${t.taOps.lateArrival.toLowerCase()}` : ''}
                            {row.lateArrivals > 0 && row.absentShifts > 0 ? ' · ' : ''}
                            {row.absentShifts > 0 ? `${row.absentShifts} ${t.taOps.absent.toLowerCase()}` : ''}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs whitespace-nowrap">
                        <span className="font-semibold text-emerald-700">{row.journalOnTime}</span>{' '}
                        <span className="text-slate-500">{t.taOps.onTime}</span>
                        <span className="text-slate-300 mx-1.5">|</span>
                        <span className={`font-semibold ${row.journalLate > 0 ? 'text-red-600' : 'text-slate-400'}`}>
                          {row.journalLate}
                        </span>{' '}
                        <span className="text-slate-500">{t.taOps.late}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs whitespace-nowrap">
                        <span className="font-semibold text-emerald-700">{row.hwOnTime}</span>{' '}
                        <span className="text-slate-500">{t.taOps.onTime}</span>
                        <span className="text-slate-300 mx-1.5">|</span>
                        <span className={`font-semibold ${row.hwLate > 0 ? 'text-red-600' : 'text-slate-400'}`}>
                          {row.hwLate}
                        </span>{' '}
                        <span className="text-slate-500">{t.taOps.late}</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Shift Attendance, Journal Upload & HW Grading Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">{t.taOps.detailLogTitle}</h3>
          <span className="text-xs font-mono-num text-slate-500">{monthLogs.length}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">{t.taOps.dutyDateCol}</th>
                <th className="py-3 px-4">{t.taOps.taNameCol}</th>
                <th className="py-3 px-4">{t.taOps.classCol}</th>
                <th className="py-3 px-4">{t.taOps.dutyAttendanceCol}</th>
                <th className="py-3 px-4">{t.taOps.journalCol}</th>
                <th className="py-3 px-4">{t.taOps.hwGradingCol}</th>
                <th className="py-3 px-4">{t.tables.notes}</th>
                {canEdit && <th className="py-3 px-4 text-right">{t.tables.actions}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {monthLogs.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 8 : 7} className="py-10 text-center text-xs text-slate-500">
                    {t.taOps.noLogs}
                  </td>
                </tr>
              ) : (
                monthLogs.map((log) => {
                  const member = staffMap.get(log.taUserId);
                  const cls = log.classId ? classMap.get(log.classId) : undefined;
                  const br = log.branchId
                    ? branchMap.get(log.branchId)
                    : member?.branchId
                      ? branchMap.get(member.branchId)
                      : undefined;
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono-num text-xs font-medium text-slate-800">{log.dutyDate}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {log.shiftLabel}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {member?.fullName ?? `#${log.taUserId}`}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        <div>{cls ? cls.code : '—'}</div>
                        <div className="text-[11px] text-slate-500">{br ? br.code : '—'}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {canEdit ? (
                          <select
                            value={log.dutyStatus}
                            onChange={(e) =>
                              onUpdateLog(log.id, { dutyStatus: e.target.value as DutyAttendanceStatus })
                            }
                            className={`text-xs font-semibold border border-slate-200 rounded-md px-2 py-1 bg-white cursor-pointer focus-brand ${
                              log.dutyStatus === 'present'
                                ? 'text-emerald-700'
                                : log.dutyStatus === 'late'
                                  ? 'text-amber-700'
                                  : 'text-red-600'
                            }`}
                          >
                            <option value="present">{t.taOps.present}</option>
                            <option value="late">{t.taOps.lateArrival}</option>
                            <option value="absent">{t.taOps.absent}</option>
                          </select>
                        ) : (
                          <span
                            className={`text-xs font-semibold ${
                              log.dutyStatus === 'present'
                                ? 'text-emerald-700'
                                : log.dutyStatus === 'late'
                                  ? 'text-amber-700'
                                  : 'text-red-600'
                            }`}
                          >
                            {log.dutyStatus === 'present'
                              ? t.taOps.present
                              : log.dutyStatus === 'late'
                                ? t.taOps.lateArrival
                                : t.taOps.absent}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {canEdit ? (
                          <div className="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded-md">
                            <button
                              type="button"
                              onClick={() => onUpdateLog(log.id, { journalStatus: 'on_time' })}
                              className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                                log.journalStatus === 'on_time'
                                  ? 'bg-white text-emerald-700 shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              {t.taOps.onTime}
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateLog(log.id, { journalStatus: 'late' })}
                              className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                                log.journalStatus === 'late'
                                  ? 'bg-white text-red-600 shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              {t.taOps.late}
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`text-xs font-semibold ${
                              log.journalStatus === 'on_time'
                                ? 'text-emerald-700'
                                : log.journalStatus === 'late'
                                  ? 'text-red-600'
                                  : 'text-slate-400'
                            }`}
                          >
                            {log.journalStatus === 'on_time'
                              ? t.taOps.onTime
                              : log.journalStatus === 'late'
                                ? t.taOps.late
                                : t.taOps.pending}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {canEdit ? (
                          <div className="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded-md">
                            <button
                              type="button"
                              onClick={() => onUpdateLog(log.id, { hwGradingStatus: 'on_time' })}
                              className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                                log.hwGradingStatus === 'on_time'
                                  ? 'bg-white text-emerald-700 shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              {t.taOps.onTime}
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateLog(log.id, { hwGradingStatus: 'late' })}
                              className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                                log.hwGradingStatus === 'late'
                                  ? 'bg-white text-red-600 shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              {t.taOps.late}
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`text-xs font-semibold ${
                              log.hwGradingStatus === 'on_time'
                                ? 'text-emerald-700'
                                : log.hwGradingStatus === 'late'
                                  ? 'text-red-600'
                                  : 'text-slate-400'
                            }`}
                          >
                            {log.hwGradingStatus === 'on_time'
                              ? t.taOps.onTime
                              : log.hwGradingStatus === 'late'
                                ? t.taOps.late
                                : t.taOps.pending}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {log.notes || '—'}
                      </td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onDeleteLog(log.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            aria-label={t.actions.delete}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
