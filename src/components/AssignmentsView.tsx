import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Image, Search, Trash2, Upload } from 'lucide-react';
import type { AssignmentItem, ClassItem, StaffUser } from '../types.ts';
import { formatFileSize, type Translations } from '../i18n.ts';

interface AssignmentsViewProps {
  assignments: AssignmentItem[];
  classes: ClassItem[];
  staff: StaffUser[];
  canDelete: boolean;
  t: Translations;
  onOpenUpload: () => void;
  onDownload: (item: AssignmentItem) => void;
  onDelete: (id: number) => void;
}

function FileIcon({ filename }: { filename: string }) {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    return <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />;
  }
  if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
    return <Image className="w-4 h-4 text-sky-700 shrink-0" />;
  }
  return <FileText className="w-4 h-4 text-blue-700 shrink-0" />;
}

export function AssignmentsView({
  assignments,
  classes,
  staff,
  canDelete,
  t,
  onOpenUpload,
  onDownload,
  onDelete,
}: AssignmentsViewProps) {
  const [query, setQuery] = useState('');

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return assignments;
    return assignments.filter((a) => {
      const clsName = a.classId ? classMap.get(a.classId)?.name ?? '' : '';
      return (
        a.title.toLowerCase().includes(q) ||
        a.originalFilename.toLowerCase().includes(q) ||
        (a.subjectTag ?? '').toLowerCase().includes(q) ||
        (a.gradeTag ?? '').toLowerCase().includes(q) ||
        (a.weekUnit ?? '').toLowerCase().includes(q) ||
        clsName.toLowerCase().includes(q)
      );
    });
  }, [assignments, query, classMap]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{t.assignments.title}</h2>
          <p className="text-sm text-slate-500 mt-0.5">{t.assignments.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          {t.actions.uploadMaterial}
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.assignments.searchPlaceholder}
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <span className="text-xs text-slate-500 font-mono-num">
            {filtered.length} / {assignments.length}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <FileText className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-800">{t.assignments.emptyTitle}</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">{t.assignments.emptyDesc}</p>
            <button
              type="button"
              onClick={onOpenUpload}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {t.actions.uploadMaterial}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">{t.tables.materialTitle}</th>
                  <th className="py-3 px-4">{t.tables.classDivision}</th>
                  <th className="py-3 px-4">{t.tables.tags}</th>
                  <th className="py-3 px-4">{t.tables.lessonDate}</th>
                  <th className="py-3 px-4">{t.tables.fileInfo}</th>
                  <th className="py-3 px-4 text-right">{t.tables.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => {
                  const cls = item.classId ? classMap.get(item.classId) : undefined;
                  const uploader = item.uploadedBy ? staffMap.get(item.uploadedBy) : undefined;
                  const tagParts = [item.subjectTag, item.gradeTag, item.weekUnit].filter(Boolean);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{item.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {item.academicYear} · {item.version}
                          {uploader ? ` · ${uploader.fullName}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {cls ? (
                          <div>
                            <div className="font-medium text-slate-800">{cls.code}</div>
                            <div className="text-xs text-slate-500">{t.divisions[cls.division]}</div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">{t.assignments.allClasses}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {tagParts.length > 0 ? tagParts.join(' · ') : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono-num text-slate-600 whitespace-nowrap">
                        {item.lessonDate || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <FileIcon filename={item.originalFilename} />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-800 truncate max-w-[200px]">
                              {item.originalFilename}
                            </div>
                            <div className="text-[11px] font-mono-num text-slate-500">
                              {formatFileSize(item.fileSizeBytes)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onDownload(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            {t.actions.download}
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDelete(item.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                              aria-label={t.actions.delete}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
