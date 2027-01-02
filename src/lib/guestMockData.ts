import type {
  AttendanceRecord,
  BootstrapPayload,
  Branch,
  ClassItem,
  Division,
  HomeworkAlert,
  Student,
  TaDutyLog,
} from '../types.ts';

export function recomputeGuestAlerts(
  allStudents: Student[],
  allClasses: ClassItem[],
  allBranches: Branch[],
  allAttendance: AttendanceRecord[],
): HomeworkAlert[] {
  const classMap = new Map(allClasses.map((c) => [c.id, c]));
  const branchMap = new Map(allBranches.map((b) => [b.id, b]));

  const recordsByStudent = new Map<number, AttendanceRecord[]>();
  for (const rec of allAttendance) {
    const list = recordsByStudent.get(rec.studentId) ?? [];
    list.push(rec);
    recordsByStudent.set(rec.studentId, list);
  }

  const alerts: HomeworkAlert[] = [];
  for (const stu of allStudents) {
    if (stu.status === 'left') continue;
    const recs = recordsByStudent.get(stu.id);
    if (!recs || recs.length === 0) continue;

    recs.sort((a, b) => {
      if (a.sessionDate !== b.sessionDate) return b.sessionDate.localeCompare(a.sessionDate);
      return b.id - a.id;
    });

    let consecutiveMissed = 0;
    for (const r of recs) {
      if (!r.hwSubmitted) {
        consecutiveMissed += 1;
      } else {
        break;
      }
    }

    if (consecutiveMissed >= 2) {
      const cls = stu.classId ? classMap.get(stu.classId) : undefined;
      const br = stu.branchId ? branchMap.get(stu.branchId) : undefined;
      alerts.push({
        studentId: stu.id,
        studentCode: stu.studentCode,
        studentName: stu.fullName,
        parentName: stu.parentName,
        parentPhone: stu.parentPhone,
        classId: stu.classId,
        className: cls?.name ?? '—',
        division: (cls?.division as Division) ?? null,
        branchId: stu.branchId,
        branchCode: br?.code ?? 'HQ',
        consecutiveMissed,
        lastSessionDate: recs[0].sessionDate,
        severity: consecutiveMissed >= 3 ? 'critical' : 'warning',
      });
    }
  }

  return alerts.sort((a, b) => b.consecutiveMissed - a.consecutiveMissed);
}

