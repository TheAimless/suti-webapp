import type { AttendanceStatus, Division, Language, PaymentStatus, Role, StudentStatus } from './types.ts';

export interface Translations {
  brand: string;
  brandSub: string;
  signInTitle: string;
  signInSubtitle: string;
  signInButton: string;
  guestButton: string;
  guestName: string;
  guestSubtitle: string;
  exitGuest: string;
  signOut: string;
  signingIn: string;
  themeSuti: string;
  themeClassic: string;
  roleLabel: string;
  roles: Record<Role, string>;
  divisions: Record<Division, string>;
  studentStatuses: Record<StudentStatus, string>;
  paymentStatuses: Record<PaymentStatus, string>;
  attendanceStatuses: Record<AttendanceStatus, string>;
  nav: {
    overview: string;
    students: string;
    classes: string;
    tuition: string;
    alerts: string;
    ta_ops: string;
    test_rankings: string;
    payroll: string;
    assignments: string;
  };
  filters: {
    allYears: string;
    allDivisions: string;
    allBranches: string;
    searchPlaceholder: string;
    branchLockedNote: string;
    assistant1on1Note: string;
    ta1on1Note: string;
  };
  kpi: {
    activeStudents: string;
    pendingLeaveSub: string;
    collectedRevenue: string;
    pendingOverdueSub: string;
    monthlyPayroll: string;
    unapprovedShiftsSub: string;
    operationalAlerts: string;
    lowSessionsSub: string;
  };
  charts: {
    financeTitle: string;
    financeSubtitle: string;
    tuitionLabel: string;
    payrollLabel: string;
    distributionTitle: string;
    distributionSubtitle: string;
    studentsUnit: string;
  };
  actions: {
    addStudent: string;
    addClass: string;
    recordPayment: string;
    logAttendance: string;
    submitScores: string;
    logTimesheet: string;
    uploadMaterial: string;
    exportCsv: string;
    importAttendance: string;
    downloadTemplate: string;
    today: string;
    clearDate: string;
    save: string;
    cancel: string;
    edit: string;
    delete: string;
    approve: string;
    approved: string;
    markPaid: string;
    download: string;
    refresh: string;
  };
  tables: {
    studentCode: string;
    studentName: string;
    parentContact: string;
    classDivision: string;
    branch: string;
    sessionsLeft: string;
    status: string;
    actions: string;
    classCode: string;
    className: string;
    teacherTa: string;
    schedule: string;
    feePerSession: string;
    enrolled: string;
    period: string;
    sessions: string;
    discount: string;
    totalAmount: string;
    notes: string;
    consecutiveMissed: string;
    lastSession: string;
    severity: string;
    sessionDate: string;
    attendance: string;
    hwSubmitted: string;
    scores: string;
    staffMember: string;
    workDate: string;
    duration: string;
    basePay: string;
    bonus: string;
    penalty: string;
    netPay: string;
    approval: string;
    materialTitle: string;
    tags: string;
    lessonDate: string;
    fileInfo: string;
  };
  tabs: {
    sessionCalendar: string;
    hwAlerts: string;
    renewal1on1: string;
    attendanceLog: string;
  };
  calendar: {
    allClasses: string;
    recordedSessions: string;
    scheduledClasses: string;
    missingHwMarker: string;
    loggedCount: string;
    noSessionsOnDay: string;
    logForDate: string;
    logThisClass: string;
    downloadClassSheet: string;
    scheduledNotLogged: string;
    studentsInClass: string;
    filterByDate: string;
    allDates: string;
  };
  rollCall: {
    title: string;
    subtitle: string;
    editingExisting: string;
    autoCheckedHint: string;
    checkAll: string;
    presentCol: string;
    hwCol: string;
    notesPlaceholder: string;
    noStudentsInClass: string;
    submitButton: string;
    submitting: string;
    presentCount: string;
    absentCount: string;
    missingHwCount: string;
    excusedToggle: string;
    unexcusedToggle: string;
  };
  importModal: {
    title: string;
    subtitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    prefillClass: string;
    allActiveStudents: string;
    prefillDate: string;
    downloadXlsx: string;
    downloadCsv: string;
    chooseFile: string;
    fileHint: string;
    previewTitle: string;
    validCount: string;
    errorCount: string;
    rowCol: string;
    statusCol: string;
    readyLabel: string;
    mergeExisting: string;
    createNew: string;
    importButton: string;
    importing: string;
    noValidRows: string;
  };
  alerts: {
    critical: string;
    warning: string;
    noAlerts: string;
    lowSessionTitle: string;
    noLowSessions: string;
    sessionsRemainingUnit: string;
    missedSessionsUnit: string;
    renewal1on1Title: string;
    renewal1on1Badge: string;
    renewal1on1Empty: string;
    renewal1on1KpiSub: string;
    renewalStatusCol: string;
    copyParentMsg: string;
  };
  assignments: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyDesc: string;
    allowedHint: string;
    dropFile: string;
    subjectTag: string;
    gradeTag: string;
    weekUnit: string;
    version: string;
    selectClass: string;
    allClasses: string;
  };
  taOps: {
    title: string;
    subtitle: string;
    addLog: string;
    monthFilter: string;
    allMonths: string;
    totalShiftsMonth: string;
    totalShiftsSub: string;
    journalSummary: string;
    hwGradingSummary: string;
    activeTasMonth: string;
    activeTasSub: string;
    monthlySummaryTitle: string;
    monthlySummarySub: string;
    detailLogTitle: string;
    taNameCol: string;
    monthlyTotalCol: string;
    journalCol: string;
    hwGradingCol: string;
    dutyDateCol: string;
    shiftCol: string;
    dutyAttendanceCol: string;
    classCol: string;
    present: string;
    lateArrival: string;
    absent: string;
    onTime: string;
    late: string;
    pending: string;
    shiftsUnit: string;
    noLogs: string;
    formTitle: string;
    selectTa: string;
    selectClassOptional: string;
    shiftPlaceholder: string;
    notesPlaceholder: string;
    saveLog: string;
    overviewCardTitle: string;
    viewAllLink: string;
  };
  testRankings: {
    title: string;
    subtitle: string;
    allTestDates: string;
    exportCsv: string;
    avgKpi: string;
    testsUnit: string;
    topStudentKpi: string;
    rankedCountKpi: string;
    rankedCountSub: string;
    highAchieversKpi: string;
    leaderboardTitle: string;
    resultsLogTitle: string;
    rankCol: string;
    testCountCol: string;
    latestScoreCol: string;
    bestScoreCol: string;
    avgScoreCol: string;
    hwAvgCol: string;
    tierCol: string;
    testScoreCol: string;
    hwScoreCol: string;
    tierExcellent: string;
    tierGood: string;
    tierAverage: string;
    tierNeedsWork: string;
    noTestResults: string;
    overviewCardTitle: string;
    viewAllLink: string;
  };
  modals: {
    newStudent: string;
    editStudent: string;
    newClass: string;
    newTuition: string;
    newAttendance: string;
    newTimesheet: string;
    uploadAssignment: string;
    birthYear: string;
    parentName: string;
    parentPhone: string;
    parentEmail: string;
    parentFb: string;
    academicYear: string;
    startDate: string;
    curriculumNotes: string;
    openingDate: string;
    teacher: string;
    ta: string;
    selectStudent: string;
    autoCalculatedTotal: string;
    hwYes: string;
    hwNo: string;
    hwScore: string;
    testScore: string;
    minutes: string;
  };
  toasts: {
    studentSaved: string;
    studentDeleted: string;
    classCreated: string;
    tuitionRecorded: string;
    tuitionMarkedPaid: string;
    attendanceSaved: string;
    timesheetSaved: string;
    timesheetUpdated: string;
    materialUploaded: string;
    materialDeleted: string;
    csvExported: string;
    templateDownloaded: string;
    attendanceImported: string;
    scoresImported: string;
    renewalMsgCopied: string;
    taDutySaved: string;
    taDutyUpdated: string;
    taDutyDeleted: string;
    rankingExported: string;
    errorPrefix: string;
  };
  empty: {
    noRecords: string;
    loading: string;
  };
}

