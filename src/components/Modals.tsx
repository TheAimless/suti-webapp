import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Upload, X } from 'lucide-react';
import type { AttendanceRecord, Branch, ClassItem, Division, Language, StaffUser, Student } from '../types.ts';
import { formatVnd, type Translations } from '../i18n.ts';
import { getTodayIso, parseScheduleWeekdays } from '../lib/dateUtils.ts';
import { DatePickerInput } from './DatePickerInput.tsx';

function ModalFrame({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus-brand';
const labelCls = 'block text-xs font-medium text-slate-700 mb-1';

/* 1. Student Modal */
export function StudentModal({
  student,
  classes,
  branches,
  lang,
  t,
  onClose,
  onSubmit,
}: {
  student: Student | null;
  classes: ClassItem[];
  branches: Branch[];
  lang: Language;
  t: Translations;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>, id?: number) => Promise<void>;
}) {
  const [studentCode, setStudentCode] = useState(student?.studentCode ?? `ST-${Math.floor(2610 + Math.random() * 380)}`);
  const [fullName, setFullName] = useState(student?.fullName ?? '');
  const [birthYear, setBirthYear] = useState(student?.birthYear ? String(student.birthYear) : '2012');
  const [parentName, setParentName] = useState(student?.parentName ?? '');
  const [parentPhone, setParentPhone] = useState(student?.parentPhone ?? '');
  const [parentEmail, setParentEmail] = useState(student?.parentEmail ?? '');
  const [parentFb, setParentFb] = useState(student?.parentFb ?? '');
  const [academicYear, setAcademicYear] = useState(student?.academicYear ?? '2025-2026');
  const [classId, setClassId] = useState(student?.classId ? String(student.classId) : (classes[0]?.id ? String(classes[0].id) : ''));
  const [branchId, setBranchId] = useState(student?.branchId ? String(student.branchId) : (branches[1]?.id ? String(branches[1].id) : ''));
  const [status, setStatus] = useState(student?.status ?? 'active');
  const [sessionsRemaining, setSessionsRemaining] = useState(String(student?.sessionsRemaining ?? 8));
  const [startDate, setStartDate] = useState(student?.startDate ?? new Date().toISOString().slice(0, 10));
  const [curriculumNotes, setCurriculumNotes] = useState(student?.curriculumNotes ?? '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(
        {
          studentCode,
          fullName,
          birthYear: birthYear ? Number(birthYear) : null,
          parentName,
          parentPhone,
          parentEmail,
          parentFb,
          academicYear,
          classId: classId ? Number(classId) : null,
          branchId: branchId ? Number(branchId) : null,
          status,
          sessionsRemaining: Number(sessionsRemaining || 0),
          startDate,
          curriculumNotes,
        },
        student?.id,
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalFrame title={student ? t.modals.editStudent : t.modals.newStudent} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>{t.tables.studentCode}</label>
            <input
              type="text"
              required
              disabled={Boolean(student)}
              value={studentCode}
              onChange={(e) => setStudentCode(e.target.value)}
              className={`${inputCls} font-mono-num disabled:bg-slate-50 disabled:text-slate-500`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>{t.tables.studentName}</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>{t.modals.birthYear}</label>
            <input type="number" value={birthYear} onChange={(e) => setBirthYear(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
          <div>
            <label className={labelCls}>{t.modals.academicYear}</label>
            <select value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className={inputCls}>
              <option value="2025-2026">2025-2026</option>
              <option value="2026-2027">2026-2027</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.tables.status}</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as Student['status'])} className={inputCls}>
              <option value="active">{t.studentStatuses.active}</option>
              <option value="pending_leave">{t.studentStatuses.pending_leave}</option>
              <option value="left">{t.studentStatuses.left}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.tables.classDivision}</label>
            <select
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                const matched = classes.find((c) => String(c.id) === e.target.value);
                if (matched?.branchId) setBranchId(String(matched.branchId));
              }}
              className={inputCls}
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
            <label className={labelCls}>{t.tables.branch}</label>
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className={inputCls}>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {lang === 'vi' ? b.name : b.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.modals.parentName}</label>
            <input type="text" value={parentName} onChange={(e) => setParentName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.modals.parentPhone}</label>
            <input type="text" value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.modals.parentEmail}</label>
            <input type="email" value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.modals.parentFb}</label>
            <input type="text" value={parentFb} onChange={(e) => setParentFb(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.tables.sessionsLeft}</label>
            <input
              type="number"
              min={0}
              value={sessionsRemaining}
              onChange={(e) => setSessionsRemaining(e.target.value)}
              className={`${inputCls} font-mono-num`}
            />
          </div>
          <div>
            <label className={labelCls}>{t.modals.startDate}</label>
            <DatePickerInput
              value={startDate}
              onChange={setStartDate}
              lang={lang}
              todayLabel={t.actions.today}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.modals.curriculumNotes}</label>
          <textarea rows={2} value={curriculumNotes} onChange={(e) => setCurriculumNotes(e.target.value)} className={inputCls} />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-medium btn-brand disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 2. Class Modal */
