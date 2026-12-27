import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import type { ClassItem, Language, Student } from '../types.ts';
import type { Translations } from '../i18n.ts';
import { getTodayIso, parseScheduleWeekdays } from '../lib/dateUtils.ts';
import {
  downloadAttendanceCsvTemplate,
  downloadAttendanceXlsxTemplate,
  parseAttendanceFile,
  type AttendanceImportPayloadItem,
  type ParsedAttendanceImportRow,
} from '../lib/attendanceSpreadsheet.ts';
import { DatePickerInput } from './DatePickerInput.tsx';

interface AttendanceImportModalProps {
  students: Student[];
  classes: ClassItem[];
  lang: Language;
  t: Translations;
  initialClassId?: number;
  initialSessionDate?: string;
  onClose: () => void;
  onTemplateDownloaded: () => void;
  onImport: (records: AttendanceImportPayloadItem[]) => Promise<void>;
}

export function AttendanceImportModal({
  students,
  classes,
  lang,
  t,
  initialClassId,
  initialSessionDate,
  onClose,
  onTemplateDownloaded,
  onImport,
}: AttendanceImportModalProps) {
  const [templateClassId, setTemplateClassId] = useState<string>(
    initialClassId ? String(initialClassId) : '',
  );
  const [templateDate, setTemplateDate] = useState<string>(
    initialSessionDate || getTodayIso(),
  );
  const [fileName, setFileName] = useState<string>('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedAttendanceImportRow[]>([]);
  const [importing, setImporting] = useState(false);

  const selectedClass = useMemo(
    () => classes.find((c) => String(c.id) === templateClassId),
    [classes, templateClassId],
  );
  const scheduledWeekdays = useMemo(
    () => parseScheduleWeekdays(selectedClass?.scheduleInfo),
    [selectedClass],
  );

  const validRows = useMemo(
    () => parsedRows.filter((r) => r.errors.length === 0 && r.studentId && r.classId),
    [parsedRows],
  );
  const invalidRows = useMemo(
    () => parsedRows.filter((r) => r.errors.length > 0),
    [parsedRows],
  );

  const handleDownloadXlsx = async () => {
    await downloadAttendanceXlsxTemplate({
      students,
      classes,
      classId: templateClassId ? Number(templateClassId) : null,
      sessionDate: templateDate || getTodayIso(),
      lang,
    });
    onTemplateDownloaded();
  };

  const handleDownloadCsv = () => {
    downloadAttendanceCsvTemplate({
      students,
      classes,
      classId: templateClassId ? Number(templateClassId) : null,
      sessionDate: templateDate || getTodayIso(),
    });
    onTemplateDownloaded();
  };

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setFileName(file.name);
    setParseError(null);
    setParsedRows([]);
    try {
      const rows = await parseAttendanceFile(file, students, classes, lang);
      setParsedRows(rows);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse file.');
    }
  };

  const handleConfirmImport = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    try {
      const payload: AttendanceImportPayloadItem[] = validRows.map((r) => ({
        studentId: r.studentId!,
        classId: r.classId!,
        sessionDate: r.sessionDate,
        attendanceStatus: r.attendanceStatus,
        hwSubmitted: r.hwSubmitted,
        hwScore: r.hwScore,
        testScore: r.testScore,
        notes: r.notes,
      }));
      await onImport(payload);
      onClose();
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{t.importModal.title}</h3>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              {t.importModal.subtitle}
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

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Step 1: Download Pre-Filled Template */}
          <div className="space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">{t.importModal.step1Title}</h4>
              <p className="text-xs text-slate-500 mt-0.5">{t.importModal.step1Desc}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.importModal.prefillClass}
                </label>
                <select
                  value={templateClassId}
                  onChange={(e) => setTemplateClassId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus-brand"
                >
                  <option value="">{t.importModal.allActiveStudents}</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.importModal.prefillDate}
                </label>
                <DatePickerInput
                  value={templateDate}
                  onChange={setTemplateDate}
                  lang={lang}
                  todayLabel={t.actions.today}
                  scheduledWeekdays={scheduledWeekdays}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleDownloadXlsx}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium btn-brand rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {t.importModal.downloadXlsx}
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                {t.importModal.downloadCsv}
              </button>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Step 2: Upload & Preview */}
          <div className="space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">{t.importModal.step2Title}</h4>
              <p className="text-xs text-slate-500 mt-0.5">{t.importModal.step2Desc}</p>
            </div>

            <label className="flex items-center justify-between gap-3 px-4 py-3 border border-dashed border-slate-300 rounded-lg bg-slate-50/70 hover:bg-slate-100/70 transition-colors cursor-pointer">
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-800 truncate">
                  {fileName || t.importModal.chooseFile}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">{t.importModal.fileHint}</div>
              </div>
              <Upload className="w-4 h-4 text-brand shrink-0" />
              <input
                type="file"
                accept=".xlsx,.csv"
                onChange={(e) => {
                  const chosen = e.target.files?.[0] ?? null;
                  void handleFileChange(chosen);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>

            {parseError && (
              <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{parseError}</span>
              </div>
            )}

            {/* Validation Preview Table */}
            {parsedRows.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    {t.importModal.previewTitle} ({parsedRows.length})
                  </span>
                  <div className="flex items-center gap-3 text-xs font-mono-num">
                    <span className="text-emerald-700 font-medium">
                      {validRows.length} {t.importModal.validCount}
                    </span>
                    {invalidRows.length > 0 && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span className="text-red-600 font-medium">
                          {invalidRows.length} {t.importModal.errorCount}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="overflow-x-auto max-h-64">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                        <tr>
                          <th className="py-2 px-3">{t.importModal.rowCol}</th>
                          <th className="py-2 px-3">{t.tables.studentName}</th>
                          <th className="py-2 px-3">{t.tables.classCode}</th>
                          <th className="py-2 px-3">{t.tables.sessionDate}</th>
                          <th className="py-2 px-3">{t.tables.attendance}</th>
                          <th className="py-2 px-3">{t.tables.hwSubmitted}</th>
                          <th className="py-2 px-3 text-right">{t.tables.scores}</th>
                          <th className="py-2 px-3">{t.importModal.statusCol}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedRows.map((row) => {
                          const hasErr = row.errors.length > 0;
                          return (
                            <tr
                              key={row.rowNumber}
                              className={hasErr ? 'bg-red-50/50' : 'hover:bg-slate-50/70'}
                            >
                              <td className="py-2 px-3 font-mono-num text-slate-500">
                                {row.rowNumber}
                              </td>
                              <td className="py-2 px-3">
                                <div className="font-medium text-slate-900">{row.studentName}</div>
                                <div className="font-mono-num text-[11px] text-slate-500">
                                  {row.studentCode || '—'}
                                </div>
                              </td>
                              <td className="py-2 px-3 font-mono-num text-slate-700 whitespace-nowrap">
                                {row.classCode || '—'}
                              </td>
                              <td className="py-2 px-3 font-mono-num text-slate-700 whitespace-nowrap">
                                {row.sessionDate || '—'}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <span
                                  className={
                                    row.attendanceStatus === 'present'
                                      ? 'text-emerald-700 font-medium'
                                      : row.attendanceStatus === 'excused'
                                        ? 'text-amber-700 font-medium'
                                        : 'text-red-600 font-medium'
                                  }
                                >
                                  {t.attendanceStatuses[row.attendanceStatus]}
                                </span>
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <span
                                  className={
                                    row.hwSubmitted ? 'text-emerald-700' : 'text-red-600 font-medium'
                                  }
                                >
                                  {row.hwSubmitted ? t.modals.hwYes : t.modals.hwNo}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-right font-mono-num text-slate-700 whitespace-nowrap">
                                {row.hwScore !== null ? row.hwScore : '—'} /{' '}
                                {row.testScore !== null ? row.testScore : '—'}
                              </td>
                              <td className="py-2 px-3">
                                {hasErr ? (
                                  <span className="text-red-600 font-medium">
                                    {row.errors.join('; ')}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium whitespace-nowrap">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {t.importModal.readyLabel}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-3.5 border-t border-slate-200 bg-slate-50/50">
          <div className="text-xs text-slate-500">
            {parsedRows.length > 0 && validRows.length === 0 ? t.importModal.noValidRows : ''}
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
              type="button"
              disabled={importing || validRows.length === 0}
              onClick={handleConfirmImport}
              className="px-4 py-2 text-sm font-medium btn-brand disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {importing
                ? t.importModal.importing
                : `${t.importModal.importButton}${validRows.length > 0 ? ` (${validRows.length})` : ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
