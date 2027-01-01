import { readSheet } from 'read-excel-file/browser';
import writeXlsxFile, { type Row as XlsxRow, type Sheet as XlsxSheet } from 'write-excel-file/browser';
import type { AttendanceRecord, AttendanceStatus, ClassItem, Language, Student } from '../types.ts';
import { formatIsoDate, getTodayIso, parseIsoDate } from './dateUtils.ts';

export interface ParsedAttendanceImportRow {
  rowNumber: number;
  studentCode: string;
  studentId: number | null;
  studentName: string;
  classCode: string;
  classId: number | null;
  className: string;
  sessionDate: string;
  attendanceStatus: AttendanceStatus;
  hwSubmitted: boolean;
  hwScore: number | null;
  testScore: number | null;
  notes: string;
  errors: string[];
}

export interface AttendanceImportPayloadItem {
  studentId: number;
  classId: number;
  sessionDate: string;
  attendanceStatus: AttendanceStatus;
  hwSubmitted: boolean;
  hwScore: number | null;
  testScore: number | null;
  notes: string;
}

export interface ParsedScoreImportRow {
  rowNumber: number;
  studentCode: string;
  studentId: number | null;
  studentName: string;
  classCode: string;
  classId: number | null;
  className: string;
  sessionDate: string;
  hwScore: number | null;
  testScore: number | null;
  notes: string;
  matchesExistingSession: boolean;
  errors: string[];
}

export interface ScoreImportPayloadItem {
  studentId: number;
  classId: number;
  sessionDate: string;
  hwScore: number | null;
  testScore: number | null;
  notes: string;
}

const SCORE_HEADERS = [
  'student_code',
  'student_name',
  'class_code',
  'session_date',
  'hw_score',
  'test_score',
  'notes',
] as const;