export const translations: Record<Language, Translations> = {
  vi: {
    brand: 'SuTi Education',
    brandSub: 'Hệ thống Quản trị Nội bộ',
    signInTitle: 'Hệ thống Quản trị Nội bộ SuTi Education',
    signInSubtitle:
      'Đăng nhập bằng tài khoản Google để truy cập dữ liệu học sinh, lớp học, học phí, bảng công và kho tài liệu giảng dạy trên PostgreSQL.',
    signInButton: 'Đăng nhập bằng Google',
    guestButton: 'Dùng thử chế độ Khách (Dữ liệu mẫu)',
    guestName: 'Khách (Dữ liệu mẫu)',
    guestSubtitle: 'Chế độ thử nghiệm cục bộ',
    exitGuest: 'Thoát chế độ Khách',
    signOut: 'Đăng xuất',
    signingIn: 'Đang xác thực...',
    themeSuti: 'SuTi',
    themeClassic: 'Cổ điển',
    roleLabel: 'Vai trò hiển thị',
    roles: {
      manager: 'Quản lý (Hội sở)',
      branch_manager: 'Quản lý chi nhánh',
      assistant: 'Trợ lý',
      teacher: 'Giáo viên',
      ta: 'Trợ giảng (TA)',
    },
    divisions: {
      math_science: 'Toán & KHTN',
      english_online: 'Tiếng Anh Online',
      english_offline: 'Tiếng Anh Offline',
      english_1on1: 'Tiếng Anh 1-1',
    },
    studentStatuses: {
      active: 'Đang học',
      pending_leave: 'Chờ nghỉ / Bảo lưu',
      left: 'Đã nghỉ',
    },
    paymentStatuses: {
      paid: 'Đã đóng',
      pending: 'Chờ xác nhận',
      overdue: 'Quá hạn',
    },
    attendanceStatuses: {
      present: 'Có mặt',
      excused: 'Nghỉ có phép',
      unexcused: 'Vắng không phép',
    },
    nav: {
      overview: 'Tổng quan',
      students: 'Học sinh',
      classes: 'Lớp học',
      tuition: 'Học phí & Tài chính',
      alerts: 'Điểm danh & Cảnh báo',
      ta_ops: 'Trực TA & Nhật ký',
      test_rankings: 'Kết quả Test & Xếp hạng',
      payroll: 'Chấm công & Lương',
      assignments: 'Kho bài tập & Phiếu',
    },
    filters: {
      allYears: 'Tất cả năm học',
      allDivisions: 'Tất cả khối lớp',
      allBranches: 'Tất cả chi nhánh',
      searchPlaceholder: 'Tìm theo tên, mã HS, SĐT phụ huynh...',
      branchLockedNote: 'Phạm vi cố định theo chi nhánh quản lý',
      assistant1on1Note: 'Trợ lý: Học phí & Quỹ lương công chỉ áp dụng khối Tiếng Anh 1-1',
      ta1on1Note: 'Trợ giảng: Học phí & Quỹ lương công chỉ áp dụng khối Tiếng Anh 1-1',
    },
    kpi: {
      activeStudents: 'Học sinh đang học',
      pendingLeaveSub: 'chờ nghỉ / bảo lưu',
      collectedRevenue: 'Học phí đã thu',
      pendingOverdueSub: 'chưa thu / quá hạn',
      monthlyPayroll: 'Tổng quỹ lương công',
      unapprovedShiftsSub: 'phiếu công chờ duyệt',
      operationalAlerts: 'Cảnh báo thiếu BTVN',
      lowSessionsSub: 'HS sắp hết buổi (≤ 3)',
    },
    charts: {
      financeTitle: 'Học phí đã thu vs. Chi phí lương theo Khối lớp',
      financeSubtitle: 'Đơn vị: nghìn đồng (k VNĐ)',
      tuitionLabel: 'Học phí đã thu',
      payrollLabel: 'Quỹ lương công',
      distributionTitle: 'Phân bổ học sinh theo Khối lớp',
      distributionSubtitle: 'Số học sinh đang theo học trong phạm vi lọc',
      studentsUnit: 'học sinh',
    },
    actions: {
      addStudent: 'Thêm học sinh',
      addClass: 'Tạo lớp học',
      recordPayment: 'Ghi nhận học phí',
      logAttendance: 'Điểm danh lớp',
      submitScores: 'Nộp điểm (Excel / CSV)',
      logTimesheet: 'Thêm phiếu công',
      uploadMaterial: 'Tải lên tài liệu',
      exportCsv: 'Xuất CSV cảnh báo',
      importAttendance: 'Nộp điểm Excel / CSV',
      downloadTemplate: 'Tải mẫu điểm',
      today: 'Hôm nay',
      clearDate: 'Xóa ngày',
      save: 'Lưu thay đổi',
      cancel: 'Hủy',
      edit: 'Sửa',
      delete: 'Xóa',
      approve: 'Duyệt công',
      approved: 'Đã duyệt',
      markPaid: 'Xác nhận đã thu',
      download: 'Tải xuống',
      refresh: 'Làm mới',
    },
    tables: {
      studentCode: 'Mã HS',
      studentName: 'Học sinh',
      parentContact: 'Phụ huynh & Liên hệ',
      classDivision: 'Lớp & Khối',
      branch: 'Chi nhánh',
      sessionsLeft: 'Buổi còn lại',
      status: 'Trạng thái',
      actions: 'Thao tác',
      classCode: 'Mã lớp',
      className: 'Tên lớp & Khối',
      teacherTa: 'Giáo viên / TA',
      schedule: 'Lịch học',
      feePerSession: 'Học phí / buổi',
      enrolled: 'Sĩ số',
      period: 'Kỳ thu',
      sessions: 'Số buổi',
      discount: 'Ưu đãi',
      totalAmount: 'Thành tiền',
      notes: 'Ghi chú',
      consecutiveMissed: 'Thiếu liên tiếp',
      lastSession: 'Buổi gần nhất',
      severity: 'Mức cảnh báo',
      sessionDate: 'Ngày học',
      attendance: 'Chuyên cần',
      hwSubmitted: 'Nộp BTVN',
      scores: 'Điểm BTVN / Test',
      staffMember: 'Nhân sự',
      workDate: 'Ngày công',
      duration: 'Thời lượng',
      basePay: 'Lương cơ bản',
      bonus: 'Thưởng',
      penalty: 'Phạt',
      netPay: 'Thực lĩnh',
      approval: 'Phê duyệt',
      materialTitle: 'Tiêu đề tài liệu',
      tags: 'Phân loại (Môn / Khối / Tuần)',
      lessonDate: 'Ngày dạy',
      fileInfo: 'Tệp đính kèm',
    },
    tabs: {
      sessionCalendar: 'Lịch buổi học',
      hwAlerts: 'Cảnh báo thiếu BTVN liên tiếp',
      renewal1on1: 'Báo PH gia hạn 1-1 (≤ 3 buổi)',
      attendanceLog: 'Nhật ký điểm danh & Điểm số',
    },
    calendar: {
      allClasses: 'Tất cả lớp học',
      recordedSessions: 'Buổi đã điểm danh',
      scheduledClasses: 'Lịch học dự kiến',
      missingHwMarker: 'Có HS thiếu BTVN',
      loggedCount: 'lượt đã ghi nhận',
      noSessionsOnDay: 'Chưa có buổi điểm danh hoặc lịch học nào trong ngày này.',
      logForDate: 'Điểm danh ngày này',
      logThisClass: 'Điểm danh',
      downloadClassSheet: 'Mẫu điểm .xlsx',
      scheduledNotLogged: 'Lớp theo lịch chưa điểm danh',
      studentsInClass: 'học sinh',
      filterByDate: 'Lọc theo ngày',
      allDates: 'Tất cả ngày',
    },
    rollCall: {
      title: 'Điểm danh nhanh theo lớp',
      subtitle: 'Tất cả học sinh được tích sẵn Có mặt & Đã nộp BTVN — Trợ giảng chỉ cần bỏ tích học sinh vắng hoặc thiếu bài rồi xác nhận.',
      editingExisting: 'Đã có dữ liệu điểm danh ngày này — chỉnh sửa sẽ tự động cập nhật.',
      autoCheckedHint: 'Mặc định tích sẵn tất cả — chỉ bỏ tích các trường hợp vắng / thiếu BTVN.',
      checkAll: 'Tích lại tất cả',
      presentCol: 'Có mặt',
      hwCol: 'Nộp BTVN',
      notesPlaceholder: 'Ghi chú (vd: đi muộn, quên vở...)',
      noStudentsInClass: 'Lớp này chưa có học sinh đang theo học.',
      submitButton: 'Xác nhận điểm danh',
      submitting: 'Đang lưu điểm danh...',
      presentCount: 'Có mặt',
      absentCount: 'Vắng',
      missingHwCount: 'Thiếu BTVN',
      excusedToggle: 'Có phép',
      unexcusedToggle: 'Không phép',
    },
    importModal: {
      title: 'Nộp điểm BTVN & Kiểm tra (Excel / CSV)',
      subtitle: 'Tải tệp mẫu đã điền sẵn danh sách học sinh của lớp, nhập điểm BTVN & điểm kiểm tra trong Excel rồi tải lên để tự động cập nhật vào buổi học.',
      step1Title: 'Bước 1. Tải tệp mẫu nhập điểm',
      step1Desc: 'Chọn lớp và ngày học để xuất sẵn mã HS, mã lớp (và điểm hiện có nếu đã chấm).',
      step2Title: 'Bước 2. Tải lên tệp điểm đã điền (.xlsx hoặc .csv)',
      step2Desc: 'Điểm sẽ tự động ghép vào buổi điểm danh trùng ngày & lớp mà không ảnh hưởng trạng thái điểm danh.',
      prefillClass: 'Điền sẵn danh sách lớp',
      allActiveStudents: 'Tất cả học sinh đang học',
      prefillDate: 'Ngày học của bảng điểm',
      downloadXlsx: 'Tải mẫu điểm Excel (.xlsx)',
      downloadCsv: 'Tải mẫu điểm CSV (.csv)',
      chooseFile: 'Chọn tệp điểm .xlsx hoặc .csv để kiểm tra',
      fileHint: 'Hỗ trợ .xlsx, .csv — cột hw_score & test_score (thang điểm 0–10)',
      previewTitle: 'Xem trước bảng điểm',
      validCount: 'hợp lệ',
      errorCount: 'lỗi cần sửa',
      rowCol: 'Dòng',
      statusCol: 'Trạng thái',
      readyLabel: 'Hợp lệ',
      mergeExisting: 'Cập nhật buổi đã điểm danh',
      createNew: 'Tạo mới',
      importButton: 'Nộp bảng điểm',
      importing: 'Đang lưu bảng điểm...',
      noValidRows: 'Không có dòng điểm hợp lệ nào để lưu.',
    },
    alerts: {
      critical: 'Khẩn cấp (3+ buổi)',
      warning: 'Cảnh báo (2 buổi)',
      noAlerts: 'Không có học sinh nào thiếu BTVN từ 2 buổi liên tiếp trong phạm vi này.',
      lowSessionTitle: 'Học sinh sắp hết gói buổi học (≤ 3 buổi)',
      noLowSessions: 'Tất cả học sinh đang còn đủ số buổi học.',
      sessionsRemainingUnit: 'buổi còn lại',
      missedSessionsUnit: 'buổi liên tiếp',
      renewal1on1Title: 'Tiếng Anh 1-1: Còn ≤ 3 buổi — Báo phụ huynh gia hạn',
      renewal1on1Badge: 'Báo phụ huynh gia hạn',
      renewal1on1Empty: 'Không có học sinh Tiếng Anh 1-1 nào còn ≤ 3 buổi cần báo phụ huynh gia hạn.',
      renewal1on1KpiSub: 'HS 1-1 cần báo PH gia hạn',
      renewalStatusCol: 'Thông báo gia hạn',
      copyParentMsg: 'Sao chép tin báo PH',
    },
    assignments: {
      title: 'Kho Bài tập, Phiếu học tập & Giáo án',
      subtitle: 'Lưu trữ tập trung, gắn thẻ theo năm học, môn, khối và tuần để giáo viên và TA tra cứu lại dễ dàng.',
      searchPlaceholder: 'Tìm theo tiêu đề, môn học, khối lớp, tuần...',
      emptyTitle: 'Chưa có tài liệu nào được tải lên',
      emptyDesc: 'Tải lên phiếu bài tập (.docx, .pdf, .xlsx) hoặc đề kiểm tra định kỳ để lưu trữ cho lớp.',
      allowedHint: 'Hỗ trợ .docx, .doc, .pdf, .xlsx, .xls, .png, .jpg (tối đa 15 MB)',
      dropFile: 'Chọn tệp từ máy tính',
      subjectTag: 'Môn học',
      gradeTag: 'Khối lớp',
      weekUnit: 'Tuần / Chủ đề',
      version: 'Phiên bản',
      selectClass: 'Gắn với lớp học',
      allClasses: 'Tài liệu dùng chung',
    },
    taOps: {
      title: 'Điểm danh Ca trực Trợ giảng, Nhật ký & Chấm BTVN',
      subtitle: 'Theo dõi điểm danh ca trực trợ giảng, tổng số buổi trực trong tháng và tình trạng up nhật ký / chấm BTVN đúng hạn hay muộn.',
      addLog: 'Ghi nhận ca trực TA',
      monthFilter: 'Tháng thống kê',
      allMonths: 'Tất cả các tháng',
      totalShiftsMonth: 'Tổng buổi trực TA',
      totalShiftsSub: 'buổi đã đi trực (Có mặt + Muộn)',
      journalSummary: 'Up nhật ký lớp',
      hwGradingSummary: 'Chấm BTVN',
      activeTasMonth: 'Trợ giảng đi trực',
      activeTasSub: 'nhân sự TA có ca trực',
      monthlySummaryTitle: 'Tổng hợp số buổi trực trợ giảng trong tháng',
      monthlySummarySub: 'Tự động cộng tổng buổi trực, số lần up nhật ký và chấm BTVN đúng hạn / muộn theo từng trợ giảng.',
      detailLogTitle: 'Chi tiết điểm danh ca trực, Up nhật ký & Chấm BTVN',
      taNameCol: 'Trợ giảng',
      monthlyTotalCol: 'Tổng buổi trực tháng',
      journalCol: 'Up nhật ký',
      hwGradingCol: 'Chấm BTVN',
      dutyDateCol: 'Ngày trực',
      shiftCol: 'Ca trực',
      dutyAttendanceCol: 'Điểm danh ca trực',
      classCol: 'Lớp / Chi nhánh',
      present: 'Có mặt',
      lateArrival: 'Đến muộn',
      absent: 'Vắng ca',
      onTime: 'Đúng thời hạn',
      late: 'Muộn',
      pending: 'Chưa nộp',
      shiftsUnit: 'buổi',
      noLogs: 'Chưa có bản ghi điểm danh ca trực trợ giảng nào trong tháng này.',
      formTitle: 'Điểm danh ca trực trợ giảng & Đánh giá hạn nộp',
      selectTa: 'Chọn trợ giảng',
      selectClassOptional: 'Lớp học (tùy chọn)',
      shiftPlaceholder: 'VD: Ca tối (18:00 - 19:30)',
      notesPlaceholder: 'Ghi chú (lý do up nhật ký muộn, chấm BTVN muộn, nhận xét ca trực...)',
      saveLog: 'Lưu điểm danh ca trực',
      overviewCardTitle: 'Tổng hợp Trực TA, Up nhật ký & Chấm BTVN',
      viewAllLink: 'Mở bảng Trực TA →',
    },
    testRankings: {
      title: 'Kết quả Kiểm tra (Test) & Bảng Xếp hạng Học sinh',
      subtitle: 'Tổng hợp điểm bài kiểm tra theo lớp và kỳ thi, tự động tính điểm trung bình và xếp hạng học sinh.',
      allTestDates: 'Tất cả ngày test',
      exportCsv: 'Xuất CSV xếp hạng',
      avgKpi: 'Điểm Test trung bình',
      testsUnit: 'bài kiểm tra đã chấm',
      topStudentKpi: 'Điểm cao nhất (Top 1)',
      rankedCountKpi: 'Học sinh đã xếp hạng',
      rankedCountSub: 'có ít nhất 1 bài test',
      highAchieversKpi: 'Tỷ lệ đạt Giỏi (≥ 8.0)',
      leaderboardTitle: 'Bảng xếp hạng theo kết quả Test',
      resultsLogTitle: 'Chi tiết kết quả từng bài Test',
      rankCol: 'Hạng',
      testCountCol: 'Số bài Test',
      latestScoreCol: 'Test gần nhất',
      bestScoreCol: 'Cao nhất',
      avgScoreCol: 'Điểm Test TB',
      hwAvgCol: 'BTVN TB',
      tierCol: 'Xếp loại',
      testScoreCol: 'Điểm Test',
      hwScoreCol: 'Điểm BTVN',
      tierExcellent: 'Xuất sắc',
      tierGood: 'Giỏi',
      tierAverage: 'Khá',
      tierNeedsWork: 'Cần cải thiện',
      noTestResults: 'Chưa có kết quả bài kiểm tra nào trong phạm vi lọc hiện tại.',
      overviewCardTitle: 'Top Kết quả Test & Xếp hạng',
      viewAllLink: 'Xem bảng xếp hạng →',
    },
    modals: {
      newStudent: 'Thêm học sinh mới',
      editStudent: 'Cập nhật hồ sơ học sinh',
      newClass: 'Mở lớp học mới',
      newTuition: 'Ghi nhận đóng học phí',
      newAttendance: 'Ghi nhận điểm danh & BTVN',
      newTimesheet: 'Ghi nhận chấm công nhân sự / TA 1-1',
      uploadAssignment: 'Tải lên phiếu bài tập / giáo án',
      birthYear: 'Năm sinh',
      parentName: 'Họ tên phụ huynh',
      parentPhone: 'Số điện thoại',
      parentEmail: 'Email phụ huynh',
      parentFb: 'Link Facebook phụ huynh',
      academicYear: 'Năm học',
      startDate: 'Ngày nhập học',
      curriculumNotes: 'Ghi chú lộ trình học',
      openingDate: 'Ngày khai giảng',
      teacher: 'Giáo viên phụ trách',
      ta: 'Trợ giảng (TA)',
      selectStudent: 'Chọn học sinh',
      autoCalculatedTotal: 'Tổng tiền tự động tính',
      hwYes: 'Đã nộp BTVN',
      hwNo: 'Thiếu BTVN',
      hwScore: 'Điểm BTVN (0-10)',
      testScore: 'Điểm kiểm tra (0-10)',
      minutes: 'phút',
    },
    toasts: {
      studentSaved: 'Đã lưu thông tin học sinh vào PostgreSQL.',
      studentDeleted: 'Đã xóa hồ sơ học sinh.',
      classCreated: 'Đã tạo lớp học mới.',
      tuitionRecorded: 'Đã ghi nhận học phí và cập nhật số buổi học.',
      tuitionMarkedPaid: 'Đã xác nhận thanh toán học phí.',
      attendanceSaved: 'Đã lưu điểm danh & tình trạng BTVN.',
      timesheetSaved: 'Đã thêm phiếu chấm công mới.',
      timesheetUpdated: 'Đã cập nhật bảng công & thực lĩnh.',
      materialUploaded: 'Đã tải lên tài liệu vào kho lưu trữ.',
      materialDeleted: 'Đã xóa tài liệu khỏi hệ thống.',
      csvExported: 'Đã xuất file CSV báo cáo cảnh báo BTVN.',
      templateDownloaded: 'Đã tải xuống tệp mẫu bảng điểm.',
      attendanceImported: 'Đã lưu điểm danh cho toàn bộ lớp.',
      scoresImported: 'Đã cập nhật bảng điểm BTVN & kiểm tra.',
      renewalMsgCopied: 'Đã sao chép tin nhắn báo phụ huynh gia hạn.',
      taDutySaved: 'Đã ghi nhận điểm danh ca trực trợ giảng.',
      taDutyUpdated: 'Đã cập nhật trạng thái trực / nhật ký / chấm BTVN.',
      taDutyDeleted: 'Đã xóa bản ghi ca trực trợ giảng.',
      rankingExported: 'Đã xuất file CSV bảng xếp hạng kết quả Test.',
      errorPrefix: 'Lỗi: ',
    },
    empty: {
      noRecords: 'Không có dữ liệu phù hợp với bộ lọc hiện tại.',
      loading: 'Đang tải dữ liệu SuTi Education...',
    },
  },
  en: {
    brand: 'SuTi Education',
    brandSub: 'Internal Management System',
    signInTitle: 'SuTi Education Internal Management System',
    signInSubtitle:
      'Sign in with Google to access student records, class rosters, tuition packages, payroll timesheets, and teaching materials stored in PostgreSQL.',
    signInButton: 'Sign in with Google',
    guestButton: 'Continue as Guest (Demo Data)',
    guestName: 'Guest User (Demo)',
    guestSubtitle: 'Local demo dataset',
    exitGuest: 'Exit Guest Mode',
    signOut: 'Sign out',
    signingIn: 'Authenticating...',
    themeSuti: 'SuTi',
    themeClassic: 'Classic',
    roleLabel: 'Active Role View',
    roles: {
      manager: 'Manager (HQ)',
      branch_manager: 'Branch Manager',
      assistant: 'Assistant',
      teacher: 'Teacher',
      ta: 'Teaching Assistant (TA)',
    },
    divisions: {
      math_science: 'Math & Natural Sciences',
      english_online: 'Online English',
      english_offline: 'Offline English',
      english_1on1: '1-on-1 English',
    },
    studentStatuses: {
      active: 'Active',
      pending_leave: 'Pending Leave',
      left: 'Left',
    },
    paymentStatuses: {
      paid: 'Paid',
      pending: 'Pending',
      overdue: 'Overdue',
    },
    attendanceStatuses: {
      present: 'Present',
      excused: 'Excused',
      unexcused: 'Unexcused',
    },
    nav: {
      overview: 'Overview',
      students: 'Students',
      classes: 'Classes',
      tuition: 'Tuition & Finance',
      alerts: 'Attendance & Alerts',
      ta_ops: 'TA Duty & Logs',
      test_rankings: 'Test Results & Rankings',
      payroll: 'Timesheets & Payroll',
      assignments: 'Assignments & Files',
    },
    filters: {
      allYears: 'All Academic Years',
      allDivisions: 'All Divisions',
      allBranches: 'All Branches',
      searchPlaceholder: 'Search by name, code, parent phone...',
      branchLockedNote: 'Scoped to assigned branch',
      assistant1on1Note: 'Assistant scope: Tuition & Payroll limited to 1-on-1 English only',
      ta1on1Note: 'TA scope: Tuition & Payroll limited to 1-on-1 English only',
    },
    kpi: {
      activeStudents: 'Active Students',
      pendingLeaveSub: 'pending leave',
      collectedRevenue: 'Collected Tuition',
      pendingOverdueSub: 'pending / overdue',
      monthlyPayroll: 'Total Payroll',
      unapprovedShiftsSub: 'shifts pending approval',
      operationalAlerts: 'Missing HW Alerts',
      lowSessionsSub: 'students with ≤ 3 sessions',
    },
    charts: {
      financeTitle: 'Collected Tuition vs. Payroll by Division',
      financeSubtitle: 'Unit: thousand VND (k VND)',
      tuitionLabel: 'Collected Tuition',
      payrollLabel: 'Payroll Expense',
      distributionTitle: 'Active Students by Class Division',
      distributionSubtitle: 'Currently enrolled within active filters',
      studentsUnit: 'students',
    },
    actions: {
      addStudent: 'Add Student',
      addClass: 'Create Class',
      recordPayment: 'Record Tuition',
      logAttendance: 'Take Attendance',
      submitScores: 'Submit Scores (Excel)',
      logTimesheet: 'Log Timesheet',
      uploadMaterial: 'Upload Material',
      exportCsv: 'Export Alerts CSV',
      importAttendance: 'Submit Scores (Excel)',
      downloadTemplate: 'Score Template',
      today: 'Today',
      clearDate: 'Clear',
      save: 'Save Changes',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
      approve: 'Approve',
      approved: 'Approved',
      markPaid: 'Mark Paid',
      download: 'Download',
      refresh: 'Refresh',
    },
    tables: {
      studentCode: 'Code',
      studentName: 'Student',
      parentContact: 'Parent & Contact',
      classDivision: 'Class & Division',
      branch: 'Branch',
      sessionsLeft: 'Sessions Left',
      status: 'Status',
      actions: 'Actions',
      classCode: 'Class Code',
      className: 'Class & Division',
      teacherTa: 'Teacher / TA',
      schedule: 'Schedule',
      feePerSession: 'Fee / Session',
      enrolled: 'Enrolled',
      period: 'Period',
      sessions: 'Sessions',
      discount: 'Discount',
      totalAmount: 'Total Amount',
      notes: 'Notes',
      consecutiveMissed: 'Consecutive Missed',
      lastSession: 'Last Session',
      severity: 'Severity',
      sessionDate: 'Session Date',
      attendance: 'Attendance',
      hwSubmitted: 'Homework',
      scores: 'HW / Test Score',
      staffMember: 'Staff Member',
      workDate: 'Date',
      duration: 'Duration',
      basePay: 'Base Pay',
      bonus: 'Bonus',
      penalty: 'Penalty',
      netPay: 'Net Pay',
      approval: 'Approval',
      materialTitle: 'Material Title',
      tags: 'Tags (Subject / Grade / Unit)',
      lessonDate: 'Lesson Date',
      fileInfo: 'Attachment',
    },
    tabs: {
      sessionCalendar: 'Session Calendar',
      hwAlerts: 'Consecutive Missing Homework Alerts',
      renewal1on1: '1-on-1 Renewal Reminders (≤ 3)',
      attendanceLog: 'Attendance & Score Log',
    },
    calendar: {
      allClasses: 'All Classes',
      recordedSessions: 'Logged Sessions',
      scheduledClasses: 'Scheduled Classes',
      missingHwMarker: 'Missing HW flagged',
      loggedCount: 'records logged',
      noSessionsOnDay: 'No attendance records or scheduled classes on this date.',
      logForDate: 'Take Attendance',
      logThisClass: 'Roll Call',
      downloadClassSheet: 'Scores .xlsx',
      scheduledNotLogged: 'Scheduled Classes Not Yet Logged',
      studentsInClass: 'students',
      filterByDate: 'Filter by Date',
      allDates: 'All Dates',
    },
    rollCall: {
      title: 'Quick Class Attendance Roll Call',
      subtitle: 'All enrolled students start checked as Present & HW Submitted — simply untick exceptions and submit.',
      editingExisting: 'Existing attendance loaded for this date — submitting updates the session cleanly.',
      autoCheckedHint: 'Everyone is pre-checked by default — only untick absent or missing-HW students.',
      checkAll: 'Reset All Checked',
      presentCol: 'Present',
      hwCol: 'HW Done',
      notesPlaceholder: 'Optional note (e.g. arrived late...)',
      noStudentsInClass: 'No active students are enrolled in this class yet.',
      submitButton: 'Submit Attendance',
      submitting: 'Saving attendance...',
      presentCount: 'Present',
      absentCount: 'Absent',
      missingHwCount: 'Missing HW',
      excusedToggle: 'Excused',
      unexcusedToggle: 'Unexcused',
    },
    importModal: {
      title: 'Submit HW & Test Scores (Excel / CSV)',
      subtitle: 'Download a pre-filled class roster template, fill in HW and test scores in Excel or Google Sheets, and upload to update records automatically.',
      step1Title: 'Step 1. Download Score Template',
      step1Desc: 'Select a class and session date to pre-fill student codes, class codes, and any existing scores.',
      step2Title: 'Step 2. Upload Completed Score Sheet (.xlsx or .csv)',
      step2Desc: 'Scores automatically merge into the matching attendance session without re-deducting sessions.',
      prefillClass: 'Pre-fill Class Roster',
      allActiveStudents: 'All Active Students',
      prefillDate: 'Session Date',
      downloadXlsx: 'Download Score Sheet (.xlsx)',
      downloadCsv: 'Download Score Sheet (.csv)',
      chooseFile: 'Choose completed .xlsx or .csv score file',
      fileHint: 'Supports .xlsx and .csv — hw_score & test_score columns (0–10 scale)',
      previewTitle: 'Score Import Preview',
      validCount: 'valid',
      errorCount: 'with errors',
      rowCol: 'Row',
      statusCol: 'Match',
      readyLabel: 'Valid',
      mergeExisting: 'Updates session',
      createNew: 'New entry',
      importButton: 'Submit Scores',
      importing: 'Saving scores...',
      noValidRows: 'No valid score rows available to submit.',
    },
    alerts: {
      critical: 'Critical (3+ sessions)',
      warning: 'Warning (2 sessions)',
      noAlerts: 'No students have missed 2 or more consecutive homework sessions in this view.',
      lowSessionTitle: 'Low Remaining Session Balance (≤ 3 sessions)',
      noLowSessions: 'All active students have sufficient session balances.',
      sessionsRemainingUnit: 'sessions left',
      missedSessionsUnit: 'consecutive misses',
      renewal1on1Title: '1-on-1 English: ≤ 3 Sessions — Notify Parent to Renew',
      renewal1on1Badge: 'Notify parent to renew',
      renewal1on1Empty: 'No 1-on-1 English students currently have ≤ 3 sessions left to renew.',
      renewal1on1KpiSub: '1-on-1 parents to notify',
      renewalStatusCol: 'Renewal Action',
      copyParentMsg: 'Copy parent reminder',
    },
    assignments: {
      title: 'Assignments, Worksheets & Teaching Reference Library',
      subtitle: 'Centralized repository indexed by academic year, subject, grade, and unit for teachers and TAs.',
      searchPlaceholder: 'Search by title, subject, grade, unit...',
      emptyTitle: 'No teaching files uploaded yet',
      emptyDesc: 'Upload weekly homework sheets (.docx, .pdf, .xlsx) or periodic test papers for class reference.',
      allowedHint: 'Supports .docx, .doc, .pdf, .xlsx, .xls, .png, .jpg (max 15 MB)',
      dropFile: 'Choose file from computer',
      subjectTag: 'Subject',
      gradeTag: 'Grade Level',
      weekUnit: 'Week / Unit',
      version: 'Version',
      selectClass: 'Assign to Class',
      allClasses: 'Shared Curriculum Resource',
    },
    taOps: {
      title: 'TA Duty Attendance, Journal & Homework Grading Tracker',
      subtitle: 'Track TA duty shifts, monthly shift totals per TA, and on-time vs. late class journal uploads and homework grading.',
      addLog: 'Log TA Duty Shift',
      monthFilter: 'Month',
      allMonths: 'All Months',
      totalShiftsMonth: 'Total TA Shifts',
      totalShiftsSub: 'attended shifts (Present + Late)',
      journalSummary: 'Class Journal Uploads',
      hwGradingSummary: 'HW Grading Timeliness',
      activeTasMonth: 'TAs on Duty',
      activeTasSub: 'distinct TAs logged',
      monthlySummaryTitle: 'Monthly TA Duty Shift Totals',
      monthlySummarySub: 'Automatic monthly shift count plus on-time vs. late journal and homework grading summary per TA.',
      detailLogTitle: 'Shift Attendance, Journal Upload & HW Grading Log',
      taNameCol: 'Teaching Assistant',
      monthlyTotalCol: 'Monthly Shifts',
      journalCol: 'Journal Upload',
      hwGradingCol: 'HW Grading',
      dutyDateCol: 'Date',
      shiftCol: 'Duty Shift',
      dutyAttendanceCol: 'Shift Attendance',
      classCol: 'Class / Branch',
      present: 'Present',
      lateArrival: 'Late Arrival',
      absent: 'Absent',
      onTime: 'On Time',
      late: 'Late',
      pending: 'Pending',
      shiftsUnit: 'shifts',
      noLogs: 'No TA duty attendance logs recorded for this period.',
      formTitle: 'Log TA Duty Attendance & Timeliness',
      selectTa: 'Select Teaching Assistant',
      selectClassOptional: 'Class (optional)',
      shiftPlaceholder: 'e.g. Evening Shift (18:00 - 19:30)',
      notesPlaceholder: 'Notes (late journal reason, HW grading delay, shift feedback...)',
      saveLog: 'Save Duty Log',
      overviewCardTitle: 'TA Duty, Journal & HW Grading Overview',
      viewAllLink: 'Open TA Duty Tracker →',
    },
    testRankings: {
      title: 'Test Results & Student Rankings',
      subtitle: 'Review periodic test scores by class or date with automatic averages and competition rankings.',
      allTestDates: 'All Test Dates',
      exportCsv: 'Export Rankings CSV',
      avgKpi: 'Average Test Score',
      testsUnit: 'graded tests',
      topStudentKpi: 'Top Score (#1)',
      rankedCountKpi: 'Ranked Students',
      rankedCountSub: 'with at least 1 test score',
      highAchieversKpi: 'High Achievers (≥ 8.0)',
      leaderboardTitle: 'Student Test Leaderboard',
      resultsLogTitle: 'Individual Test Score Records',
      rankCol: 'Rank',
      testCountCol: 'Tests',
      latestScoreCol: 'Latest Test',
      bestScoreCol: 'Best',
      avgScoreCol: 'Test Avg',
      hwAvgCol: 'HW Avg',
      tierCol: 'Standing',
      testScoreCol: 'Test Score',
      hwScoreCol: 'HW Score',
      tierExcellent: 'Excellent',
      tierGood: 'Good',
      tierAverage: 'Fair',
      tierNeedsWork: 'Needs Support',
      noTestResults: 'No test scores recorded for the active filters yet.',
      overviewCardTitle: 'Top Test Results & Rankings',
      viewAllLink: 'View full rankings →',
    },
    modals: {
      newStudent: 'Add New Student',
      editStudent: 'Edit Student Profile',
      newClass: 'Create New Class',
      newTuition: 'Record Tuition Payment',
      newAttendance: 'Record Attendance & Homework',
      newTimesheet: 'Log Staff / 1-on-1 TA Timesheet',
      uploadAssignment: 'Upload Assignment / Teaching Worksheet',
      birthYear: 'Birth Year',
      parentName: 'Parent Name',
      parentPhone: 'Phone Number',
      parentEmail: 'Parent Email',
      parentFb: 'Parent Facebook URL',
      academicYear: 'Academic Year',
      startDate: 'Start Date',
      curriculumNotes: 'Curriculum & Progress Notes',
      openingDate: 'Opening Date',
      teacher: 'Assigned Teacher',
      ta: 'Teaching Assistant (TA)',
      selectStudent: 'Select Student',
      autoCalculatedTotal: 'Auto-calculated Total',
      hwYes: 'Submitted',
      hwNo: 'Missing HW',
      hwScore: 'HW Score (0-10)',
      testScore: 'Test Score (0-10)',
      minutes: 'min',
    },
    toasts: {
      studentSaved: 'Student profile saved to PostgreSQL.',
      studentDeleted: 'Student record deleted.',
      classCreated: 'New class created.',
      tuitionRecorded: 'Tuition payment recorded and session balance updated.',
      tuitionMarkedPaid: 'Tuition payment confirmed as paid.',
      attendanceSaved: 'Attendance and homework record saved.',
      timesheetSaved: 'Timesheet entry recorded.',
      timesheetUpdated: 'Timesheet and net payroll updated.',
      materialUploaded: 'Teaching file uploaded to repository.',
      materialDeleted: 'Teaching file deleted.',
      csvExported: 'Homework alerts CSV report exported.',
      templateDownloaded: 'Score template downloaded.',
      attendanceImported: 'Class attendance submitted.',
      scoresImported: 'HW & test scores saved.',
      renewalMsgCopied: 'Parent renewal reminder message copied.',
      taDutySaved: 'TA duty shift logged.',
      taDutyUpdated: 'TA duty & timeliness status updated.',
      taDutyDeleted: 'TA duty log deleted.',
      rankingExported: 'Test rankings CSV exported.',
      errorPrefix: 'Error: ',
    },
    empty: {
      noRecords: 'No records match the current filters.',
      loading: 'Loading SuTi Education workspace...',
    },
  },
};

export function formatVnd(amount: number, lang: Language): string {
  const formatted = new Intl.NumberFormat(lang === 'vi' ? 'vi-VN' : 'en-US').format(Math.round(amount));
  return `${formatted} ₫`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