export function ClassModal({
  branches,
  staff,
  lang,
  t,
  onClose,
  onSubmit,
}: {
  branches: Branch[];
  staff: StaffUser[];
  lang: Language;
  t: Translations;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [academicYear, setAcademicYear] = useState('2025-2026');
  const [division, setDivision] = useState<Division>('math_science');
  const [branchId, setBranchId] = useState(branches[1]?.id ? String(branches[1].id) : String(branches[0]?.id ?? ''));
  const [teacherId, setTeacherId] = useState('');
  const [taId, setTaId] = useState('');
  const [scheduleInfo, setScheduleInfo] = useState('T3 & T6 • 18:00 - 19:30');
  const [feePerSession, setFeePerSession] = useState('250000');
  const [openingDate, setOpeningDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const teachers = staff.filter((s) => s.role === 'teacher' || s.role === 'manager');
  const tas = staff.filter((s) => s.role === 'ta' || s.role === 'assistant');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        code,
        name,
        academicYear,
        division,
        branchId: branchId ? Number(branchId) : null,
        teacherId: teacherId ? Number(teacherId) : null,
        taId: taId ? Number(taId) : null,
        scheduleInfo,
        feePerSession: Number(feePerSession || 250000),
        openingDate,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalFrame title={t.modals.newClass} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>{t.tables.classCode}</label>
            <input type="text" required placeholder="TOAN8-BTL02" value={code} onChange={(e) => setCode(e.target.value)} className={`${inputCls} font-mono-num uppercase`} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>{t.tables.className}</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>{t.modals.academicYear}</label>
            <select value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className={inputCls}>
              <option value="2025-2026">2025-2026</option>
              <option value="2026-2027">2026-2027</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.tables.classDivision}</label>
            <select value={division} onChange={(e) => setDivision(e.target.value as Division)} className={inputCls}>
              <option value="math_science">{t.divisions.math_science}</option>
              <option value="english_online">{t.divisions.english_online}</option>
              <option value="english_offline">{t.divisions.english_offline}</option>
              <option value="english_1on1">{t.divisions.english_1on1}</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.tables.branch}</label>
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className={inputCls}>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {lang === 'vi' ? b.name : b.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.modals.teacher}</label>
            <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className={inputCls}>
              <option value="">—</option>
              {teachers.map((u) => (
                <option key={u.id} value={u.id}>{u.fullName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.modals.ta}</label>
            <select value={taId} onChange={(e) => setTaId(e.target.value)} className={inputCls}>
              <option value="">—</option>
              {tas.map((u) => (
                <option key={u.id} value={u.id}>{u.fullName}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className={labelCls}>{t.tables.schedule}</label>
            <input type="text" value={scheduleInfo} onChange={(e) => setScheduleInfo(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.tables.feePerSession} (₫)</label>
            <input type="number" min={50000} step={10000} value={feePerSession} onChange={(e) => setFeePerSession(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.modals.openingDate}</label>
          <DatePickerInput
            value={openingDate}
            onChange={setOpeningDate}
            lang={lang}
            todayLabel={t.actions.today}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer">
            {t.actions.cancel}
          </button>
          <button type="submit" disabled={saving} className="px-4 py-2 text-sm font-medium btn-brand disabled:opacity-60 rounded-lg transition-colors cursor-pointer">
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 3. Tuition Payment Modal (with auto total calculation) */
export function TuitionModal({
  students,
  classes,
  lang,
  t,
  onClose,
  onSubmit,
}: {
  students: Student[];
  classes: ClassItem[];
  lang: Language;
  t: Translations;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [studentId, setStudentId] = useState(students[0]?.id ? String(students[0].id) : '');
  const [classId, setClassId] = useState(students[0]?.classId ? String(students[0].classId) : '');
  const [feePerSession, setFeePerSession] = useState('250000');
  const [sessionsCount, setSessionsCount] = useState('12');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [status, setStatus] = useState<'paid' | 'pending' | 'overdue'>('paid');
  const [periodStart, setPeriodStart] = useState(new Date().toISOString().slice(0, 10));
  const [paymentNotes, setPaymentNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const stu = students.find((s) => String(s.id) === studentId);
    if (stu?.classId) {
      setClassId(String(stu.classId));
      const cls = classes.find((c) => c.id === stu.classId);
      if (cls) setFeePerSession(String(cls.feePerSession));
    }
  }, [studentId, students, classes]);

  const computedTotal = Math.round(
    Number(feePerSession || 0) *
      Number(sessionsCount || 0) *
      (1 - Math.max(0, Math.min(100, Number(discountPercent || 0))) / 100),
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        studentId: Number(studentId),
        classId: classId ? Number(classId) : null,
        feePerSession: Number(feePerSession),
        sessionsCount: Number(sessionsCount),
        discountPercent: Number(discountPercent || 0),
        status,
        periodStart,
        paymentNotes,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalFrame title={t.modals.newTuition} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.modals.selectStudent}</label>
            <select required value={studentId} onChange={(e) => setStudentId(e.target.value)} className={inputCls}>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.studentCode} · {s.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.tables.classDivision}</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className={inputCls}>
              <option value="">—</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>{t.tables.feePerSession} (₫)</label>
            <input type="number" required min={10000} step={10000} value={feePerSession} onChange={(e) => setFeePerSession(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
          <div>
            <label className={labelCls}>{t.tables.sessions}</label>
            <input type="number" required min={1} value={sessionsCount} onChange={(e) => setSessionsCount(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
          <div>
            <label className={labelCls}>{t.tables.discount} (%)</label>
            <input type="number" min={0} max={100} value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-600">{t.modals.autoCalculatedTotal}</span>
          <span className="text-lg font-semibold font-mono-num text-brand">{formatVnd(computedTotal, lang)}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.tables.period}</label>
            <DatePickerInput
              value={periodStart}
              onChange={setPeriodStart}
              lang={lang}
              todayLabel={t.actions.today}
            />
          </div>
          <div>
            <label className={labelCls}>{t.tables.status}</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as 'paid' | 'pending' | 'overdue')} className={inputCls}>
              <option value="paid">{t.paymentStatuses.paid}</option>
              <option value="pending">{t.paymentStatuses.pending}</option>
              <option value="overdue">{t.paymentStatuses.overdue}</option>
            </select>
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.tables.notes}</label>
          <input type="text" value={paymentNotes} onChange={(e) => setPaymentNotes(e.target.value)} className={inputCls} />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer">
            {t.actions.cancel}
          </button>
          <button type="submit" disabled={saving} className="px-4 py-2 text-sm font-medium btn-brand disabled:opacity-60 rounded-lg transition-colors cursor-pointer">
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 4. Attendance & Homework Modal */
export function AttendanceModal({
  students,
  classes,
  existingAttendance,
  initialClassId,
  initialSessionDate,
  lang,
  t,
  onClose,
  onSubmit,
}: {
  students: Student[];
  classes: ClassItem[];
  existingAttendance?: AttendanceRecord[];
  initialClassId?: number;
  initialSessionDate?: string;
  lang: Language;
  t: Translations;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const initialStudent = useMemo(() => {
    if (initialClassId) {
      const inClass = students.find((s) => s.classId === initialClassId && s.status !== 'left');
      if (inClass) return inClass;
    }
    return students[0];
  }, [students, initialClassId]);

  const [studentId, setStudentId] = useState(initialStudent?.id ? String(initialStudent.id) : '');
  const [classId, setClassId] = useState(
    initialClassId
      ? String(initialClassId)
      : initialStudent?.classId
        ? String(initialStudent.classId)
        : classes[0]?.id
          ? String(classes[0].id)
          : '',
  );
  const [sessionDate, setSessionDate] = useState(initialSessionDate || getTodayIso());
  const [attendanceStatus, setAttendanceStatus] = useState<'present' | 'excused' | 'unexcused'>('present');
  const [hwSubmitted, setHwSubmitted] = useState(true);
  const [hwScore, setHwScore] = useState('8.5');
  const [testScore, setTestScore] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedClass = useMemo(
    () => classes.find((c) => String(c.id) === classId),
    [classes, classId],
  );
  const scheduledWeekdays = useMemo(
    () => parseScheduleWeekdays(selectedClass?.scheduleInfo),
    [selectedClass],
  );
  const loggedDatesForClass = useMemo(() => {
    const set = new Set<string>();
    if (!existingAttendance) return set;
    for (const rec of existingAttendance) {
      if (!classId || String(rec.classId) === classId) {
        set.add(rec.sessionDate);
      }
    }
    return set;
  }, [existingAttendance, classId]);

  useEffect(() => {
    const stu = students.find((s) => String(s.id) === studentId);
    if (stu?.classId && !initialClassId) setClassId(String(stu.classId));
  }, [studentId, students, initialClassId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        studentId: Number(studentId),
        classId: Number(classId),
        sessionDate,
        attendanceStatus,
        hwSubmitted,
        hwScore: hwSubmitted && hwScore !== '' ? Number(hwScore) : 0,
        testScore: testScore !== '' ? Number(testScore) : null,
        notes,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalFrame title={t.modals.newAttendance} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.modals.selectStudent}</label>
            <select required value={studentId} onChange={(e) => setStudentId(e.target.value)} className={inputCls}>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.studentCode} · {s.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.tables.classDivision}</label>
            <select required value={classId} onChange={(e) => setClassId(e.target.value)} className={inputCls}>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>{t.tables.sessionDate}</label>
            <DatePickerInput
              value={sessionDate}
              onChange={setSessionDate}
              lang={lang}
              todayLabel={t.actions.today}
              highlightedDates={loggedDatesForClass}
              scheduledWeekdays={scheduledWeekdays}
            />
          </div>
          <div>
            <label className={labelCls}>{t.tables.attendance}</label>
            <select value={attendanceStatus} onChange={(e) => setAttendanceStatus(e.target.value as 'present' | 'excused' | 'unexcused')} className={inputCls}>
              <option value="present">{t.attendanceStatuses.present}</option>
              <option value="excused">{t.attendanceStatuses.excused}</option>
              <option value="unexcused">{t.attendanceStatuses.unexcused}</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.tables.hwSubmitted}</label>
            <select value={hwSubmitted ? 'yes' : 'no'} onChange={(e) => setHwSubmitted(e.target.value === 'yes')} className={inputCls}>
              <option value="yes">{t.modals.hwYes}</option>
              <option value="no">{t.modals.hwNo}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.modals.hwScore}</label>
            <input type="number" min={0} max={10} step={0.5} disabled={!hwSubmitted} value={hwSubmitted ? hwScore : '0'} onChange={(e) => setHwScore(e.target.value)} className={`${inputCls} font-mono-num disabled:bg-slate-50`} />
          </div>
          <div>
            <label className={labelCls}>{t.modals.testScore}</label>
            <input type="number" min={0} max={10} step={0.5} value={testScore} onChange={(e) => setTestScore(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.tables.notes}</label>
          <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer">
            {t.actions.cancel}
          </button>
          <button type="submit" disabled={saving} className="px-4 py-2 text-sm font-medium btn-brand disabled:opacity-60 rounded-lg transition-colors cursor-pointer">
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 5. Timesheet Modal */
export function TimesheetModal({
  staff,
  classes,
  students,
  lang,
  t,
  onClose,
  onSubmit,
}: {
  staff: StaffUser[];
  classes: ClassItem[];
  students: Student[];
  lang: Language;
  t: Translations;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const defaultStaff = staff.find((u) => u.role === 'teacher' || u.role === 'ta' || u.role === 'assistant') ?? staff[0];
  const [userId, setUserId] = useState(defaultStaff ? String(defaultStaff.id) : '');
  const [classId, setClassId] = useState(classes[0]?.id ? String(classes[0].id) : '');
  const [studentId, setStudentId] = useState('');
  const [workDate, setWorkDate] = useState(getTodayIso());
  const [durationMinutes, setDurationMinutes] = useState('90');
  const [basePay, setBasePay] = useState(String(defaultStaff?.baseSessionRate || 220000));
  const [bonus, setBonus] = useState('0');
  const [penalty, setPenalty] = useState('0');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handleStaffChange = (nextId: string) => {
    setUserId(nextId);
    const chosen = staff.find((u) => String(u.id) === nextId);
    if (chosen && chosen.baseSessionRate > 0) {
      setBasePay(String(chosen.baseSessionRate));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        userId: Number(userId),
        classId: classId ? Number(classId) : null,
        studentId: studentId ? Number(studentId) : null,
        workDate,
        durationMinutes: Number(durationMinutes || 90),
        basePay: Number(basePay || 0),
        bonus: Number(bonus || 0),
        penalty: Number(penalty || 0),
        notes,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalFrame title={t.modals.newTimesheet} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.tables.staffMember}</label>
            <select required value={userId} onChange={(e) => handleStaffChange(e.target.value)} className={inputCls}>
              {staff.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} ({t.roles[u.role]})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.tables.workDate}</label>
            <DatePickerInput
              value={workDate}
              onChange={setWorkDate}
              lang={lang}
              todayLabel={t.actions.today}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.tables.classDivision}</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className={inputCls}>
              <option value="">—</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.code} · {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>1-on-1 {t.tables.studentName}</label>
            <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className={inputCls}>
              <option value="">—</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.studentCode} · {s.fullName}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className={labelCls}>{t.tables.duration} ({t.modals.minutes})</label>
            <input type="number" min={15} step={15} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
          <div>
            <label className={labelCls}>{t.tables.basePay}</label>
            <input type="number" min={0} step={10000} value={basePay} onChange={(e) => setBasePay(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
          <div>
            <label className={labelCls}>{t.tables.bonus}</label>
            <input type="number" min={0} step={10000} value={bonus} onChange={(e) => setBonus(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
          <div>
            <label className={labelCls}>{t.tables.penalty}</label>
            <input type="number" min={0} step={10000} value={penalty} onChange={(e) => setPenalty(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.tables.notes}</label>
          <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer">
            {t.actions.cancel}
          </button>
          <button type="submit" disabled={saving} className="px-4 py-2 text-sm font-medium btn-brand disabled:opacity-60 rounded-lg transition-colors cursor-pointer">
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 6. Upload Assignment / Worksheet Modal */
export function UploadAssignmentModal({
  classes,
  lang,
  t,
  onClose,
  onSubmit,
}: {
  classes: ClassItem[];
  lang: Language;
  t: Translations;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [classId, setClassId] = useState(classes[0]?.id ? String(classes[0].id) : '');
  const [academicYear, setAcademicYear] = useState('2025-2026');
  const [subjectTag, setSubjectTag] = useState('');
  const [gradeTag, setGradeTag] = useState('');
  const [weekUnit, setWeekUnit] = useState('');
  const [version, setVersion] = useState('v1');
  const [lessonDate, setLessonDate] = useState(getTodayIso());
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', title || file.name);
      if (classId) fd.append('classId', classId);
      fd.append('academicYear', academicYear);
      fd.append('subjectTag', subjectTag);
      fd.append('gradeTag', gradeTag);
      fd.append('weekUnit', weekUnit);
      fd.append('version', version);
      fd.append('lessonDate', lessonDate);
      await onSubmit(fd);
      onClose();
    } finally {
      setUploading(false);
    }
  };

  return (
    <ModalFrame title={t.modals.uploadAssignment} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelCls}>{t.tables.materialTitle}</label>
          <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Phiếu bài tập Đại số Tuần 12 / Unit 6 Reading Sheet" className={inputCls} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{t.assignments.selectClass}</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className={inputCls}>
              <option value="">{t.assignments.allClasses}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.code} · {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.tables.lessonDate}</label>
            <DatePickerInput
              value={lessonDate}
              onChange={setLessonDate}
              lang={lang}
              todayLabel={t.actions.today}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className={labelCls}>{t.modals.academicYear}</label>
            <select value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className={inputCls}>
              <option value="2025-2026">2025-2026</option>
              <option value="2026-2027">2026-2027</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.assignments.subjectTag}</label>
            <input type="text" value={subjectTag} onChange={(e) => setSubjectTag(e.target.value)} placeholder="Toán / IELTS" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.assignments.gradeTag}</label>
            <input type="text" value={gradeTag} onChange={(e) => setGradeTag(e.target.value)} placeholder="Lớp 9 / B1" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.assignments.weekUnit}</label>
            <input type="text" value={weekUnit} onChange={(e) => setWeekUnit(e.target.value)} placeholder="Tuần 12" className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className={labelCls}>{t.assignments.version}</label>
            <select value={version} onChange={(e) => setVersion(e.target.value)} className={inputCls}>
              <option value="v1">v1</option>
              <option value="v2">v2</option>
              <option value="v3">v3</option>
              <option value="final">final</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>{t.tables.fileInfo}</label>
            <label className="flex items-center justify-between gap-2 px-3 py-2 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer">
              <span className="text-xs text-slate-700 truncate">
                {file ? file.name : t.assignments.dropFile}
              </span>
              <Upload className="w-4 h-4 text-brand shrink-0" />
              <input
                type="file"
                required
                accept=".docx,.doc,.pdf,.xlsx,.xls,.png,.jpg,.jpeg"
                onChange={(e) => {
                  const chosen = e.target.files?.[0] ?? null;
                  setFile(chosen);
                  if (chosen && !title) setTitle(chosen.name.replace(/\.[^/.]+$/, ''));
                }}
                className="sr-only"
              />
            </label>
          </div>
        </div>
        <p className="text-xs text-slate-500">{t.assignments.allowedHint}</p>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer">
            {t.actions.cancel}
          </button>
          <button type="submit" disabled={uploading || !file} className="px-4 py-2 text-sm font-medium btn-brand disabled:opacity-60 rounded-lg transition-colors cursor-pointer">
            {t.actions.uploadMaterial}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