/** Neutralize spreadsheet formula triggers when exporting CSV cells */
export function sanitizeCsvCell(val: string | number | null | undefined): string {
  const raw = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function buildScoreTemplateRows(
  students: Student[],
  classes: ClassItem[],
  existingAttendance: AttendanceRecord[],
  selectedClassId: number | null,
  sessionDate: string,
) {
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const activeStudents = students.filter((s) => s.status !== 'left');
  const targetStudents = selectedClassId
    ? activeStudents.filter((s) => s.classId === selectedClassId)
    : activeStudents;
  const chosenClass = selectedClassId ? classMap.get(selectedClassId) : undefined;
  const targetDate = sessionDate || getTodayIso();

  const existingByStudentClass = new Map<string, AttendanceRecord>();
  for (const rec of existingAttendance) {
    if (rec.sessionDate !== targetDate) continue;
    const key = `${rec.studentId}:${rec.classId}`;
    const prev = existingByStudentClass.get(key);
    if (!prev || rec.id > prev.id) {
      existingByStudentClass.set(key, rec);
    }
  }

  if (targetStudents.length === 0) {
    return [
      {
        student_code: students[0]?.studentCode ?? 'ST-2601',
        student_name: students[0]?.fullName ?? 'Nguyen Minh Khoi',
        class_code: chosenClass?.code ?? classes[0]?.code ?? 'TOAN9-BTL01',
        session_date: targetDate,
        hw_score: null as number | null,
        test_score: null as number | null,
        notes: '',
      },
    ];
  }

  return targetStudents.map((stu) => {
    const cls = stu.classId ? classMap.get(stu.classId) : chosenClass;
    const existing = cls ? existingByStudentClass.get(`${stu.id}:${cls.id}`) : undefined;
    return {
      student_code: stu.studentCode,
      student_name: stu.fullName,
      class_code: cls?.code ?? chosenClass?.code ?? '',
      session_date: targetDate,
      hw_score: existing?.hwScore ?? null,
      test_score: existing?.testScore ?? null,
      notes: existing?.notes ?? '',
    };
  });
}

export function downloadScoreCsvTemplate(options: {
  students: Student[];
  classes: ClassItem[];
  existingAttendance?: AttendanceRecord[];
  classId: number | null;
  sessionDate: string;
}): void {
  const rows = buildScoreTemplateRows(
    options.students,
    options.classes,
    options.existingAttendance ?? [],
    options.classId,
    options.sessionDate,
  );
  const cls = options.classId ? options.classes.find((c) => c.id === options.classId) : undefined;
  const csvLines = [
    SCORE_HEADERS.join(','),
    ...rows.map((r) =>
      [
        r.student_code,
        r.student_name,
        r.class_code,
        r.session_date,
        r.hw_score ?? '',
        r.test_score ?? '',
        r.notes,
      ]
        .map(sanitizeCsvCell)
        .join(','),
    ),
  ];

  const csv = '\uFEFF' + csvLines.join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const suffix = cls ? `${cls.code}_${options.sessionDate}` : options.sessionDate;
  link.href = url;
  link.download = `suti-scores-template-${suffix}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function downloadScoreXlsxTemplate(options: {
  students: Student[];
  classes: ClassItem[];
  existingAttendance?: AttendanceRecord[];
  classId: number | null;
  sessionDate: string;
  lang: Language;
}): Promise<void> {
  const rows = buildScoreTemplateRows(
    options.students,
    options.classes,
    options.existingAttendance ?? [],
    options.classId,
    options.sessionDate,
  );
  const cls = options.classId ? options.classes.find((c) => c.id === options.classId) : undefined;
  const isVi = options.lang === 'vi';

  const headerStyle = {
    fontWeight: 'bold' as const,
    color: '#FFFFFF',
    backgroundColor: '#4B8A32',
  };

  const scoreSheetData: XlsxRow[] = [
    SCORE_HEADERS.map((h) => ({ value: h, type: String, ...headerStyle })),
    ...rows.map((r) => [
      { value: r.student_code, type: String },
      { value: r.student_name, type: String },
      { value: r.class_code, type: String },
      { value: r.session_date, type: String },
      { value: r.hw_score !== null ? r.hw_score : undefined, type: Number },
      { value: r.test_score !== null ? r.test_score : undefined, type: Number },
      { value: r.notes, type: String },
    ]),
  ];

  const guideHeaderStyle = {
    fontWeight: 'bold' as const,
    color: '#FFFFFF',
    backgroundColor: '#F27F12',
  };

  const guideSheetData: XlsxRow[] = [
    [
      { value: isVi ? 'Cột (Column)' : 'Column', type: String, ...guideHeaderStyle },
      { value: isVi ? 'Bắt buộc' : 'Required', type: String, ...guideHeaderStyle },
      { value: isVi ? 'Định dạng / Giá trị hợp lệ' : 'Accepted Values / Format', type: String, ...guideHeaderStyle },
      { value: isVi ? 'Ví dụ' : 'Example', type: String, ...guideHeaderStyle },
    ],
    [
      { value: 'student_code', type: String },
      { value: isVi ? 'Có' : 'Yes', type: String },
      { value: isVi ? 'Mã học sinh khớp hệ thống SuTi' : 'Must match an existing SuTi student code', type: String },
      { value: 'ST-2601', type: String },
    ],
    [
      { value: 'student_name', type: String },
      { value: isVi ? 'Không (tham khảo)' : 'No (reference)', type: String },
      { value: isVi ? 'Tên học sinh giúp giáo viên dễ đối chiếu' : 'Reference label for teachers; ignored during matching', type: String },
      { value: 'Nguyễn Minh Khôi', type: String },
    ],
    [
      { value: 'class_code', type: String },
      { value: isVi ? 'Có (hoặc tự lấy theo HS)' : 'Yes (or defaults to student class)', type: String },
      { value: isVi ? 'Mã lớp khớp hệ thống SuTi' : 'Must match an existing SuTi class code', type: String },
      { value: 'TOAN9-BTL01', type: String },
    ],
    [
      { value: 'session_date', type: String },
      { value: isVi ? 'Có' : 'Yes', type: String },
      { value: 'YYYY-MM-DD (or DD/MM/YYYY)', type: String },
      { value: options.sessionDate || getTodayIso(), type: String },
    ],
    [
      { value: 'hw_score', type: String },
      { value: isVi ? 'BTVN hoặc Kiểm tra' : 'HW or Test required', type: String },
      { value: isVi ? 'Điểm BTVN từ 0 đến 10 (để trống nếu không chấm)' : 'Homework score from 0 to 10 (leave blank if N/A)', type: String },
      { value: 8.5, type: Number },
    ],
    [
      { value: 'test_score', type: String },
      { value: isVi ? 'BTVN hoặc Kiểm tra' : 'HW or Test required', type: String },
      { value: isVi ? 'Điểm kiểm tra từ 0 đến 10 (để trống nếu không có bài test)' : 'Test score from 0 to 10 (leave blank if no test)', type: String },
      { value: 9, type: Number },
    ],
    [
      { value: 'notes', type: String },
      { value: isVi ? 'Không' : 'Optional', type: String },
      { value: isVi ? 'Nhận xét điểm số / bài làm (tối đa 500 ký tự)' : 'Grading notes (max 500 chars)', type: String },
      { value: isVi ? 'Tiến bộ phần Đại số' : 'Strong algebra work', type: String },
    ],
    [],
    [
      { value: isVi ? 'Lưu ý' : 'Note', type: String, ...headerStyle },
      {
        value: isVi
          ? 'Nhập điểm tự động ghép vào buổi điểm danh trùng ngày & lớp (không trừ lại buổi học).'
          : 'Imported scores automatically merge into the matching attendance session without double-deducting sessions.',
        type: String,
      },
      { value: '', type: String },
      { value: '', type: String },
    ],
    [],
    [
      { value: isVi ? 'Danh sách mã lớp hiện có' : 'Active Class Codes', type: String, ...headerStyle },
      { value: isVi ? 'Tên lớp' : 'Class Name', type: String, ...headerStyle },
      { value: isVi ? 'Lịch học' : 'Schedule', type: String, ...headerStyle },
      { value: '', type: String, ...headerStyle },
    ],
    ...options.classes.map((c) => [
      { value: c.code, type: String },
      { value: c.name, type: String },
      { value: c.scheduleInfo ?? '', type: String },
      { value: '', type: String },
    ]),
  ];

  const sheets: XlsxSheet<any>[] = [
    {
      sheet: 'Scores',
      data: scoreSheetData,
      columns: [
        { width: 15 },
        { width: 24 },
        { width: 16 },
        { width: 15 },
        { width: 13 },
        { width: 13 },
        { width: 34 },
      ],
    },
    {
      sheet: 'Instructions',
      data: guideSheetData,
      columns: [{ width: 22 }, { width: 26 }, { width: 48 }, { width: 24 }],
    },
  ];

  const suffix = cls ? `${cls.code}_${options.sessionDate}` : options.sessionDate;
  await writeXlsxFile(sheets).toFile(`suti-scores-template-${suffix}.xlsx`);
}

/** RFC-4180 compliant CSV parser handling quotes, commas inside quotes, CRLF & UTF-8 BOM */
function parseCsvText(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function normalizeHeaderKey(header: unknown): string {
  return String(header ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function normalizeDateCell(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return formatIsoDate(raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate());
  }
  const str = String(raw).trim();
  if (!str) return null;

  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(str);
  if (isoMatch) {
    const candidate = formatIsoDate(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3]),
    );
    return parseIsoDate(candidate) ? candidate : null;
  }

  const dmyMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(str);
  if (dmyMatch) {
    const candidate = formatIsoDate(
      Number(dmyMatch[3]),
      Number(dmyMatch[2]) - 1,
      Number(dmyMatch[1]),
    );
    return parseIsoDate(candidate) ? candidate : null;
  }

  return null;
}

function parseOptionalScore(raw: unknown): { value: number | null; valid: boolean } {
  if (raw === null || raw === undefined || String(raw).trim() === '') {
    return { value: null, valid: true };
  }
  const num = Number(String(raw).trim().replace(',', '.'));
  if (!Number.isFinite(num) || num < 0 || num > 10) {
    return { value: null, valid: false };
  }
  return { value: Math.round(num * 10) / 10, valid: true };
}

export async function parseScoreFile(
  file: File,
  students: Student[],
  classes: ClassItem[],
  existingAttendance: AttendanceRecord[],
  lang: Language,
): Promise<ParsedScoreImportRow[]> {
  const isVi = lang === 'vi';
  const ext = file.name.toLowerCase().split('.').pop() ?? '';
  let rawRows: unknown[][] = [];

  if (ext === 'xlsx') {
    const sheetRows = await readSheet(file);
    rawRows = sheetRows.filter((row) =>
      row.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== ''),
    );
  } else if (ext === 'csv') {
    const text = await file.text();
    rawRows = parseCsvText(text);
  } else {
    throw new Error(
      isVi ? 'Chỉ hỗ trợ tệp .xlsx hoặc .csv.' : 'Only .xlsx and .csv files are supported.',
    );
  }

  if (rawRows.length < 2) {
    throw new Error(
      isVi
        ? 'Tệp không có dữ liệu điểm (cần ít nhất 1 dòng tiêu đề và 1 dòng học sinh).'
        : 'The file has no score rows (requires a header row and at least one student row).',
    );
  }

  const headerRow = rawRows[0].map(normalizeHeaderKey);
  const findCol = (aliases: string[]): number => headerRow.findIndex((h) => aliases.includes(h));

  const idxStudentCode = findCol(['student_code', 'ma_hs', 'mahs', 'student_id', 'code']);
  const idxStudentName = findCol(['student_name', 'ho_ten', 'hoc_sinh', 'ten_hs', 'name']);
  const idxClassCode = findCol(['class_code', 'ma_lop', 'malop', 'class', 'lop']);
  const idxSessionDate = findCol(['session_date', 'ngay_hoc', 'date', 'ngay']);
  const idxHwScore = findCol(['hw_score', 'diem_btvn', 'homework_score', 'btvn']);
  const idxTestScore = findCol(['test_score', 'diem_kiem_tra', 'diem_test', 'test']);
  const idxNotes = findCol(['notes', 'note', 'ghi_chu', 'nhan_xet']);

  if (idxStudentCode === -1 || idxSessionDate === -1 || (idxHwScore === -1 && idxTestScore === -1)) {
    throw new Error(
      isVi
        ? 'Thiếu cột bắt buộc (student_code, session_date và hw_score hoặc test_score). Hãy tải đúng mẫu điểm SuTi.'
        : 'Missing required columns (student_code, session_date, and hw_score or test_score). Please use the SuTi score template.',
    );
  }

  const studentByCode = new Map(students.map((s) => [s.studentCode.trim().toUpperCase(), s]));
  const classByCode = new Map(classes.map((c) => [c.code.trim().toUpperCase(), c]));
  const classById = new Map(classes.map((c) => [c.id, c]));
  const existingKeys = new Set(
    existingAttendance.map((r) => `${r.studentId}:${r.classId}:${r.sessionDate}`),
  );

  const parsed: ParsedScoreImportRow[] = [];

  for (let i = 1; i < rawRows.length; i++) {
    const cells = rawRows[i];
    const rowNumber = i + 1;
    const errors: string[] = [];

    const studentCodeRaw = String(cells[idxStudentCode] ?? '').trim();
    const studentNameRaw = idxStudentName >= 0 ? String(cells[idxStudentName] ?? '').trim() : '';
    const classCodeRaw = idxClassCode >= 0 ? String(cells[idxClassCode] ?? '').trim() : '';
    const dateRaw = cells[idxSessionDate];
    const hwScoreRaw = idxHwScore >= 0 ? cells[idxHwScore] : null;
    const testScoreRaw = idxTestScore >= 0 ? cells[idxTestScore] : null;
    const notesRaw = idxNotes >= 0 ? String(cells[idxNotes] ?? '').trim().slice(0, 500) : '';

    // Skip rows where a student row from the template was left completely without scores
    const hwEmpty = hwScoreRaw === null || hwScoreRaw === undefined || String(hwScoreRaw).trim() === '';
    const testEmpty = testScoreRaw === null || testScoreRaw === undefined || String(testScoreRaw).trim() === '';

    const matchedStudent = studentByCode.get(studentCodeRaw.toUpperCase());
    if (!matchedStudent) {
      errors.push(
        isVi
          ? `Không tìm thấy mã HS "${studentCodeRaw || '(trống)'}"`
          : `Unknown student code "${studentCodeRaw || '(empty)'}"`,
      );
    }

    let matchedClass = classCodeRaw ? classByCode.get(classCodeRaw.toUpperCase()) : undefined;
    if (!matchedClass && !classCodeRaw && matchedStudent?.classId) {
      matchedClass = classById.get(matchedStudent.classId);
    }
    if (!matchedClass) {
      errors.push(
        isVi
          ? `Không tìm thấy mã lớp "${classCodeRaw || '(trống)'}"`
          : `Unknown class code "${classCodeRaw || '(empty)'}"`,
      );
    }

    const normalizedDate = normalizeDateCell(dateRaw);
    if (!normalizedDate) {
      errors.push(
        isVi
          ? `Ngày học không hợp lệ "${String(dateRaw ?? '')}"`
          : `Invalid session date "${String(dateRaw ?? '')}"`,
      );
    }

    const hwScoreParsed = parseOptionalScore(hwScoreRaw);
    if (!hwScoreParsed.valid) {
      errors.push(isVi ? 'Điểm BTVN phải từ 0 đến 10' : 'HW score must be between 0 and 10');
    }
    const testScoreParsed = parseOptionalScore(testScoreRaw);
    if (!testScoreParsed.valid) {
      errors.push(isVi ? 'Điểm kiểm tra phải từ 0 đến 10' : 'Test score must be between 0 and 10');
    }

    if (hwEmpty && testEmpty) {
      errors.push(
        isVi ? 'Cần điền ít nhất điểm BTVN hoặc điểm kiểm tra' : 'Enter at least a HW score or test score',
      );
    }

    const matchesExistingSession = Boolean(
      matchedStudent &&
        matchedClass &&
        normalizedDate &&
        existingKeys.has(`${matchedStudent.id}:${matchedClass.id}:${normalizedDate}`),
    );

    parsed.push({
      rowNumber,
      studentCode: matchedStudent?.studentCode ?? studentCodeRaw,
      studentId: matchedStudent?.id ?? null,
      studentName: matchedStudent?.fullName ?? (studentNameRaw || '—'),
      classCode: matchedClass?.code ?? classCodeRaw,
      classId: matchedClass?.id ?? null,
      className: matchedClass?.name ?? '—',
      sessionDate: normalizedDate ?? String(dateRaw ?? ''),
      hwScore: hwScoreParsed.value,
      testScore: testScoreParsed.value,
      notes: notesRaw,
      matchesExistingSession,
      errors,
    });
  }

  return parsed;
}

