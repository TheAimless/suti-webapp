import { readSheet } from 'read-excel-file/browser';
import writeXlsxFile, { type Row as XlsxRow, type Sheet as XlsxSheet } from 'write-excel-file/browser';
import type { AttendanceStatus, ClassItem, Language, Student } from '../types.ts';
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

const CSV_HEADERS = [
  'student_code',
  'student_name',
  'class_code',
  'session_date',
  'attendance_status',
  'hw_submitted',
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

function buildTemplateRows(
  students: Student[],
  classes: ClassItem[],
  selectedClassId: number | null,
  sessionDate: string,
) {
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const activeStudents = students.filter((s) => s.status !== 'left');

  const targetStudents = selectedClassId
    ? activeStudents.filter((s) => s.classId === selectedClassId)
    : activeStudents;

  const chosenClass = selectedClassId ? classMap.get(selectedClassId) : undefined;

  if (targetStudents.length === 0) {
    return [
      {
        student_code: students[0]?.studentCode ?? 'ST-2601',
        student_name: students[0]?.fullName ?? 'Nguyen Minh Khoi',
        class_code: chosenClass?.code ?? classes[0]?.code ?? 'TOAN9-TX01',
        session_date: sessionDate || getTodayIso(),
        attendance_status: 'present',
        hw_submitted: 'yes',
        hw_score: '9',
        test_score: '',
        notes: '',
      },
    ];
  }

  return targetStudents.map((stu) => {
    const cls = stu.classId ? classMap.get(stu.classId) : chosenClass;
    return {
      student_code: stu.studentCode,
      student_name: stu.fullName,
      class_code: cls?.code ?? chosenClass?.code ?? '',
      session_date: sessionDate || getTodayIso(),
      attendance_status: 'present',
      hw_submitted: 'yes',
      hw_score: '',
      test_score: '',
      notes: '',
    };
  });
}

export function downloadAttendanceCsvTemplate(options: {
  students: Student[];
  classes: ClassItem[];
  classId: number | null;
  sessionDate: string;
}): void {
  const rows = buildTemplateRows(
    options.students,
    options.classes,
    options.classId,
    options.sessionDate,
  );
  const cls = options.classId ? options.classes.find((c) => c.id === options.classId) : undefined;
  const csvLines = [
    CSV_HEADERS.join(','),
    ...rows.map((r) =>
      [
        r.student_code,
        r.student_name,
        r.class_code,
        r.session_date,
        r.attendance_status,
        r.hw_submitted,
        r.hw_score,
        r.test_score,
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
  link.download = `suti-attendance-template-${suffix}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function downloadAttendanceXlsxTemplate(options: {
  students: Student[];
  classes: ClassItem[];
  classId: number | null;
  sessionDate: string;
  lang: Language;
}): Promise<void> {
  const rows = buildTemplateRows(
    options.students,
    options.classes,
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

  const attendanceSheetData: XlsxRow[] = [
    CSV_HEADERS.map((h) => ({ value: h, type: String, ...headerStyle })),
    ...rows.map((r) => [
      { value: r.student_code, type: String },
      { value: r.student_name, type: String },
      { value: r.class_code, type: String },
      { value: r.session_date, type: String },
      { value: r.attendance_status, type: String },
      { value: r.hw_submitted, type: String },
      { value: r.hw_score ? Number(r.hw_score) : undefined, type: Number },
      { value: r.test_score ? Number(r.test_score) : undefined, type: Number },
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
      { value: 'TOAN9-TX01', type: String },
    ],
    [
      { value: 'session_date', type: String },
      { value: isVi ? 'Có' : 'Yes', type: String },
      { value: 'YYYY-MM-DD (or DD/MM/YYYY)', type: String },
      { value: options.sessionDate || getTodayIso(), type: String },
    ],
    [
      { value: 'attendance_status', type: String },
      { value: isVi ? 'Có' : 'Yes', type: String },
      { value: 'present | excused | unexcused (VI: có mặt | có phép | vắng)', type: String },
      { value: 'present', type: String },
    ],
    [
      { value: 'hw_submitted', type: String },
      { value: isVi ? 'Có' : 'Yes', type: String },
      { value: 'yes | no (or true/false, 1/0, đã nộp/thiếu)', type: String },
      { value: 'yes', type: String },
    ],
    [
      { value: 'hw_score', type: String },
      { value: isVi ? 'Không' : 'Optional', type: String },
      { value: '0 - 10 (e.g. 8.5)', type: String },
      { value: 8.5, type: Number },
    ],
    [
      { value: 'test_score', type: String },
      { value: isVi ? 'Không' : 'Optional', type: String },
      { value: '0 - 10 (leave blank if no test)', type: String },
      { value: 9, type: Number },
    ],
    [
      { value: 'notes', type: String },
      { value: isVi ? 'Không' : 'Optional', type: String },
      { value: isVi ? 'Nhận xét buổi học (tối đa 500 ký tự)' : 'Session notes (max 500 chars)', type: String },
      { value: isVi ? 'Hoàn thành tốt bài tập' : 'Great participation', type: String },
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
      sheet: 'Attendance',
      data: attendanceSheetData,
      columns: [
        { width: 15 },
        { width: 24 },
        { width: 16 },
        { width: 15 },
        { width: 20 },
        { width: 15 },
        { width: 12 },
        { width: 12 },
        { width: 32 },
      ],
    },
    {
      sheet: 'Instructions',
      data: guideSheetData,
      columns: [{ width: 22 }, { width: 24 }, { width: 46 }, { width: 24 }],
    },
  ];

  const suffix = cls ? `${cls.code}_${options.sessionDate}` : options.sessionDate;
  await writeXlsxFile(sheets).toFile(`suti-attendance-template-${suffix}.xlsx`);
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
    // read-excel-file constructs UTC dates for Excel date cells
    return formatIsoDate(raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate());
  }
  const str = String(raw).trim();
  if (!str) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(str);
  if (isoMatch) {
    const candidate = formatIsoDate(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3]),
    );
    return parseIsoDate(candidate) ? candidate : null;
  }

  // DD/MM/YYYY or DD-MM-YYYY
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

function normalizeAttendanceStatus(raw: unknown): AttendanceStatus | null {
  const norm = String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

  if (!norm || norm === 'present' || norm === 'p' || norm === 'co mat' || norm === 'di hoc' || norm === 'x') {
    return 'present';
  }
  if (norm === 'excused' || norm === 'e' || norm === 'nghi co phep' || norm === 'co phep' || norm === 'cp') {
    return 'excused';
  }
  if (norm === 'unexcused' || norm === 'u' || norm === 'absent' || norm === 'vang' || norm === 'vang khong phep' || norm === 'kp') {
    return 'unexcused';
  }
  return null;
}

function normalizeHwSubmitted(raw: unknown): boolean | null {
  if (typeof raw === 'boolean') return raw;
  const norm = String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

  if (!norm || norm === 'yes' || norm === 'y' || norm === 'true' || norm === '1' || norm === 'co' || norm === 'da nop' || norm === 'nop' || norm === 'ok') {
    return true;
  }
  if (norm === 'no' || norm === 'n' || norm === 'false' || norm === '0' || norm === 'khong' || norm === 'thieu' || norm === 'thieu btvn' || norm === 'chua nop' || norm === 'chua') {
    return false;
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

export async function parseAttendanceFile(
  file: File,
  students: Student[],
  classes: ClassItem[],
  lang: Language,
): Promise<ParsedAttendanceImportRow[]> {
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
      isVi
        ? 'Chỉ hỗ trợ tệp .xlsx hoặc .csv.'
        : 'Only .xlsx and .csv files are supported.',
    );
  }

  if (rawRows.length < 2) {
    throw new Error(
      isVi
        ? 'Tệp không có dữ liệu điểm danh (cần ít nhất 1 dòng tiêu đề và 1 dòng học sinh).'
        : 'The file has no attendance rows (requires a header row and at least one student row).',
    );
  }

  const headerRow = rawRows[0].map(normalizeHeaderKey);

  const findCol = (aliases: string[]): number =>
    headerRow.findIndex((h) => aliases.includes(h));

  const idxStudentCode = findCol(['student_code', 'ma_hs', 'mahs', 'student_id', 'code']);
  const idxStudentName = findCol(['student_name', 'ho_ten', 'hoc_sinh', 'ten_hs', 'name']);
  const idxClassCode = findCol(['class_code', 'ma_lop', 'malop', 'class', 'lop']);
  const idxSessionDate = findCol(['session_date', 'ngay_hoc', 'date', 'ngay']);
  const idxAttendance = findCol(['attendance_status', 'attendance', 'chuyen_can', 'diem_danh', 'trang_thai']);
  const idxHwSubmitted = findCol(['hw_submitted', 'homework', 'nop_btvn', 'btvn', 'hw']);
  const idxHwScore = findCol(['hw_score', 'diem_btvn', 'homework_score']);
  const idxTestScore = findCol(['test_score', 'diem_kiem_tra', 'diem_test', 'test']);
  const idxNotes = findCol(['notes', 'note', 'ghi_chu', 'nhan_xet']);

  if (idxStudentCode === -1 || idxSessionDate === -1) {
    throw new Error(
      isVi
        ? 'Thiếu cột bắt buộc (student_code và session_date). Hãy tải đúng tệp mẫu SuTi.'
        : 'Missing required columns (student_code and session_date). Please use the SuTi attendance template.',
    );
  }

  const studentByCode = new Map(students.map((s) => [s.studentCode.trim().toUpperCase(), s]));
  const classByCode = new Map(classes.map((c) => [c.code.trim().toUpperCase(), c]));
  const classById = new Map(classes.map((c) => [c.id, c]));

  const parsed: ParsedAttendanceImportRow[] = [];

  for (let i = 1; i < rawRows.length; i++) {
    const cells = rawRows[i];
    const rowNumber = i + 1;
    const errors: string[] = [];

    const studentCodeRaw = String(cells[idxStudentCode] ?? '').trim();
    const studentNameRaw = idxStudentName >= 0 ? String(cells[idxStudentName] ?? '').trim() : '';
    const classCodeRaw = idxClassCode >= 0 ? String(cells[idxClassCode] ?? '').trim() : '';
    const dateRaw = cells[idxSessionDate];
    const statusRaw = idxAttendance >= 0 ? cells[idxAttendance] : 'present';
    const hwRaw = idxHwSubmitted >= 0 ? cells[idxHwSubmitted] : 'yes';
    const hwScoreRaw = idxHwScore >= 0 ? cells[idxHwScore] : null;
    const testScoreRaw = idxTestScore >= 0 ? cells[idxTestScore] : null;
    const notesRaw = idxNotes >= 0 ? String(cells[idxNotes] ?? '').trim().slice(0, 500) : '';

    // Match student
    const matchedStudent = studentByCode.get(studentCodeRaw.toUpperCase());
    if (!matchedStudent) {
      errors.push(
        isVi
          ? `Không tìm thấy mã HS "${studentCodeRaw || '(trống)'}"`
          : `Unknown student code "${studentCodeRaw || '(empty)'}"`,
      );
    }

    // Match class (explicit class_code or fall back to student's enrolled class)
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

    // Date
    const normalizedDate = normalizeDateCell(dateRaw);
    if (!normalizedDate) {
      errors.push(
        isVi
          ? `Ngày học không hợp lệ "${String(dateRaw ?? '')}"`
          : `Invalid session date "${String(dateRaw ?? '')}"`,
      );
    }

    // Attendance status
    const attendanceStatus = normalizeAttendanceStatus(statusRaw);
    if (!attendanceStatus) {
      errors.push(
        isVi
          ? `Trạng thái chuyên cần không hợp lệ "${String(statusRaw ?? '')}"`
          : `Invalid attendance status "${String(statusRaw ?? '')}"`,
      );
    }

    // Homework boolean
    const hwSubmitted = normalizeHwSubmitted(hwRaw);
    if (hwSubmitted === null) {
      errors.push(
        isVi
          ? `Giá trị BTVN không hợp lệ "${String(hwRaw ?? '')}"`
          : `Invalid homework value "${String(hwRaw ?? '')}"`,
      );
    }

    // Scores
    const hwScoreParsed = parseOptionalScore(hwScoreRaw);
    if (!hwScoreParsed.valid) {
      errors.push(
        isVi
          ? `Điểm BTVN phải từ 0 đến 10`
          : `HW score must be between 0 and 10`,
      );
    }
    const testScoreParsed = parseOptionalScore(testScoreRaw);
    if (!testScoreParsed.valid) {
      errors.push(
        isVi
          ? `Điểm kiểm tra phải từ 0 đến 10`
          : `Test score must be between 0 and 10`,
      );
    }

    parsed.push({
      rowNumber,
      studentCode: matchedStudent?.studentCode ?? studentCodeRaw,
      studentId: matchedStudent?.id ?? null,
      studentName: matchedStudent?.fullName ?? (studentNameRaw || '—'),
      classCode: matchedClass?.code ?? classCodeRaw,
      classId: matchedClass?.id ?? null,
      className: matchedClass?.name ?? '—',
      sessionDate: normalizedDate ?? String(dateRaw ?? ''),
      attendanceStatus: attendanceStatus ?? 'present',
      hwSubmitted: hwSubmitted ?? true,
      hwScore: hwSubmitted === false ? 0 : hwScoreParsed.value,
      testScore: testScoreParsed.value,
      notes: notesRaw,
      errors,
    });
  }

  return parsed;
}