export function createInitialGuestData(): BootstrapPayload {
  const branches: Branch[] = [
    { id: 1, code: 'HQ', name: 'Hội sở (Headquarters)', nameEn: 'Headquarters (HQ)' },
    { id: 2, code: 'TX', name: 'CN Thanh Xuân', nameEn: 'Thanh Xuan Branch' },
    { id: 5, code: 'BTL', name: 'CN Bắc Từ Liêm', nameEn: 'Bac Tu Liem Branch' },
  ];

  const currentUser = {
    id: 1,
    uid: 'guest_local_user',
    fullName: 'Guest Manager (Demo)',
    email: 'guest@localhost.local',
    role: 'manager' as const,
    branchId: 1,
    startDate: '2025-09-01',
    baseSessionRate: 0,
  };

  const staff = [
    currentUser,
    { id: 2, uid: 'guest_bm_tx', fullName: 'Trần Minh Đức', email: 'duc.tran@suti.edu.vn', role: 'branch_manager' as const, branchId: 2, startDate: '2024-01-15', baseSessionRate: 0 },
    { id: 3, uid: 'guest_asst_tx', fullName: 'Lê Thảo Vy', email: 'vy.le@suti.edu.vn', role: 'assistant' as const, branchId: 2, startDate: '2024-06-01', baseSessionRate: 180000 },
    { id: 4, uid: 'guest_t_math', fullName: 'Phạm Hoàng Nam', email: 'nam.pham@suti.edu.vn', role: 'teacher' as const, branchId: 2, startDate: '2023-09-10', baseSessionRate: 450000 },
    { id: 5, uid: 'guest_t_eng', fullName: 'Vũ Mai Linh', email: 'linh.vu@suti.edu.vn', role: 'teacher' as const, branchId: 5, startDate: '2024-02-20', baseSessionRate: 420000 },
    { id: 6, uid: 'guest_ta_1', fullName: 'Đỗ Gia Huy', email: 'huy.do@suti.edu.vn', role: 'ta' as const, branchId: 2, startDate: '2024-09-01', baseSessionRate: 220000 },
    { id: 7, uid: 'guest_ta_2', fullName: 'Ngô Khánh Chi', email: 'chi.ngo@suti.edu.vn', role: 'ta' as const, branchId: 5, startDate: '2025-01-10', baseSessionRate: 210000 },
  ];

  const classes: ClassItem[] = [
    { id: 1, code: 'TOAN9-TX01', name: 'Toán 9 Luyện Thi Chuyên (TX)', academicYear: '2025-2026', division: 'math_science', branchId: 2, teacherId: 4, taId: 6, scheduleInfo: 'T3 & T6 • 18:00 - 19:30', feePerSession: 240000, openingDate: '2025-09-05', status: 'active' },
    { id: 2, code: 'KHTN8-BTL01', name: 'Khoa học Tự nhiên 8 (BTL)', academicYear: '2025-2026', division: 'math_science', branchId: 5, teacherId: 4, taId: 6, scheduleInfo: 'T4 & CN • 17:30 - 19:00', feePerSession: 220000, openingDate: '2025-09-12', status: 'active' },
    { id: 3, code: 'ENG-ONL-02', name: 'IELTS Foundation Online B1', academicYear: '2025-2026', division: 'english_online', branchId: 1, teacherId: 5, taId: 7, scheduleInfo: 'T2 & T5 • 19:30 - 21:00 (Zoom)', feePerSession: 260000, openingDate: '2025-10-01', status: 'active' },
    { id: 4, code: 'ENG-OFF-TX01', name: 'Tiếng Anh Học Thuật Lớp 7 (TX)', academicYear: '2025-2026', division: 'english_offline', branchId: 2, teacherId: 5, taId: 7, scheduleInfo: 'T3 & T7 • 18:00 - 19:30', feePerSession: 250000, openingDate: '2025-09-08', status: 'active' },
    { id: 5, code: '1ON1-BTL01', name: 'Tiếng Anh 1-1 Kèm Chuyên Sâu (BTL)', academicYear: '2025-2026', division: 'english_1on1', branchId: 5, teacherId: 5, taId: 7, scheduleInfo: 'Linh hoạt • 2 buổi/tuần', feePerSession: 480000, openingDate: '2025-10-15', status: 'active' },
    { id: 6, code: '1ON1-TX02', name: 'Tiếng Anh 1-1 Speaking & Writing (TX)', academicYear: '2025-2026', division: 'english_1on1', branchId: 2, teacherId: 5, taId: 6, scheduleInfo: 'T5 & CN • 15:00 - 16:30', feePerSession: 500000, openingDate: '2025-11-01', status: 'active' },
  ];

  const students: Student[] = [
    { id: 1, studentCode: 'ST-2601', fullName: 'Nguyễn Minh Khôi', birthYear: 2011, parentName: 'Nguyễn Văn Hùng', parentFb: 'fb.com/hung.nguyen.tx', parentPhone: '0912345601', parentEmail: 'hung.nv@gmail.com', academicYear: '2025-2026', classId: 1, branchId: 2, startDate: '2025-09-05', status: 'active', leaveDate: null, sessionsRemaining: 10, curriculumNotes: 'Mục tiêu thi chuyên Toán KHTN.' },
    { id: 2, studentCode: 'ST-2602', fullName: 'Trần Hà My', birthYear: 2011, parentName: 'Trần Thị Lan', parentFb: 'fb.com/lan.tran.82', parentPhone: '0912345602', parentEmail: 'lan.tt@gmail.com', academicYear: '2025-2026', classId: 1, branchId: 2, startDate: '2025-09-05', status: 'active', leaveDate: null, sessionsRemaining: 8, curriculumNotes: 'Cần bổ trợ hình học không gian.' },
    { id: 3, studentCode: 'ST-2603', fullName: 'Lê Bảo An', birthYear: 2012, parentName: 'Lê Quang Vinh', parentFb: 'fb.com/vinh.le.btl', parentPhone: '0987654303', parentEmail: 'vinh.lq@gmail.com', academicYear: '2025-2026', classId: 2, branchId: 5, startDate: '2025-09-12', status: 'active', leaveDate: null, sessionsRemaining: 6, curriculumNotes: 'Học tốt Vật lý, cần nhắc BTVN Hóa.' },
    { id: 4, studentCode: 'ST-2604', fullName: 'Phạm Gia Bảo', birthYear: 2010, parentName: 'Phạm Thu Hằng', parentFb: 'fb.com/hang.pham.hn', parentPhone: '0904112204', parentEmail: 'hang.pt@gmail.com', academicYear: '2025-2026', classId: 3, branchId: 1, startDate: '2025-10-01', status: 'active', leaveDate: null, sessionsRemaining: 12, curriculumNotes: 'IELTS mục tiêu 6.5.' },
    { id: 5, studentCode: 'ST-2605', fullName: 'Hoàng Phương Linh', birthYear: 2013, parentName: 'Hoàng Mạnh Cường', parentFb: 'fb.com/cuong.hoang.tx', parentPhone: '0936223305', parentEmail: 'cuong.hm@gmail.com', academicYear: '2025-2026', classId: 4, branchId: 2, startDate: '2025-09-08', status: 'active', leaveDate: null, sessionsRemaining: 9, curriculumNotes: 'Phát âm tốt, tích cực phát biểu.' },
    { id: 6, studentCode: 'ST-2606', fullName: 'Đặng Tuấn Kiệt', birthYear: 2013, parentName: 'Đặng Thị Mai', parentFb: 'fb.com/mai.dang.tx', parentPhone: '0936223306', parentEmail: 'mai.dt@gmail.com', academicYear: '2025-2026', classId: 4, branchId: 2, startDate: '2025-09-15', status: 'pending_leave', leaveDate: '2026-01-31', sessionsRemaining: 2, curriculumNotes: 'Xin bảo lưu sau tháng 1.' },
    { id: 7, studentCode: 'ST-2607', fullName: 'Vũ Khánh Ngân', birthYear: 2012, parentName: 'Vũ Thanh Sơn', parentFb: 'fb.com/son.vu.btl', parentPhone: '0978334407', parentEmail: 'son.vt@gmail.com', academicYear: '2025-2026', classId: 5, branchId: 5, startDate: '2025-10-15', status: 'active', leaveDate: null, sessionsRemaining: 2, curriculumNotes: 'Gói 1-1 sắp hết buổi, cần nhắc gia hạn.' },
    { id: 8, studentCode: 'ST-2608', fullName: 'Bùi Đức Anh', birthYear: 2011, parentName: 'Bùi Ngọc Ánh', parentFb: 'fb.com/anh.bui.tx', parentPhone: '0978334408', parentEmail: 'anh.bn@gmail.com', academicYear: '2025-2026', classId: 6, branchId: 2, startDate: '2025-11-01', status: 'active', leaveDate: null, sessionsRemaining: 14, curriculumNotes: 'Lộ trình Speaking 6.0 -> 7.0.' },
  ];

  const tuitionPayments = [
    { id: 1, studentId: 1, classId: 1, feePerSession: 240000, sessionsCount: 16, discountPercent: 5, totalAmount: 3648000, status: 'paid' as const, periodStart: '2026-10-01', paymentNotes: 'Chuyển khoản kỳ Thu 2026', paidAt: '2026-10-02T09:00:00Z' },
    { id: 2, studentId: 2, classId: 1, feePerSession: 240000, sessionsCount: 12, discountPercent: 0, totalAmount: 2880000, status: 'paid' as const, periodStart: '2026-11-01', paymentNotes: 'Đóng đủ theo tháng', paidAt: '2026-11-01T10:00:00Z' },
    { id: 3, studentId: 3, classId: 2, feePerSession: 220000, sessionsCount: 12, discountPercent: 0, totalAmount: 2640000, status: 'overdue' as const, periodStart: '2026-12-01', paymentNotes: 'Chờ phụ huynh xác nhận chuyển khoản', paidAt: '2026-12-01T10:00:00Z' },
    { id: 4, studentId: 4, classId: 3, feePerSession: 260000, sessionsCount: 16, discountPercent: 10, totalAmount: 3744000, status: 'paid' as const, periodStart: '2026-11-01', paymentNotes: 'Ưu đãi học sinh cũ 10%', paidAt: '2026-11-03T11:00:00Z' },
    { id: 5, studentId: 5, classId: 4, feePerSession: 250000, sessionsCount: 16, discountPercent: 0, totalAmount: 4000000, status: 'paid' as const, periodStart: '2026-11-15', paymentNotes: 'Thu tiền mặt tại CN Thanh Xuân', paidAt: '2026-11-15T14:00:00Z' },
    { id: 6, studentId: 6, classId: 4, feePerSession: 250000, sessionsCount: 8, discountPercent: 0, totalAmount: 2000000, status: 'pending' as const, periodStart: '2026-12-01', paymentNotes: 'Đang đối chiếu số buổi bảo lưu', paidAt: '2026-12-01T15:00:00Z' },
    { id: 7, studentId: 7, classId: 5, feePerSession: 480000, sessionsCount: 12, discountPercent: 5, totalAmount: 5472000, status: 'paid' as const, periodStart: '2026-10-15', paymentNotes: 'Gói 1-1 12 buổi', paidAt: '2026-10-15T08:30:00Z' },
    { id: 8, studentId: 8, classId: 6, feePerSession: 500000, sessionsCount: 16, discountPercent: 0, totalAmount: 8000000, status: 'paid' as const, periodStart: '2026-11-01', paymentNotes: 'Gói 1-1 16 buổi Thanh Xuân', paidAt: '2026-11-02T09:15:00Z' },
  ];

  const attendance: AttendanceRecord[] = [
    { id: 1, studentId: 1, classId: 1, sessionDate: '2026-12-11', attendanceStatus: 'present', hwSubmitted: true, hwScore: 9.5, testScore: 9.0, notes: 'Hoàn thành xuất sắc', recordedBy: 4 },
    { id: 2, studentId: 1, classId: 1, sessionDate: '2026-12-15', attendanceStatus: 'present', hwSubmitted: true, hwScore: 9.0, testScore: null, notes: 'Tích cực phát biểu', recordedBy: 4 },
    { id: 3, studentId: 1, classId: 1, sessionDate: '2026-12-18', attendanceStatus: 'present', hwSubmitted: true, hwScore: 9.2, testScore: 8.8, notes: 'Tốt', recordedBy: 4 },
    { id: 4, studentId: 2, classId: 1, sessionDate: '2026-12-11', attendanceStatus: 'present', hwSubmitted: false, hwScore: 0, testScore: 6.5, notes: 'Quên vở bài tập', recordedBy: 4 },
    { id: 5, studentId: 2, classId: 1, sessionDate: '2026-12-15', attendanceStatus: 'present', hwSubmitted: false, hwScore: 0, testScore: null, notes: 'Chưa hoàn thành phiếu đại số', recordedBy: 4 },
    { id: 6, studentId: 2, classId: 1, sessionDate: '2026-12-18', attendanceStatus: 'present', hwSubmitted: false, hwScore: 0, testScore: 5.5, notes: 'Thiếu BTVN buổi thứ 3 liên tiếp', recordedBy: 4 },
    { id: 7, studentId: 3, classId: 2, sessionDate: '2026-12-10', attendanceStatus: 'present', hwSubmitted: true, hwScore: 8.0, testScore: 7.5, notes: 'Ổn định', recordedBy: 4 },
    { id: 8, studentId: 3, classId: 2, sessionDate: '2026-12-14', attendanceStatus: 'present', hwSubmitted: false, hwScore: 0, testScore: null, notes: 'Chưa làm phiếu Hóa', recordedBy: 4 },
    { id: 9, studentId: 3, classId: 2, sessionDate: '2026-12-17', attendanceStatus: 'excused', hwSubmitted: false, hwScore: 0, testScore: null, notes: 'Nghỉ có phép, chưa gửi bài', recordedBy: 4 },
    { id: 10, studentId: 4, classId: 3, sessionDate: '2026-12-14', attendanceStatus: 'present', hwSubmitted: true, hwScore: 8.5, testScore: 7.5, notes: 'Listening tiến bộ rõ rệt', recordedBy: 5 },
    { id: 11, studentId: 4, classId: 3, sessionDate: '2026-12-17', attendanceStatus: 'present', hwSubmitted: true, hwScore: 9.0, testScore: null, notes: 'Nộp bài viết đúng hạn', recordedBy: 5 },
    { id: 12, studentId: 6, classId: 4, sessionDate: '2026-12-12', attendanceStatus: 'unexcused', hwSubmitted: false, hwScore: 0, testScore: null, notes: 'Vắng không phép', recordedBy: 5 },
    { id: 13, studentId: 6, classId: 4, sessionDate: '2026-12-19', attendanceStatus: 'present', hwSubmitted: false, hwScore: 0, testScore: 6.0, notes: 'Chưa làm Reading Unit 6', recordedBy: 5 },
    { id: 14, studentId: 7, classId: 5, sessionDate: '2026-12-16', attendanceStatus: 'present', hwSubmitted: true, hwScore: 9.0, testScore: 8.5, notes: 'Hoàn thành tốt bài luyện nói', recordedBy: 7 },
  ];

  const timesheets = [
    { id: 1, userId: 4, classId: 1, studentId: null, workDate: '2026-12-18', durationMinutes: 90, basePay: 450000, bonus: 50000, penalty: 0, approved: true, notes: 'Dạy Toán 9 + chấm đề thi thử' },
    { id: 2, userId: 5, classId: 3, studentId: null, workDate: '2026-12-17', durationMinutes: 90, basePay: 420000, bonus: 0, penalty: 0, approved: true, notes: 'IELTS Online B1' },
    { id: 3, userId: 6, classId: 6, studentId: 8, workDate: '2026-12-19', durationMinutes: 90, basePay: 220000, bonus: 30000, penalty: 0, approved: false, notes: 'Kèm 1-1 Bùi Đức Anh (TA 1-1)' },
    { id: 4, userId: 7, classId: 5, studentId: 7, workDate: '2026-12-16', durationMinutes: 90, basePay: 210000, bonus: 0, penalty: 20000, approved: false, notes: 'Kèm 1-1 Vũ Khánh Ngân (nộp nhận xét trễ)' },
    { id: 5, userId: 3, classId: 1, studentId: null, workDate: '2026-12-18', durationMinutes: 180, basePay: 360000, bonus: 50000, penalty: 0, approved: false, notes: 'Trực điểm danh & gọi điện nhắc BTVN phụ huynh Thanh Xuân' },
  ];

  const assignments = [
    {
      id: 1,
      classId: 1,
      uploadedBy: 4,
      title: 'Phiếu bài tập Hệ phương trình & Bất đẳng thức — Tuần 14',
      academicYear: '2025-2026',
      subjectTag: 'Toán học',
      gradeTag: 'Lớp 9',
      weekUnit: 'Tuần 14',
      version: 'v2',
      lessonDate: '2026-12-18',
      originalFilename: 'Toan9_Tuan14_HePhuongTrinh_v2.pdf',
      storedFilename: 'demo-toan9.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 248320,
      createdAt: '2026-12-17T08:00:00Z',
    },
    {
      id: 2,
      classId: 3,
      uploadedBy: 5,
      title: 'IELTS B1 — Unit 6 Academic Reading & Vocabulary Worksheet',
      academicYear: '2025-2026',
      subjectTag: 'IELTS',
      gradeTag: 'B1',
      weekUnit: 'Unit 6',
      version: 'v1',
      lessonDate: '2026-12-17',
      originalFilename: 'IELTS_B1_Unit6_Reading_Sheet.docx',
      storedFilename: 'demo-ielts.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      fileSizeBytes: 182400,
      createdAt: '2026-12-16T10:30:00Z',
    },
  ];

  const taDutyLogs: TaDutyLog[] = [
    {
      id: 1,
      taUserId: 6,
      classId: 1,
      branchId: 2,
      dutyDate: '2026-12-11',
      shiftLabel: 'Ca tối (18:00 - 19:30)',
      dutyStatus: 'present',
      journalStatus: 'on_time',
      hwGradingStatus: 'on_time',
      notes: 'Up nhật ký trước 21:30, chấm đầy đủ BTVN Toán 9.',
      recordedBy: 3,
    },
    {
      id: 2,
      taUserId: 6,
      classId: 1,
      branchId: 2,
      dutyDate: '2026-12-15',
      shiftLabel: 'Ca tối (18:00 - 19:30)',
      dutyStatus: 'present',
      journalStatus: 'late',
      hwGradingStatus: 'on_time',
      notes: 'Up nhật ký muộn 45 phút so với hạn.',
      recordedBy: 3,
    },
    {
      id: 3,
      taUserId: 6,
      classId: 6,
      branchId: 2,
      dutyDate: '2026-12-19',
      shiftLabel: 'Ca chiều (15:00 - 16:30)',
      dutyStatus: 'present',
      journalStatus: 'on_time',
      hwGradingStatus: 'on_time',
      notes: 'Trực kèm 1-1 Speaking & Writing đúng giờ.',
      recordedBy: 3,
    },
    {
      id: 4,
      taUserId: 7,
      classId: 3,
      branchId: 1,
      dutyDate: '2026-12-14',
      shiftLabel: 'Ca tối (19:30 - 21:00)',
      dutyStatus: 'present',
      journalStatus: 'on_time',
      hwGradingStatus: 'late',
      notes: 'Trả chấm BTVN IELTS Online trễ 1 ngày.',
      recordedBy: 3,
    },
    {
      id: 5,
      taUserId: 7,
      classId: 5,
      branchId: 5,
      dutyDate: '2026-12-16',
      shiftLabel: 'Ca chiều (17:00 - 18:30)',
      dutyStatus: 'late',
      journalStatus: 'late',
      hwGradingStatus: 'on_time',
      notes: 'Vào ca trực muộn 10 phút, up nhật ký muộn.',
      recordedBy: 3,
    },
    {
      id: 6,
      taUserId: 7,
      classId: 4,
      branchId: 2,
      dutyDate: '2026-12-19',
      shiftLabel: 'Ca tối (18:00 - 19:30)',
      dutyStatus: 'present',
      journalStatus: 'on_time',
      hwGradingStatus: 'on_time',
      notes: 'Hoàn thành đúng hạn cả nhật ký và chấm BTVN.',
      recordedBy: 3,
    },
  ];

  return {
    currentUser,
    branches,
    staff,
    classes,
    students,
    tuitionPayments,
    attendance,
    timesheets,
    assignments,
    homeworkAlerts: recomputeGuestAlerts(students, classes, branches, attendance),
    taDutyLogs,
  };
}
