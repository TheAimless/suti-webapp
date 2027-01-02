import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  assignments,
  attendanceHomework,
  branches,
  classes,
  students,
  taDutyLogs,
  timesheets,
  tuitionPayments,
  users,
} from './schema.ts';
import type { Division, HomeworkAlert, Role } from '../types.ts';

const DB_ERROR_MSG = 'Database operation failed. Please try again shortly.';

let seededOnce = false;

export async function ensureSeedData(): Promise<void> {
  if (seededOnce) return;
  try {
    const existingBranches = await db.select().from(branches);
    if (existingBranches.length > 0) {
      await ensureTaDutySeedData();
      seededOnce = true;
      return;
    }

    const insertedBranches = await db
      .insert(branches)
      .values([
        { code: 'HQ', name: 'Hội sở (Headquarters)', nameEn: 'Headquarters (HQ)' },
        { code: 'TX', name: 'CN Thanh Xuân', nameEn: 'Thanh Xuan Branch' },
        { code: 'BTL', name: 'CN Bắc Từ Liêm', nameEn: 'Bac Tu Liem Branch' },
      ])
      .onConflictDoNothing()
      .returning();

    const allBranches = insertedBranches.length
      ? insertedBranches
      : await db.select().from(branches);

    const branchByCode = new Map(allBranches.map((b) => [b.code, b.id]));
    const hqId = branchByCode.get('HQ')!;
    const txId = branchByCode.get('TX')!;
    const btlId = branchByCode.get('BTL')!;

    const existingUsers = await db.select().from(users);
    if (existingUsers.length === 0) {
      const insertedStaff = await db
        .insert(users)
        .values([
          {
            uid: 'seed_hq_mgr',
            fullName: 'Nguyễn Quỳnh Hương',
            email: 'hq.manager@suti.edu.vn',
            role: 'manager',
            branchId: hqId,
            startDate: '2023-08-01',
            baseSessionRate: 0,
          },
          {
            uid: 'seed_bm_tx',
            fullName: 'Trần Minh Đức',
            email: 'duc.tran@suti.edu.vn',
            role: 'branch_manager',
            branchId: txId,
            startDate: '2024-01-15',
            baseSessionRate: 0,
          },
          {
            uid: 'seed_asst_tx',
            fullName: 'Lê Thảo Vy',
            email: 'vy.le@suti.edu.vn',
            role: 'assistant',
            branchId: txId,
            startDate: '2024-06-01',
            baseSessionRate: 180000,
          },
          {
            uid: 'seed_teacher_math',
            fullName: 'Phạm Hoàng Nam',
            email: 'nam.pham@suti.edu.vn',
            role: 'teacher',
            branchId: txId,
            startDate: '2023-09-10',
            baseSessionRate: 450000,
          },
          {
            uid: 'seed_teacher_eng',
            fullName: 'Vũ Mai Linh',
            email: 'linh.vu@suti.edu.vn',
            role: 'teacher',
            branchId: btlId,
            startDate: '2024-02-20',
            baseSessionRate: 420000,
          },
          {
            uid: 'seed_ta_1on1',
            fullName: 'Đỗ Gia Huy',
            email: 'huy.do@suti.edu.vn',
            role: 'ta',
            branchId: txId,
            startDate: '2024-09-01',
            baseSessionRate: 220000,
          },
          {
            uid: 'seed_ta_btl',
            fullName: 'Ngô Khánh Chi',
            email: 'chi.ngo@suti.edu.vn',
            role: 'ta',
            branchId: btlId,
            startDate: '2025-01-10',
            baseSessionRate: 210000,
          },
        ])
        .onConflictDoNothing()
        .returning();

      const staffByEmail = new Map(insertedStaff.map((u) => [u.email, u.id]));
      const tMath = staffByEmail.get('nam.pham@suti.edu.vn') ?? null;
      const tEng = staffByEmail.get('linh.vu@suti.edu.vn') ?? null;
      const ta1 = staffByEmail.get('huy.do@suti.edu.vn') ?? null;
      const ta2 = staffByEmail.get('chi.ngo@suti.edu.vn') ?? null;
      const asstTx = staffByEmail.get('vy.le@suti.edu.vn') ?? null;

      const insertedClasses = await db
        .insert(classes)
        .values([
          {
            code: 'TOAN9-TX01',
            name: 'Toán 9 Luyện Thi Chuyên (TX)',
            academicYear: '2025-2026',
            division: 'math_science',
            branchId: txId,
            teacherId: tMath,
            taId: ta1,
            scheduleInfo: 'T3 & T6 • 18:00 - 19:30',
            feePerSession: 240000,
            openingDate: '2025-09-05',
            status: 'active',
          },
          {
            code: 'KHTN8-BTL01',
            name: 'Khoa học Tự nhiên 8 (BTL)',
            academicYear: '2025-2026',
            division: 'math_science',
            branchId: btlId,
            teacherId: tMath,
            taId: ta1,
            scheduleInfo: 'T4 & CN • 17:30 - 19:00',
            feePerSession: 220000,
            openingDate: '2025-09-12',
            status: 'active',
          },
          {
            code: 'ENG-ONL-02',
            name: 'IELTS Foundation Online B1',
            academicYear: '2025-2026',
            division: 'english_online',
            branchId: hqId,
            teacherId: tEng,
            taId: ta2,
            scheduleInfo: 'T2 & T5 • 19:30 - 21:00 (Zoom)',
            feePerSession: 260000,
            openingDate: '2025-10-01',
            status: 'active',
          },
          {
            code: 'ENG-OFF-TX01',
            name: 'Tiếng Anh Học Thuật Lớp 7 (TX)',
            academicYear: '2025-2026',
            division: 'english_offline',
            branchId: txId,
            teacherId: tEng,
            taId: ta2,
            scheduleInfo: 'T3 & T7 • 18:00 - 19:30',
            feePerSession: 250000,
            openingDate: '2025-09-08',
            status: 'active',
          },
          {
            code: '1ON1-BTL01',
            name: 'Tiếng Anh 1-1 Kèm Chuyên Sâu (BTL)',
            academicYear: '2025-2026',
            division: 'english_1on1',
            branchId: btlId,
            teacherId: tEng,
            taId: ta2,
            scheduleInfo: 'Linh hoạt • 2 buổi/tuần',
            feePerSession: 480000,
            openingDate: '2025-10-15',
            status: 'active',
          },
          {
            code: '1ON1-TX02',
            name: 'Tiếng Anh 1-1 Speaking & Writing (TX)',
            academicYear: '2025-2026',
            division: 'english_1on1',
            branchId: txId,
            teacherId: tEng,
            taId: ta1,
            scheduleInfo: 'T5 & CN • 15:00 - 16:30',
            feePerSession: 500000,
            openingDate: '2025-11-01',
            status: 'active',
          },
        ])
        .returning();

      const classByCode = new Map(insertedClasses.map((c) => [c.code, c.id]));
      const cToan9 = classByCode.get('TOAN9-TX01')!;
      const cKhtn8 = classByCode.get('KHTN8-BTL01')!;
      const cEngOnl = classByCode.get('ENG-ONL-02')!;
      const cEngOff = classByCode.get('ENG-OFF-TX01')!;
      const c1on1Btl = classByCode.get('1ON1-BTL01')!;
      const c1on1Tx = classByCode.get('1ON1-TX02')!;

      const insertedStudents = await db
        .insert(students)
        .values([
          {
            studentCode: 'ST-2601',
            fullName: 'Nguyễn Minh Khôi',
            birthYear: 2011,
            parentName: 'Nguyễn Văn Hùng',
            parentFb: 'fb.com/hung.nguyen.tx',
            parentPhone: '0912345601',
            parentEmail: 'hung.nv@gmail.com',
            academicYear: '2025-2026',
            classId: cToan9,
            branchId: txId,
            startDate: '2025-09-05',
            status: 'active',
            sessionsRemaining: 10,
            curriculumNotes: 'Mục tiêu thi chuyên Toán KHTN, mạnh phần Đại số.',
          },
          {
            studentCode: 'ST-2602',
            fullName: 'Trần Hà My',
            birthYear: 2011,
            parentName: 'Trần Thị Lan',
            parentFb: 'fb.com/lan.tran.82',
            parentPhone: '0912345602',
            parentEmail: 'lan.tt@gmail.com',
            academicYear: '2025-2026',
            classId: cToan9,
            branchId: txId,
            startDate: '2025-09-05',
            status: 'active',
            sessionsRemaining: 8,
            curriculumNotes: 'Cần bổ trợ hình học không gian và bài tập về nhà đều.',
          },
          {
            studentCode: 'ST-2603',
            fullName: 'Lê Bảo An',
            birthYear: 2012,
            parentName: 'Lê Quang Vinh',
            parentFb: 'fb.com/vinh.le.btl',
            parentPhone: '0987654303',
            parentEmail: 'vinh.lq@gmail.com',
            academicYear: '2025-2026',
            classId: cKhtn8,
            branchId: btlId,
            startDate: '2025-09-12',
            status: 'active',
            sessionsRemaining: 6,
            curriculumNotes: 'Học tốt Vật lý, hay quên nộp phiếu Hóa học.',
          },
          {
            studentCode: 'ST-2604',
            fullName: 'Phạm Gia Bảo',
            birthYear: 2010,
            parentName: 'Phạm Thu Hằng',
            parentFb: 'fb.com/hang.pham.hn',
            parentPhone: '0904112204',
            parentEmail: 'hang.pt@gmail.com',
            academicYear: '2025-2026',
            classId: cEngOnl,
            branchId: hqId,
            startDate: '2025-10-01',
            status: 'active',
            sessionsRemaining: 12,
            curriculumNotes: 'IELTS mục tiêu 6.5 vào hè 2026.',
          },
          {
            studentCode: 'ST-2605',
            fullName: 'Hoàng Phương Linh',
            birthYear: 2013,
            parentName: 'Hoàng Mạnh Cường',
            parentFb: 'fb.com/cuong.hoang.tx',
            parentPhone: '0936223305',
            parentEmail: 'cuong.hm@gmail.com',
            academicYear: '2025-2026',
            classId: cEngOff,
            branchId: txId,
            startDate: '2025-09-08',
            status: 'active',
            sessionsRemaining: 9,
            curriculumNotes: 'Phát âm tốt, tích cực tham gia thảo luận lớp.',
          },
          {
            studentCode: 'ST-2606',
            fullName: 'Đặng Tuấn Kiệt',
            birthYear: 2013,
            parentName: 'Đặng Thị Mai',
            parentFb: 'fb.com/mai.dang.tx',
            parentPhone: '0936223306',
            parentEmail: 'mai.dt@gmail.com',
            academicYear: '2025-2026',
            classId: cEngOff,
            branchId: txId,
            startDate: '2025-09-15',
            status: 'pending_leave',
            leaveDate: '2026-01-31',
            sessionsRemaining: 2,
            curriculumNotes: 'Phụ huynh xin bảo lưu sau tháng 1 do trùng lịch học đội tuyển.',
          },
          {
            studentCode: 'ST-2607',
            fullName: 'Vũ Khánh Ngân',
            birthYear: 2012,
            parentName: 'Vũ Thanh Sơn',
            parentFb: 'fb.com/son.vu.btl',
            parentPhone: '0978334407',
            parentEmail: 'son.vt@gmail.com',
            academicYear: '2025-2026',
            classId: c1on1Btl,
            branchId: btlId,
            startDate: '2025-10-15',
            status: 'active',
            sessionsRemaining: 2,
            curriculumNotes: 'Gói 1-1 12 buổi (sắp hết buổi, cần nhắc phụ huynh gia hạn).',
          },
          {
            studentCode: 'ST-2608',
            fullName: 'Bùi Đức Anh',
            birthYear: 2011,
            parentName: 'Bùi Ngọc Ánh',
            parentFb: 'fb.com/anh.bui.tx',
            parentPhone: '0978334408',
            parentEmail: 'anh.bn@gmail.com',
            academicYear: '2025-2026',
            classId: c1on1Tx,
            branchId: txId,
            startDate: '2025-11-01',
            status: 'active',
            sessionsRemaining: 14,
            curriculumNotes: 'Lộ trình IELTS Speaking 6.0 -> 7.0 cùng TA 1-1.',
          },
        ])
        .returning();

      const stuByCode = new Map(insertedStudents.map((s) => [s.studentCode, s.id]));
      const s1 = stuByCode.get('ST-2601')!;
      const s2 = stuByCode.get('ST-2602')!;
      const s3 = stuByCode.get('ST-2603')!;
      const s4 = stuByCode.get('ST-2604')!;
      const s5 = stuByCode.get('ST-2605')!;
      const s6 = stuByCode.get('ST-2606')!;
      const s7 = stuByCode.get('ST-2607')!;
      const s8 = stuByCode.get('ST-2608')!;

      await db.insert(tuitionPayments).values([
        {
          studentId: s1,
          classId: cToan9,
          feePerSession: 240000,
          sessionsCount: 16,
          discountPercent: 5,
          totalAmount: 3648000,
          status: 'paid',
          periodStart: '2026-10-01',
          paymentNotes: 'Chuyển khoản kỳ Thu 2026',
        },
        {
          studentId: s2,
          classId: cToan9,
          feePerSession: 240000,
          sessionsCount: 12,
          discountPercent: 0,
          totalAmount: 2880000,
          status: 'paid',
          periodStart: '2026-11-01',
          paymentNotes: 'Đóng đủ theo tháng',
        },
        {
          studentId: s3,
          classId: cKhtn8,
          feePerSession: 220000,
          sessionsCount: 12,
          discountPercent: 0,
          totalAmount: 2640000,
          status: 'overdue',
          periodStart: '2026-12-01',
          paymentNotes: 'Chờ phụ huynh xác nhận chuyển khoản',
        },
        {
          studentId: s4,
          classId: cEngOnl,
          feePerSession: 260000,
          sessionsCount: 16,
          discountPercent: 10,
          totalAmount: 3744000,
          status: 'paid',
          periodStart: '2026-11-01',
          paymentNotes: 'Ưu đãi học sinh cũ 10%',
        },
        {
          studentId: s5,
          classId: cEngOff,
          feePerSession: 250000,
          sessionsCount: 16,
          discountPercent: 0,
          totalAmount: 4000000,
          status: 'paid',
          periodStart: '2026-11-15',
          paymentNotes: 'Thu tiền mặt tại CN Thanh Xuân',
        },
        {
          studentId: s6,
          classId: cEngOff,
          feePerSession: 250000,
          sessionsCount: 8,
          discountPercent: 0,
          totalAmount: 2000000,
          status: 'pending',
          periodStart: '2026-12-01',
          paymentNotes: 'Đang đối chiếu số buổi bảo lưu',
        },
        {
          studentId: s7,
          classId: c1on1Btl,
          feePerSession: 480000,
          sessionsCount: 12,
          discountPercent: 5,
          totalAmount: 5472000,
          status: 'paid',
          periodStart: '2026-10-15',
          paymentNotes: 'Gói 1-1 12 buổi (tự động tính TA 1-1)',
        },
        {
          studentId: s8,
          classId: c1on1Tx,
          feePerSession: 500000,
          sessionsCount: 16,
          discountPercent: 0,
          totalAmount: 8000000,
          status: 'paid',
          periodStart: '2026-11-01',
          paymentNotes: 'Gói 1-1 16 buổi Thanh Xuân',
        },
      ]);

      // Seed attendance & homework records including 3 consecutive misses (ST-2602) and 2 consecutive misses (ST-2603, ST-2606)
      await db.insert(attendanceHomework).values([
        // ST-2601 (good student)
        { studentId: s1, classId: cToan9, sessionDate: '2026-12-11', attendanceStatus: 'present', hwSubmitted: true, hwScore: 9.5, testScore: 9.0, notes: 'Hoàn thành xuất sắc', recordedBy: tMath },
        { studentId: s1, classId: cToan9, sessionDate: '2026-12-15', attendanceStatus: 'present', hwSubmitted: true, hwScore: 9.0, testScore: null, notes: 'Tích cực phát biểu', recordedBy: tMath },
        { studentId: s1, classId: cToan9, sessionDate: '2026-12-18', attendanceStatus: 'present', hwSubmitted: true, hwScore: 9.2, testScore: 8.8, notes: 'Tốt', recordedBy: tMath },
        // ST-2602 (3 consecutive missing HW -> Critical Alert!)
        { studentId: s2, classId: cToan9, sessionDate: '2026-12-11', attendanceStatus: 'present', hwSubmitted: false, hwScore: 0, testScore: 6.5, notes: 'Quên vở bài tập', recordedBy: tMath },
        { studentId: s2, classId: cToan9, sessionDate: '2026-12-15', attendanceStatus: 'present', hwSubmitted: false, hwScore: 0, testScore: null, notes: 'Chưa hoàn thành phiếu đại số', recordedBy: tMath },
        { studentId: s2, classId: cToan9, sessionDate: '2026-12-18', attendanceStatus: 'present', hwSubmitted: false, hwScore: 0, testScore: 5.5, notes: 'Thiếu BTVN buổi thứ 3 liên tiếp', recordedBy: tMath },
        // ST-2603 (2 consecutive missing HW -> Warning Alert!)
        { studentId: s3, classId: cKhtn8, sessionDate: '2026-12-10', attendanceStatus: 'present', hwSubmitted: true, hwScore: 8.0, testScore: 7.5, notes: 'Ổn định', recordedBy: tMath },
        { studentId: s3, classId: cKhtn8, sessionDate: '2026-12-14', attendanceStatus: 'present', hwSubmitted: false, hwScore: 0, testScore: null, notes: 'Chưa làm phiếu Hóa', recordedBy: tMath },
        { studentId: s3, classId: cKhtn8, sessionDate: '2026-12-17', attendanceStatus: 'excused', hwSubmitted: false, hwScore: 0, testScore: null, notes: 'Nghỉ có phép, chưa gửi bài', recordedBy: tMath },
        // ST-2604 (online English)
        { studentId: s4, classId: cEngOnl, sessionDate: '2026-12-14', attendanceStatus: 'present', hwSubmitted: true, hwScore: 8.5, testScore: 7.5, notes: 'Listening tiến bộ rõ rệt', recordedBy: tEng },
        { studentId: s4, classId: cEngOnl, sessionDate: '2026-12-17', attendanceStatus: 'present', hwSubmitted: true, hwScore: 9.0, testScore: null, notes: 'Nộp bài viết đúng hạn', recordedBy: tEng },
        // ST-2606 (2 consecutive missing HW -> Warning Alert!)
        { studentId: s6, classId: cEngOff, sessionDate: '2026-12-12', attendanceStatus: 'unexcused', hwSubmitted: false, hwScore: 0, testScore: null, notes: 'Vắng không phép', recordedBy: tEng },
        { studentId: s6, classId: cEngOff, sessionDate: '2026-12-19', attendanceStatus: 'present', hwSubmitted: false, hwScore: 0, testScore: 6.0, notes: 'Chưa làm Reading Unit 6', recordedBy: tEng },
        // ST-2607 (1-on-1)
        { studentId: s7, classId: c1on1Btl, sessionDate: '2026-12-16', attendanceStatus: 'present', hwSubmitted: true, hwScore: 9.0, testScore: 8.5, notes: 'Hoàn thành tốt bài luyện nói', recordedBy: ta2 },
      ]);

      await db.insert(timesheets).values([
        {
          userId: tMath!,
          classId: cToan9,
          studentId: null,
          workDate: '2026-12-18',
          durationMinutes: 90,
          basePay: 450000,
          bonus: 50000,
          penalty: 0,
          approved: true,
          notes: 'Dạy Toán 9 + chấm đề thi thử',
        },
        {
          userId: tEng!,
          classId: cEngOnl,
          studentId: null,
          workDate: '2026-12-17',
          durationMinutes: 90,
          basePay: 420000,
          bonus: 0,
          penalty: 0,
          approved: true,
          notes: 'IELTS Online B1',
        },
        {
          userId: ta1!,
          classId: c1on1Tx,
          studentId: s8,
          workDate: '2026-12-19',
          durationMinutes: 90,
          basePay: 220000,
          bonus: 30000,
          penalty: 0,
          approved: false,
          notes: 'Kèm 1-1 Bùi Đức Anh (TA 1-1)',
        },
        {
          userId: ta2!,
          classId: c1on1Btl,
          studentId: s7,
          workDate: '2026-12-16',
          durationMinutes: 90,
          basePay: 210000,
          bonus: 0,
          penalty: 20000,
          approved: false,
          notes: 'Kèm 1-1 Vũ Khánh Ngân (nộp nhận xét trễ)',
        },
        {
          userId: asstTx!,
          classId: cToan9,
          studentId: null,
          workDate: '2026-12-18',
          durationMinutes: 180,
          basePay: 360000,
          bonus: 50000,
          penalty: 0,
          approved: false,
          notes: 'Trực điểm danh & gọi điện nhắc BTVN phụ huynh Thanh Xuân',
        },
      ]);
      await ensureTaDutySeedData();
    }

    seededOnce = true;
  } catch (error) {
    console.error('Database seed failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

async function ensureTaDutySeedData(): Promise<void> {
  try {
    const existingLogs = await db.select({ id: taDutyLogs.id }).from(taDutyLogs).limit(1);
    if (existingLogs.length > 0) return;

    const allStaff = await db.select().from(users);
    const allClasses = await db.select().from(classes);
    const tas = allStaff.filter((u) => u.role === 'ta');
    if (tas.length === 0) return;

    const assistantUser = allStaff.find((u) => u.role === 'assistant') ?? allStaff[0];
    const ta1 = tas[0];
    const ta2 = tas[1] ?? tas[0];
    const c1 = allClasses[0] ?? null;
    const c2 = allClasses[1] ?? c1;
    const c3 = allClasses[2] ?? c1;
    const c4 = allClasses[3] ?? c1;

    await db.insert(taDutyLogs).values([
      {
        taUserId: ta1.id,
        classId: c1?.id ?? null,
        branchId: c1?.branchId ?? ta1.branchId ?? null,
        dutyDate: '2026-12-11',
        shiftLabel: 'Ca tối (18:00 - 19:30)',
        dutyStatus: 'present',
        journalStatus: 'on_time',
        hwGradingStatus: 'on_time',
        notes: 'Up nhật ký trước 21:30, chấm đầy đủ BTVN.',
        recordedBy: assistantUser?.id ?? null,
      },
      {
        taUserId: ta1.id,
        classId: c1?.id ?? null,
        branchId: c1?.branchId ?? ta1.branchId ?? null,
        dutyDate: '2026-12-15',
        shiftLabel: 'Ca tối (18:00 - 19:30)',
        dutyStatus: 'present',
        journalStatus: 'late',
        hwGradingStatus: 'on_time',
        notes: 'Up nhật ký muộn 45 phút so với hạn.',
        recordedBy: assistantUser?.id ?? null,
      },
      {
        taUserId: ta2.id,
        classId: c2?.id ?? null,
        branchId: c2?.branchId ?? ta2.branchId ?? null,
        dutyDate: '2026-12-14',
        shiftLabel: 'Ca tối (19:30 - 21:00)',
        dutyStatus: 'present',
        journalStatus: 'on_time',
        hwGradingStatus: 'late',
        notes: 'Trả chấm BTVN trễ 1 ngày.',
        recordedBy: assistantUser?.id ?? null,
      },
      {
        taUserId: ta2.id,
        classId: c3?.id ?? null,
        branchId: c3?.branchId ?? ta2.branchId ?? null,
        dutyDate: '2026-12-16',
        shiftLabel: 'Ca chiều (17:00 - 18:30)',
        dutyStatus: 'late',
        journalStatus: 'late',
        hwGradingStatus: 'on_time',
        notes: 'Vào ca trực muộn 10 phút, up nhật ký muộn.',
        recordedBy: assistantUser?.id ?? null,
      },
      {
        taUserId: ta1.id,
        classId: c4?.id ?? null,
        branchId: c4?.branchId ?? ta1.branchId ?? null,
        dutyDate: '2026-12-19',
        shiftLabel: 'Ca chiều (15:00 - 16:30)',
        dutyStatus: 'present',
        journalStatus: 'on_time',
        hwGradingStatus: 'on_time',
        notes: 'Hoàn thành đúng hạn cả nhật ký và chấm BTVN.',
        recordedBy: assistantUser?.id ?? null,
      },
    ]);
  } catch (error) {
    console.error('TA duty logs seed skipped:', error);
  }
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    await ensureSeedData();
    const hqBranch = await db
      .select()
      .from(branches)
      .where(eq(branches.code, 'HQ'))
      .limit(1);

    const fallbackName = displayName?.trim() || email.split('@')[0] || 'SuTi Member';

    // Check if an account with the same email already exists (e.g., pre-registered staff)
    const existingByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingByEmail.length > 0 && existingByEmail[0].uid !== uid) {
      const updated = await db
        .update(users)
        .set({ uid, fullName: existingByEmail[0].fullName || fallbackName })
        .where(eq(users.id, existingByEmail[0].id))
        .returning();
      return updated[0];
    }

    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        fullName: fallbackName,
        role: 'manager',
        branchId: hqBranch[0]?.id ?? null,
        startDate: new Date().toISOString().slice(0, 10),
        baseSessionRate: 0,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

function computeHomeworkAlerts(
  allStudents: (typeof students.$inferSelect)[],
  allClasses: (typeof classes.$inferSelect)[],
  allBranches: (typeof branches.$inferSelect)[],
  allAttendance: (typeof attendanceHomework.$inferSelect)[],
): HomeworkAlert[] {
  const classMap = new Map(allClasses.map((c) => [c.id, c]));
  const branchMap = new Map(allBranches.map((b) => [b.id, b]));

  const recordsByStudent = new Map<number, (typeof attendanceHomework.$inferSelect)[]>();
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

    // Sort newest first by sessionDate then id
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

export async function getBootstrapData(
  currentUser: typeof users.$inferSelect,
) {
  try {
    await ensureSeedData();

    const [
      allBranches,
      allStaff,
      allClasses,
      allStudents,
      allPayments,
      allAttendance,
      allTimesheets,
      allAssignments,
      allTaDutyLogs,
    ] = await Promise.all([
      db.select().from(branches).orderBy(branches.id),
      db.select().from(users).orderBy(users.id),
      db.select().from(classes).orderBy(desc(classes.id)),
      db.select().from(students).orderBy(desc(students.id)),
      db.select().from(tuitionPayments).orderBy(desc(tuitionPayments.id)),
      db.select().from(attendanceHomework).orderBy(desc(attendanceHomework.sessionDate), desc(attendanceHomework.id)),
      db.select().from(timesheets).orderBy(desc(timesheets.workDate), desc(timesheets.id)),
      db.select().from(assignments).orderBy(desc(assignments.createdAt)),
      db.select().from(taDutyLogs).orderBy(desc(taDutyLogs.dutyDate), desc(taDutyLogs.id)),
    ]);

    // Enforce strict branch scoping on server for non-HQ branch managers
    const scopedBranchId =
      currentUser.role === 'branch_manager' && currentUser.branchId
        ? currentUser.branchId
        : null;

    const filteredClasses = scopedBranchId
      ? allClasses.filter((c) => c.branchId === scopedBranchId)
      : allClasses;
    const allowedClassIds = new Set(filteredClasses.map((c) => c.id));

    const filteredStudents = scopedBranchId
      ? allStudents.filter((s) => s.branchId === scopedBranchId)
      : allStudents;
    const allowedStudentIds = new Set(filteredStudents.map((s) => s.id));

    const filteredPayments = scopedBranchId
      ? allPayments.filter((p) => allowedStudentIds.has(p.studentId))
      : allPayments;

    const filteredAttendance = scopedBranchId
      ? allAttendance.filter((a) => allowedStudentIds.has(a.studentId))
      : allAttendance;

    const filteredTimesheets = scopedBranchId
      ? allTimesheets.filter((t) => {
          const staffMember = allStaff.find((u) => u.id === t.userId);
          return (t.classId && allowedClassIds.has(t.classId)) || staffMember?.branchId === scopedBranchId;
        })
      : allTimesheets;

    const filteredAssignments = scopedBranchId
      ? allAssignments.filter((a) => !a.classId || allowedClassIds.has(a.classId))
      : allAssignments;

    const filteredTaDutyLogs = scopedBranchId
      ? allTaDutyLogs.filter((log) => {
          const taMember = allStaff.find((u) => u.id === log.taUserId);
          return (
            log.branchId === scopedBranchId ||
            (log.classId && allowedClassIds.has(log.classId)) ||
            taMember?.branchId === scopedBranchId
          );
        })
      : allTaDutyLogs;

    const homeworkAlerts = computeHomeworkAlerts(
      filteredStudents,
      filteredClasses,
      allBranches,
      filteredAttendance,
    );

    return {
      currentUser: {
        ...currentUser,
        role: currentUser.role as Role,
      },
      branches: allBranches,
      staff: allStaff.map((s) => ({ ...s, role: s.role as Role })),
      classes: filteredClasses,
      students: filteredStudents,
      tuitionPayments: filteredPayments,
      attendance: filteredAttendance,
      timesheets: filteredTimesheets,
      assignments: filteredAssignments,
      homeworkAlerts,
      taDutyLogs: filteredTaDutyLogs,
    };
  } catch (error) {
    console.error('Failed to load bootstrap data:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createStudent(input: {
  studentCode: string;
  fullName: string;
  birthYear?: number | null;
  parentName?: string | null;
  parentFb?: string | null;
  parentPhone?: string | null;
  parentEmail?: string | null;
  academicYear?: string;
  classId?: number | null;
  branchId?: number | null;
  startDate?: string | null;
  status?: string;
  sessionsRemaining?: number;
  curriculumNotes?: string | null;
}) {
  try {
    const result = await db
      .insert(students)
      .values({
        studentCode: input.studentCode.trim(),
        fullName: input.fullName.trim(),
        birthYear: input.birthYear ?? null,
        parentName: input.parentName?.trim() || null,
        parentFb: input.parentFb?.trim() || null,
        parentPhone: input.parentPhone?.trim() || null,
        parentEmail: input.parentEmail?.trim() || null,
        academicYear: input.academicYear?.trim() || '2025-2026',
        classId: input.classId ?? null,
        branchId: input.branchId ?? null,
        startDate: input.startDate || new Date().toISOString().slice(0, 10),
        status: input.status || 'active',
        sessionsRemaining: Number.isFinite(input.sessionsRemaining) ? Number(input.sessionsRemaining) : 0,
        curriculumNotes: input.curriculumNotes?.trim() || null,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to create student:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function updateStudent(
  id: number,
  patch: Partial<{
    fullName: string;
    birthYear: number | null;
    parentName: string | null;
    parentFb: string | null;
    parentPhone: string | null;
    parentEmail: string | null;
    academicYear: string;
    classId: number | null;
    branchId: number | null;
    status: string;
    leaveDate: string | null;
    sessionsRemaining: number;
    curriculumNotes: string | null;
  }>,
) {
  try {
    const result = await db
      .update(students)
      .set(patch)
      .where(eq(students.id, id))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    console.error('Failed to update student:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function deleteStudent(id: number) {
  try {
    const result = await db.delete(students).where(eq(students.id, id)).returning();
    return result[0] ?? null;
  } catch (error) {
    console.error('Failed to delete student:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createClass(input: {
  code: string;
  name: string;
  academicYear: string;
  division: string;
  branchId?: number | null;
  teacherId?: number | null;
  taId?: number | null;
  scheduleInfo?: string | null;
  feePerSession?: number;
  openingDate?: string | null;
}) {
  try {
    const result = await db
      .insert(classes)
      .values({
        code: input.code.trim().toUpperCase(),
        name: input.name.trim(),
        academicYear: input.academicYear.trim() || '2025-2026',
        division: input.division,
        branchId: input.branchId ?? null,
        teacherId: input.teacherId ?? null,
        taId: input.taId ?? null,
        scheduleInfo: input.scheduleInfo?.trim() || null,
        feePerSession: Number(input.feePerSession || 250000),
        openingDate: input.openingDate || new Date().toISOString().slice(0, 10),
        status: 'active',
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to create class:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createTuitionPayment(input: {
  studentId: number;
  classId?: number | null;
  feePerSession: number;
  sessionsCount: number;
  discountPercent?: number;
  status?: string;
  periodStart?: string | null;
  paymentNotes?: string | null;
}) {
  try {
    const discount = Math.max(0, Math.min(100, Number(input.discountPercent || 0)));
    const gross = Number(input.feePerSession) * Number(input.sessionsCount);
    const totalAmount = Math.round(gross * (1 - discount / 100));

    const payment = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(tuitionPayments)
        .values({
          studentId: input.studentId,
          classId: input.classId ?? null,
          feePerSession: Math.round(Number(input.feePerSession)),
          sessionsCount: Math.round(Number(input.sessionsCount)),
          discountPercent: Math.round(discount),
          totalAmount,
          status: input.status || 'paid',
          periodStart: input.periodStart || new Date().toISOString().slice(0, 10),
          paymentNotes: input.paymentNotes?.trim() || null,
        })
        .returning();

      if ((input.status || 'paid') === 'paid') {
        await tx
          .update(students)
          .set({
            sessionsRemaining: sql`${students.sessionsRemaining} + ${Math.round(Number(input.sessionsCount))}`,
          })
          .where(eq(students.id, input.studentId));
      }
      return inserted[0];
    });

    return payment;
  } catch (error) {
    console.error('Failed to record tuition payment:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function updateTuitionPaymentStatus(id: number, status: string) {
  try {
    const existing = await db
      .select()
      .from(tuitionPayments)
      .where(eq(tuitionPayments.id, id))
      .limit(1);
    if (!existing.length) return null;

    const prevStatus = existing[0].status;
    const updated = await db.transaction(async (tx) => {
      const res = await tx
        .update(tuitionPayments)
        .set({ status })
        .where(eq(tuitionPayments.id, id))
        .returning();

      if (prevStatus !== 'paid' && status === 'paid') {
        await tx
          .update(students)
          .set({
            sessionsRemaining: sql`${students.sessionsRemaining} + ${existing[0].sessionsCount}`,
          })
          .where(eq(students.id, existing[0].studentId));
      }
      return res[0];
    });

    return updated;
  } catch (error) {
    console.error('Failed to update tuition payment status:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createAttendanceRecord(input: {
  studentId: number;
  classId: number;
  sessionDate: string;
  attendanceStatus: string;
  hwSubmitted: boolean;
  hwScore?: number | null;
  testScore?: number | null;
  notes?: string | null;
  recordedBy: number;
}) {
  try {
    const record = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(attendanceHomework)
        .values({
          studentId: input.studentId,
          classId: input.classId,
          sessionDate: input.sessionDate,
          attendanceStatus: input.attendanceStatus,
          hwSubmitted: Boolean(input.hwSubmitted),
          hwScore: input.hwScore ?? null,
          testScore: input.testScore ?? null,
          notes: input.notes?.trim() || null,
          recordedBy: input.recordedBy,
        })
        .returning();

      // Deduct 1 session if student attended or was unexcused absent
      if (input.attendanceStatus === 'present' || input.attendanceStatus === 'unexcused') {
        await tx
          .update(students)
          .set({
            sessionsRemaining: sql`GREATEST(${students.sessionsRemaining} - 1, 0)`,
          })
          .where(eq(students.id, input.studentId));
      }

      return inserted[0];
    });

    return record;
  } catch (error) {
    console.error('Failed to create attendance record:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createAttendanceRecordsBulk(
  items: Array<{
    studentId: number;
    classId: number;
    sessionDate: string;
    attendanceStatus: string;
    hwSubmitted: boolean;
    hwScore?: number | null;
    testScore?: number | null;
    notes?: string | null;
  }>,
  recordedBy: number,
  scopedBranchId: number | null,
) {
  try {
    const uniqueStudentIds = Array.from(new Set(items.map((i) => i.studentId)));
    const uniqueClassIds = Array.from(new Set(items.map((i) => i.classId)));

    const [foundStudents, foundClasses] = await Promise.all([
      db.select().from(students).where(inArray(students.id, uniqueStudentIds)),
      db.select().from(classes).where(inArray(classes.id, uniqueClassIds)),
    ]);

    const studentMap = new Map(foundStudents.map((s) => [s.id, s]));
    const classMap = new Map(foundClasses.map((c) => [c.id, c]));

    for (const item of items) {
      const stu = studentMap.get(item.studentId);
      const cls = classMap.get(item.classId);
      if (!stu || !cls) {
        const err = new Error('One or more student or class references do not exist.');
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }
      if (scopedBranchId !== null) {
        if (stu.branchId !== scopedBranchId || cls.branchId !== scopedBranchId) {
          const err = new Error('Forbidden: Cannot import attendance for another branch.');
          (err as Error & { statusCode?: number }).statusCode = 403;
          throw err;
        }
      }
    }

    const inserted = await db.transaction(async (tx) => {
      const rows = await tx
        .insert(attendanceHomework)
        .values(
          items.map((item) => ({
            studentId: item.studentId,
            classId: item.classId,
            sessionDate: item.sessionDate,
            attendanceStatus: item.attendanceStatus,
            hwSubmitted: Boolean(item.hwSubmitted),
            hwScore: item.hwScore ?? null,
            testScore: item.testScore ?? null,
            notes: item.notes?.trim().slice(0, 500) || null,
            recordedBy,
          })),
        )
        .returning();

      const deductByStudent = new Map<number, number>();
      for (const item of items) {
        if (item.attendanceStatus === 'present' || item.attendanceStatus === 'unexcused') {
          deductByStudent.set(item.studentId, (deductByStudent.get(item.studentId) ?? 0) + 1);
        }
      }

      for (const [stuId, deductCount] of deductByStudent.entries()) {
        await tx
          .update(students)
          .set({
            sessionsRemaining: sql`GREATEST(${students.sessionsRemaining} - ${deductCount}, 0)`,
          })
          .where(eq(students.id, stuId));
      }

      return rows;
    });

    return inserted;
  } catch (error) {
    if (error instanceof Error && 'statusCode' in error) {
      throw error;
    }
    console.error('Failed to bulk import attendance records:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

function isBillableAttendance(status: string): boolean {
  return status === 'present' || status === 'unexcused';
}

export async function upsertSessionAttendance(
  input: {
    classId: number;
    sessionDate: string;
    entries: Array<{
      studentId: number;
      attendanceStatus: string;
      hwSubmitted: boolean;
      notes?: string | null;
    }>;
  },
  recordedBy: number,
  scopedBranchId: number | null,
) {
  try {
    // Deduplicate entries by studentId (last entry wins)
    const entryByStudent = new Map<number, (typeof input.entries)[number]>();
    for (const entry of input.entries) {
      entryByStudent.set(entry.studentId, entry);
    }
    const dedupedEntries = Array.from(entryByStudent.values());
    const studentIds = dedupedEntries.map((e) => e.studentId);

    const [foundClasses, foundStudents] = await Promise.all([
      db.select().from(classes).where(eq(classes.id, input.classId)).limit(1),
      db.select().from(students).where(inArray(students.id, studentIds)),
    ]);

    const cls = foundClasses[0];
    if (!cls) {
      const err = new Error('Selected class does not exist.');
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }
    if (scopedBranchId !== null && cls.branchId !== scopedBranchId) {
      const err = new Error('Forbidden: Cannot submit attendance for another branch.');
      (err as Error & { statusCode?: number }).statusCode = 403;
      throw err;
    }

    const studentMap = new Map(foundStudents.map((s) => [s.id, s]));
    for (const entry of dedupedEntries) {
      const stu = studentMap.get(entry.studentId);
      if (!stu) {
        const err = new Error('One or more selected students do not exist.');
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }
      if (scopedBranchId !== null && stu.branchId !== scopedBranchId) {
        const err = new Error('Forbidden: Cannot submit attendance for a student in another branch.');
        (err as Error & { statusCode?: number }).statusCode = 403;
        throw err;
      }
    }

    const saved = await db.transaction(async (tx) => {
      const existingRows = await tx
        .select()
        .from(attendanceHomework)
        .where(
          and(
            eq(attendanceHomework.classId, input.classId),
            eq(attendanceHomework.sessionDate, input.sessionDate),
            inArray(attendanceHomework.studentId, studentIds),
          ),
        );

      const existingByStudent = new Map<number, typeof attendanceHomework.$inferSelect>();
      for (const row of existingRows) {
        const prev = existingByStudent.get(row.studentId);
        if (!prev || row.id > prev.id) {
          existingByStudent.set(row.studentId, row);
        }
      }

      const results: (typeof attendanceHomework.$inferSelect)[] = [];

      for (const entry of dedupedEntries) {
        const existing = existingByStudent.get(entry.studentId);
        const cleanNotes = entry.notes?.trim().slice(0, 500) || null;

        if (existing) {
          const wasBillable = isBillableAttendance(existing.attendanceStatus);
          const nowBillable = isBillableAttendance(entry.attendanceStatus);
          const delta = (wasBillable ? 1 : 0) - (nowBillable ? 1 : 0);

          const updated = await tx
            .update(attendanceHomework)
            .set({
              attendanceStatus: entry.attendanceStatus,
              hwSubmitted: Boolean(entry.hwSubmitted),
              notes: cleanNotes !== null ? cleanNotes : existing.notes,
              recordedBy,
            })
            .where(eq(attendanceHomework.id, existing.id))
            .returning();

          if (delta !== 0) {
            await tx
              .update(students)
              .set({
                sessionsRemaining: sql`GREATEST(${students.sessionsRemaining} + ${delta}, 0)`,
              })
              .where(eq(students.id, entry.studentId));
          }
          results.push(updated[0]);
        } else {
          const inserted = await tx
            .insert(attendanceHomework)
            .values({
              studentId: entry.studentId,
              classId: input.classId,
              sessionDate: input.sessionDate,
              attendanceStatus: entry.attendanceStatus,
              hwSubmitted: Boolean(entry.hwSubmitted),
              hwScore: null,
              testScore: null,
              notes: cleanNotes,
              recordedBy,
            })
            .returning();

          if (isBillableAttendance(entry.attendanceStatus)) {
            await tx
              .update(students)
              .set({
                sessionsRemaining: sql`GREATEST(${students.sessionsRemaining} - 1, 0)`,
              })
              .where(eq(students.id, entry.studentId));
          }
          results.push(inserted[0]);
        }
      }

      return results;
    });

    return saved;
  } catch (error) {
    if (error instanceof Error && 'statusCode' in error) {
      throw error;
    }
    console.error('Failed to upsert session attendance:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function importScoresBulk(
  items: Array<{
    studentId: number;
    classId: number;
    sessionDate: string;
    hwScore: number | null;
    testScore: number | null;
    notes?: string | null;
  }>,
  recordedBy: number,
  scopedBranchId: number | null,
) {
  try {
    const uniqueStudentIds = Array.from(new Set(items.map((i) => i.studentId)));
    const uniqueClassIds = Array.from(new Set(items.map((i) => i.classId)));
    const uniqueDates = Array.from(new Set(items.map((i) => i.sessionDate)));

    const [foundStudents, foundClasses] = await Promise.all([
      db.select().from(students).where(inArray(students.id, uniqueStudentIds)),
      db.select().from(classes).where(inArray(classes.id, uniqueClassIds)),
    ]);

    const studentMap = new Map(foundStudents.map((s) => [s.id, s]));
    const classMap = new Map(foundClasses.map((c) => [c.id, c]));

    for (const item of items) {
      const stu = studentMap.get(item.studentId);
      const cls = classMap.get(item.classId);
      if (!stu || !cls) {
        const err = new Error('One or more student or class references do not exist.');
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }
      if (scopedBranchId !== null) {
        if (stu.branchId !== scopedBranchId || cls.branchId !== scopedBranchId) {
          const err = new Error('Forbidden: Cannot import scores for another branch.');
          (err as Error & { statusCode?: number }).statusCode = 403;
          throw err;
        }
      }
    }

    const result = await db.transaction(async (tx) => {
      const existingRows = await tx
        .select()
        .from(attendanceHomework)
        .where(
          and(
            inArray(attendanceHomework.studentId, uniqueStudentIds),
            inArray(attendanceHomework.classId, uniqueClassIds),
            inArray(attendanceHomework.sessionDate, uniqueDates),
          ),
        );

      const existingMap = new Map<string, typeof attendanceHomework.$inferSelect>();
      for (const row of existingRows) {
        const key = `${row.studentId}:${row.classId}:${row.sessionDate}`;
        const prev = existingMap.get(key);
        if (!prev || row.id > prev.id) {
          existingMap.set(key, row);
        }
      }

      let updatedCount = 0;
      let createdCount = 0;

      for (const item of items) {
        const key = `${item.studentId}:${item.classId}:${item.sessionDate}`;
        const existing = existingMap.get(key);
        const cleanNotes = item.notes?.trim().slice(0, 500) || null;

        if (existing) {
          const updated = await tx
            .update(attendanceHomework)
            .set({
              hwScore: item.hwScore !== null ? item.hwScore : existing.hwScore,
              testScore: item.testScore !== null ? item.testScore : existing.testScore,
              notes: cleanNotes !== null ? cleanNotes : existing.notes,
            })
            .where(eq(attendanceHomework.id, existing.id))
            .returning();
          existingMap.set(key, updated[0]);
          updatedCount += 1;
        } else {
          const inserted = await tx
            .insert(attendanceHomework)
            .values({
              studentId: item.studentId,
              classId: item.classId,
              sessionDate: item.sessionDate,
              attendanceStatus: 'present',
              hwSubmitted: item.hwScore === null ? true : item.hwScore > 0,
              hwScore: item.hwScore,
              testScore: item.testScore,
              notes: cleanNotes,
              recordedBy,
            })
            .returning();
          existingMap.set(key, inserted[0]);
          createdCount += 1;
        }
      }

      return { updatedCount, createdCount, totalCount: updatedCount + createdCount };
    });

    return result;
  } catch (error) {
    if (error instanceof Error && 'statusCode' in error) {
      throw error;
    }
    console.error('Failed to import scores:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createTimesheet(input: {
  userId: number;
  classId?: number | null;
  studentId?: number | null;
  workDate: string;
  durationMinutes: number;
  basePay: number;
  bonus?: number;
  penalty?: number;
  notes?: string | null;
}) {
  try {
    const result = await db
      .insert(timesheets)
      .values({
        userId: input.userId,
        classId: input.classId ?? null,
        studentId: input.studentId ?? null,
        workDate: input.workDate,
        durationMinutes: Math.max(15, Math.round(Number(input.durationMinutes || 90))),
        basePay: Math.max(0, Math.round(Number(input.basePay || 0))),
        bonus: Math.max(0, Math.round(Number(input.bonus || 0))),
        penalty: Math.max(0, Math.round(Number(input.penalty || 0))),
        approved: false,
        notes: input.notes?.trim() || null,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to create timesheet:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function updateTimesheet(
  id: number,
  patch: Partial<{
    bonus: number;
    penalty: number;
    basePay: number;
    approved: boolean;
    notes: string | null;
  }>,
) {
  try {
    const cleanPatch: Record<string, unknown> = {};
    if (patch.bonus !== undefined) cleanPatch.bonus = Math.max(0, Math.round(Number(patch.bonus)));
    if (patch.penalty !== undefined) cleanPatch.penalty = Math.max(0, Math.round(Number(patch.penalty)));
    if (patch.basePay !== undefined) cleanPatch.basePay = Math.max(0, Math.round(Number(patch.basePay)));
    if (patch.approved !== undefined) cleanPatch.approved = Boolean(patch.approved);
    if (patch.notes !== undefined) cleanPatch.notes = patch.notes?.trim() || null;

    const result = await db
      .update(timesheets)
      .set(cleanPatch)
      .where(eq(timesheets.id, id))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    console.error('Failed to update timesheet:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createAssignment(input: {
  classId?: number | null;
  uploadedBy: number;
  title: string;
  academicYear?: string;
  subjectTag?: string | null;
  gradeTag?: string | null;
  weekUnit?: string | null;
  version?: string;
  lessonDate?: string | null;
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  fileSizeBytes: number;
}) {
  try {
    const result = await db
      .insert(assignments)
      .values({
        classId: input.classId ?? null,
        uploadedBy: input.uploadedBy,
        title: input.title.trim(),
        academicYear: input.academicYear?.trim() || '2025-2026',
        subjectTag: input.subjectTag?.trim() || null,
        gradeTag: input.gradeTag?.trim() || null,
        weekUnit: input.weekUnit?.trim() || null,
        version: input.version?.trim() || 'v1',
        lessonDate: input.lessonDate || new Date().toISOString().slice(0, 10),
        originalFilename: input.originalFilename,
        storedFilename: input.storedFilename,
        mimeType: input.mimeType,
        fileSizeBytes: input.fileSizeBytes,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to create assignment record:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getAssignmentById(id: number) {
  try {
    const result = await db
      .select()
      .from(assignments)
      .where(eq(assignments.id, id))
      .limit(1);
    return result[0] ?? null;
  } catch (error) {
    console.error('Failed to fetch assignment:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function deleteAssignment(id: number) {
  try {
    const result = await db
      .delete(assignments)
      .where(eq(assignments.id, id))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    console.error('Failed to delete assignment:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createTaDutyLog(input: {
  taUserId: number;
  classId?: number | null;
  branchId?: number | null;
  dutyDate: string;
  shiftLabel?: string;
  dutyStatus?: string;
  journalStatus?: string;
  hwGradingStatus?: string;
  notes?: string | null;
  recordedBy?: number | null;
}) {
  try {
    const result = await db
      .insert(taDutyLogs)
      .values({
        taUserId: input.taUserId,
        classId: input.classId ?? null,
        branchId: input.branchId ?? null,
        dutyDate: input.dutyDate.trim(),
        shiftLabel: input.shiftLabel?.trim() || 'Ca tối',
        dutyStatus: input.dutyStatus || 'present',
        journalStatus: input.journalStatus || 'on_time',
        hwGradingStatus: input.hwGradingStatus || 'on_time',
        notes: input.notes?.trim() || null,
        recordedBy: input.recordedBy ?? null,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to create TA duty log:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function updateTaDutyLog(
  id: number,
  patch: {
    dutyStatus?: string;
    journalStatus?: string;
    hwGradingStatus?: string;
    shiftLabel?: string;
    notes?: string | null;
  },
) {
  try {
    const updateFields: Record<string, unknown> = {};
    if (patch.dutyStatus !== undefined) updateFields.dutyStatus = patch.dutyStatus;
    if (patch.journalStatus !== undefined) updateFields.journalStatus = patch.journalStatus;
    if (patch.hwGradingStatus !== undefined) updateFields.hwGradingStatus = patch.hwGradingStatus;
    if (patch.shiftLabel !== undefined) updateFields.shiftLabel = patch.shiftLabel.trim();
    if (patch.notes !== undefined) updateFields.notes = patch.notes ? patch.notes.trim() : null;

    const result = await db
      .update(taDutyLogs)
      .set(updateFields)
      .where(eq(taDutyLogs.id, id))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    console.error('Failed to update TA duty log:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function deleteTaDutyLog(id: number) {
  try {
    const result = await db
      .delete(taDutyLogs)
      .where(eq(taDutyLogs.id, id))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    console.error('Failed to delete TA duty log:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await db.execute(sql`SELECT 1`);
    return true;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
}
