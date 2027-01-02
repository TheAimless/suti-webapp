import { useMemo, useState } from 'react';
import { Award, Download, Medal, Upload } from 'lucide-react';
import { sanitizeCsvCell } from '../lib/attendanceSpreadsheet.ts';
import type { Translations } from '../i18n.ts';
import type { AttendanceRecord, Branch, ClassItem, Student } from '../types.ts';

interface TestRankingsPanelProps {
  attendance: AttendanceRecord[];
  students: Student[];
  classes: ClassItem[];
  branches: Branch[];
  t: Translations;
  onOpenScoreImport: (prefill?: { classId?: number }) => void;
  onExportSuccess: () => void;
}

interface RankedStudentRow {
  rank: number;
  student: Student;
  cls?: ClassItem;
  branch?: Branch;
  testCount: number;
  avgTestScore: number;
  bestTestScore: number;
  latestTestScore: number;
  latestTestDate: string;
  avgHwScore: number | null;
}

export function TestRankingsPanel({
  attendance,
  students,
  classes,
  branches,
  t,
  onOpenScoreImport,
  onExportSuccess,
}: TestRankingsPanelProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>('all');

  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);
  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);

  // Only records that have a numeric testScore
  const allTestRecords = useMemo(() => {
    return attendance
      .filter((r) => r.testScore !== null && r.testScore !== undefined && Number.isFinite(r.testScore))
      .sort((a, b) => {
        if (a.sessionDate !== b.sessionDate) return b.sessionDate.localeCompare(a.sessionDate);
        return (b.testScore ?? 0) - (a.testScore ?? 0);
      });
  }, [attendance]);

  const availableDates = useMemo(() => {
    const set = new Set<string>();
    for (const rec of allTestRecords) {
      if (selectedClassId !== 'all' && String(rec.classId) !== selectedClassId) continue;
      set.add(rec.sessionDate);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [allTestRecords, selectedClassId]);

  const filteredTestRecords = useMemo(() => {
    return allTestRecords.filter((rec) => {
      if (selectedClassId !== 'all' && String(rec.classId) !== selectedClassId) return false;
      if (selectedDate !== 'all' && rec.sessionDate !== selectedDate) return false;
      return true;
    });
  }, [allTestRecords, selectedClassId, selectedDate]);

  // Compute student averages & standard competition ranking (1, 2, 2, 4...)
  const rankings = useMemo<RankedStudentRow[]>(() => {
    const byStudent = new Map<
      number,
      {
        testScores: Array<{ score: number; date: string; classId: number }>;
        hwScores: number[];
      }
    >();

    for (const rec of filteredTestRecords) {
      if (rec.testScore === null) continue;
      const bucket = byStudent.get(rec.studentId) ?? { testScores: [], hwScores: [] };
      bucket.testScores.push({
        score: rec.testScore,
        date: rec.sessionDate,
        classId: rec.classId,
      });
      if (rec.hwScore !== null && Number.isFinite(rec.hwScore)) {
        bucket.hwScores.push(rec.hwScore);
      }
      byStudent.set(rec.studentId, bucket);
    }

    // Also include HW scores from non-test sessions for the same students/class filter
    for (const rec of attendance) {
      if (selectedClassId !== 'all' && String(rec.classId) !== selectedClassId) continue;
      if (selectedDate !== 'all' && rec.sessionDate !== selectedDate) continue;
      if (rec.testScore !== null) continue; // already added above
      const bucket = byStudent.get(rec.studentId);
      if (bucket && rec.hwScore !== null && Number.isFinite(rec.hwScore)) {
        bucket.hwScores.push(rec.hwScore);
      }
    }

    const rawRows: Omit<RankedStudentRow, 'rank'>[] = [];
    for (const [stuId, bucket] of byStudent.entries()) {
      const stu = studentMap.get(stuId);
      if (!stu || bucket.testScores.length === 0) continue;

      bucket.testScores.sort((a, b) => b.date.localeCompare(a.date));
      const totalTest = bucket.testScores.reduce((acc, item) => acc + item.score, 0);
      const avgTestScore = Math.round((totalTest / bucket.testScores.length) * 100) / 100;
      const bestTestScore = Math.max(...bucket.testScores.map((item) => item.score));
      const latest = bucket.testScores[0];
      const avgHwScore =
        bucket.hwScores.length > 0
          ? Math.round((bucket.hwScores.reduce((a, b) => a + b, 0) / bucket.hwScores.length) * 100) / 100
          : null;

      const cls = (stu.classId ? classMap.get(stu.classId) : undefined) ?? classMap.get(latest.classId);
      const branch = stu.branchId ? branchMap.get(stu.branchId) : undefined;

      rawRows.push({
        student: stu,
        cls,
        branch,
        testCount: bucket.testScores.length,
        avgTestScore,
        bestTestScore,
        latestTestScore: latest.score,
        latestTestDate: latest.date,
        avgHwScore,
      });
    }

    rawRows.sort((a, b) => {
      if (b.avgTestScore !== a.avgTestScore) return b.avgTestScore - a.avgTestScore;
      if (b.bestTestScore !== a.bestTestScore) return b.bestTestScore - a.bestTestScore;
      return (b.avgHwScore ?? -1) - (a.avgHwScore ?? -1);
    });

    let prevAvg: number | null = null;
    let currentRank = 0;
    return rawRows.map((row, idx) => {
      if (prevAvg === null || row.avgTestScore < prevAvg) {
        currentRank = idx + 1;
        prevAvg = row.avgTestScore;
      }
      return {
        ...row,
        rank: currentRank,
      };
    });
  }, [filteredTestRecords, attendance, selectedClassId, selectedDate, studentMap, classMap, branchMap]);

  const metrics = useMemo(() => {
    if (rankings.length === 0) {
      return {
        overallAvg: null as number | null,
        topRow: null as RankedStudentRow | null,
        rankedCount: 0,
        highAchieversCount: 0,
        highAchieversPct: 0,
      };
    }
    const sumAvg = rankings.reduce((acc, r) => acc + r.avgTestScore, 0);
    const overallAvg = Math.round((sumAvg / rankings.length) * 10) / 10;
    const highAchieversCount = rankings.filter((r) => r.avgTestScore >= 8).length;
    const highAchieversPct = Math.round((highAchieversCount / rankings.length) * 100);
    return {
      overallAvg,
      topRow: rankings[0],
      rankedCount: rankings.length,
      highAchieversCount,
      highAchieversPct,
    };
  }, [rankings]);

  const getTierLabel = (score: number) => {
    if (score >= 9) return { label: t.testRankings.tierExcellent, color: 'text-emerald-700' };
    if (score >= 8) return { label: t.testRankings.tierGood, color: 'text-brand' };
    if (score >= 6.5) return { label: t.testRankings.tierAverage, color: 'text-amber-700' };
    return { label: t.testRankings.tierNeedsWork, color: 'text-red-600' };
  };

  const handleExportCsv = () => {
    const header = [
      t.testRankings.rankCol,
      t.tables.studentCode,
      t.tables.studentName,
      t.tables.classDivision,
      t.testRankings.testCountCol,
      t.testRankings.latestScoreCol,
      t.testRankings.bestScoreCol,
      t.testRankings.avgScoreCol,
      t.testRankings.hwAvgCol,
      t.testRankings.tierCol,
    ];
    const rows = rankings.map((r) => [
      `#${r.rank}`,
      r.student.studentCode,
      r.student.fullName,
      r.cls?.code ?? '',
      String(r.testCount),
      r.latestTestScore.toFixed(1),
      r.bestTestScore.toFixed(1),
      r.avgTestScore.toFixed(2),
      r.avgHwScore !== null ? r.avgHwScore.toFixed(2) : '',
      getTierLabel(r.avgTestScore).label,
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => sanitizeCsvCell(cell)).join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `suti-test-rankings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onExportSuccess();
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{t.testRankings.title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{t.testRankings.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={selectedClassId}
            onChange={(e) => {
              setSelectedClassId(e.target.value);
              setSelectedDate('all');
            }}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus-brand"
          >
            <option value="all">{t.calendar.allClasses}</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus-brand"
          >
            <option value="all">{t.testRankings.allTestDates}</option>
            {availableDates.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {rankings.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {t.testRankings.exportCsv}
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              onOpenScoreImport(selectedClassId !== 'all' ? { classId: Number(selectedClassId) } : undefined)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold btn-brand rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            {t.actions.submitScores}
          </button>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">{t.testRankings.avgKpi}</div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-brand">
            {metrics.overallAvg !== null ? metrics.overallAvg.toFixed(1) : '—'}
            <span className="text-sm font-normal text-slate-400"> / 10</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono-num">
            {filteredTestRecords.length} {t.testRankings.testsUnit}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">{t.testRankings.topStudentKpi}</div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-brand-secondary">
            {metrics.topRow ? metrics.topRow.avgTestScore.toFixed(1) : '—'}
          </div>
          <div className="mt-1.5 text-xs text-slate-600 truncate">
            {metrics.topRow ? `${metrics.topRow.student.fullName} (${metrics.topRow.cls?.code ?? '—'})` : '—'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">{t.testRankings.rankedCountKpi}</div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900">
            {metrics.rankedCount}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono-num">
            {t.testRankings.rankedCountSub}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">{t.testRankings.highAchieversKpi}</div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-emerald-700">
            {metrics.highAchieversPct}%
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono-num">
            {metrics.highAchieversCount} / {metrics.rankedCount} {t.charts.studentsUnit}
          </div>
        </div>
      </div>

      {/* Leaderboard / Student Ranking Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-brand-secondary" />
            <h3 className="text-sm font-semibold text-slate-900">{t.testRankings.leaderboardTitle}</h3>
          </div>
          <span className="text-xs font-mono-num text-slate-500">
            {rankings.length} {t.charts.studentsUnit}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">{t.testRankings.rankCol}</th>
                <th className="py-3 px-4">{t.tables.studentName}</th>
                <th className="py-3 px-4">{t.tables.classDivision}</th>
                <th className="py-3 px-4 text-right">{t.testRankings.testCountCol}</th>
                <th className="py-3 px-4 text-right">{t.testRankings.latestScoreCol}</th>
                <th className="py-3 px-4 text-right">{t.testRankings.bestScoreCol}</th>
                <th className="py-3 px-4 text-right">{t.testRankings.avgScoreCol}</th>
                <th className="py-3 px-4 text-right">{t.testRankings.hwAvgCol}</th>
                <th className="py-3 px-4">{t.testRankings.tierCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {rankings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-xs text-slate-500">
                    {t.testRankings.noTestResults}
                  </td>
                </tr>
              ) : (
                rankings.map((row) => {
                  const tier = getTierLabel(row.avgTestScore);
                  const isTop1 = row.rank === 1;
                  const isTop3 = row.rank <= 3;
                  return (
                    <tr
                      key={row.student.id}
                      className={`hover:bg-slate-50/70 transition-colors ${isTop1 ? 'bg-amber-50/30' : ''}`}
                    >
                      <td className="py-3 px-4 font-mono-num whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            row.rank === 1
                              ? 'text-brand-secondary'
                              : row.rank === 2
                                ? 'text-brand'
                                : row.rank === 3
                                  ? 'text-slate-700'
                                  : 'text-slate-400 font-semibold'
                          }`}
                        >
                          {isTop3 && <Medal className="w-3.5 h-3.5" />}
                          #{row.rank}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{row.student.fullName}</div>
                        <div className="text-xs font-mono-num text-slate-400">{row.student.studentCode}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        <div className="font-medium text-slate-800">{row.cls?.code ?? '—'}</div>
                        <div className="text-slate-500">
                          {row.cls ? t.divisions[row.cls.division] : '—'}
                          {row.branch ? ` · ${row.branch.code}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-600">
                        {row.testCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num">
                        <div className="font-semibold text-slate-800">{row.latestTestScore.toFixed(1)}</div>
                        <div className="text-[11px] text-slate-400">{row.latestTestDate}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs font-medium text-slate-700">
                        {row.bestTestScore.toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-base font-bold text-slate-900">
                        {row.avgTestScore.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-600">
                        {row.avgHwScore !== null ? row.avgHwScore.toFixed(1) : '—'}
                      </td>
                      <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${tier.color}`}>
                        {tier.label}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Test Results Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">{t.testRankings.resultsLogTitle}</h3>
          <span className="text-xs font-mono-num text-slate-500">
            {filteredTestRecords.length} {t.testRankings.testsUnit}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">{t.tables.sessionDate}</th>
                <th className="py-3 px-4">{t.tables.studentName}</th>
                <th className="py-3 px-4">{t.tables.classDivision}</th>
                <th className="py-3 px-4 text-right">{t.testRankings.testScoreCol}</th>
                <th className="py-3 px-4 text-right">{t.testRankings.hwScoreCol}</th>
                <th className="py-3 px-4">{t.tables.notes}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredTestRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                    {t.testRankings.noTestResults}
                  </td>
                </tr>
              ) : (
                filteredTestRecords.map((rec) => {
                  const stu = studentMap.get(rec.studentId);
                  const cls = classMap.get(rec.classId);
                  const score = rec.testScore ?? 0;
                  const scoreColor =
                    score >= 8 ? 'text-emerald-700' : score >= 6.5 ? 'text-amber-700' : 'text-red-600';
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                        {rec.sessionDate}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{stu?.fullName ?? `#${rec.studentId}`}</div>
                        <div className="text-xs font-mono-num text-slate-400">{stu?.studentCode ?? ''}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {cls ? `${cls.code} · ${t.divisions[cls.division]}` : '—'}
                      </td>
                      <td className={`py-3 px-4 text-right font-mono-num font-bold ${scoreColor}`}>
                        {score.toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-600">
                        {rec.hwScore !== null ? rec.hwScore.toFixed(1) : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {rec.notes || '—'}
                      </td>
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
