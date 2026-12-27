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
    payroll: string;
    assignments: string;
  };
  filters: {
    allYears: string;
    allDivisions: string;
    allBranches: string;
    searchPlaceholder: string;
    branchLockedNote: string;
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
      payroll: 'Chấm công & Lương',
      assignments: 'Kho bài tập & Phiếu',
    },
    filters: {
      allYears: 'Tất cả năm học',
      allDivisions: 'Tất cả khối lớp',
      allBranches: 'Tất cả chi nhánh',
      searchPlaceholder: 'Tìm theo tên, mã HS, SĐT phụ huynh...',
      branchLockedNote: 'Phạm vi cố định theo chi nhánh quản lý',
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
      logAttendance: 'Nhập điểm danh / BTVN',
      logTimesheet: 'Thêm phiếu công',
      uploadMaterial: 'Tải lên tài liệu',
      exportCsv: 'Xuất CSV cảnh báo',
      importAttendance: 'Nhập Excel / CSV',
      downloadTemplate: 'Tải mẫu điểm danh',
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
      logThisClass: 'Điểm danh lớp này',
      downloadClassSheet: 'Mẫu .xlsx',
      scheduledNotLogged: 'Lớp theo lịch chưa điểm danh',
      studentsInClass: 'học sinh',
      filterByDate: 'Lọc theo ngày',
      allDates: 'Tất cả ngày',
    },
    importModal: {
      title: 'Nhập điểm danh hàng loạt (Excel / CSV)',
      subtitle: 'Tải tệp mẫu đã điền sẵn danh sách học sinh của lớp, hoàn thiện trong Excel hoặc Google Sheets rồi tải lên để tự động tạo bản ghi.',
      step1Title: 'Bước 1. Tải tệp mẫu điểm danh',
      step1Desc: 'Chọn lớp và ngày học để xuất sẵn mã HS, mã lớp và cột hướng dẫn.',
      step2Title: 'Bước 2. Tải lên tệp đã điền (.xlsx hoặc .csv)',
      step2Desc: 'Hệ thống tự động kiểm tra mã học sinh, mã lớp, ngày học và điểm số trước khi lưu.',
      prefillClass: 'Điền sẵn danh sách lớp',
      allActiveStudents: 'Tất cả học sinh đang học',
      prefillDate: 'Ngày học mặc định',
      downloadXlsx: 'Tải mẫu Excel (.xlsx)',
      downloadCsv: 'Tải mẫu CSV (.csv)',
      chooseFile: 'Chọn tệp .xlsx hoặc .csv để kiểm tra',
      fileHint: 'Hỗ trợ .xlsx, .csv (tối đa 500 dòng mỗi lần nhập)',
      previewTitle: 'Xem trước dữ liệu nhập',
      validCount: 'hợp lệ',
      errorCount: 'lỗi cần sửa',
      rowCol: 'Dòng',
      statusCol: 'Kiểm tra',
      readyLabel: 'Hợp lệ',
      importButton: 'Nhập bản ghi hợp lệ',
      importing: 'Đang nhập dữ liệu...',
      noValidRows: 'Không có dòng hợp lệ nào để nhập.',
    },
    alerts: {
      critical: 'Khẩn cấp (3+ buổi)',
      warning: 'Cảnh báo (2 buổi)',
      noAlerts: 'Không có học sinh nào thiếu BTVN từ 2 buổi liên tiếp trong phạm vi này.',
      lowSessionTitle: 'Học sinh sắp hết gói buổi học (≤ 3 buổi)',
      noLowSessions: 'Tất cả học sinh đang còn đủ số buổi học.',
      sessionsRemainingUnit: 'buổi còn lại',
      missedSessionsUnit: 'buổi liên tiếp',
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
      templateDownloaded: 'Đã tải xuống tệp mẫu điểm danh.',
      attendanceImported: 'Đã nhập tự động bản ghi điểm danh.',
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
      payroll: 'Timesheets & Payroll',
      assignments: 'Assignments & Files',
    },
    filters: {
      allYears: 'All Academic Years',
      allDivisions: 'All Divisions',
      allBranches: 'All Branches',
      searchPlaceholder: 'Search by name, code, parent phone...',
      branchLockedNote: 'Scoped to assigned branch',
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
      logAttendance: 'Log Attendance / HW',
      logTimesheet: 'Log Timesheet',
      uploadMaterial: 'Upload Material',
      exportCsv: 'Export Alerts CSV',
      importAttendance: 'Import Excel / CSV',
      downloadTemplate: 'Download Template',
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
      attendanceLog: 'Attendance & Score Log',
    },
    calendar: {
      allClasses: 'All Classes',
      recordedSessions: 'Logged Sessions',
      scheduledClasses: 'Scheduled Classes',
      missingHwMarker: 'Missing HW flagged',
      loggedCount: 'records logged',
      noSessionsOnDay: 'No attendance records or scheduled classes on this date.',
      logForDate: 'Log for This Date',
      logThisClass: 'Log Session',
      downloadClassSheet: '.xlsx Template',
      scheduledNotLogged: 'Scheduled Classes Not Yet Logged',
      studentsInClass: 'students',
      filterByDate: 'Filter by Date',
      allDates: 'All Dates',
    },
    importModal: {
      title: 'Bulk Import Attendance (Excel / CSV)',
      subtitle: 'Download a pre-filled class roster template, complete it in Excel or Google Sheets, and upload it to create attendance entries automatically.',
      step1Title: 'Step 1. Download Attendance Template',
      step1Desc: 'Pick a class and session date to pre-fill student codes, class codes, and an instructions sheet.',
      step2Title: 'Step 2. Upload Completed File (.xlsx or .csv)',
      step2Desc: 'Rows are validated against student codes, class codes, dates, and 0–10 score ranges before saving.',
      prefillClass: 'Pre-fill Class Roster',
      allActiveStudents: 'All Active Students',
      prefillDate: 'Default Session Date',
      downloadXlsx: 'Download Excel (.xlsx)',
      downloadCsv: 'Download CSV (.csv)',
      chooseFile: 'Choose .xlsx or .csv file to preview',
      fileHint: 'Supports .xlsx and .csv (up to 500 rows per import)',
      previewTitle: 'Import Validation Preview',
      validCount: 'valid',
      errorCount: 'with errors',
      rowCol: 'Row',
      statusCol: 'Check',
      readyLabel: 'Valid',
      importButton: 'Import Valid Entries',
      importing: 'Importing entries...',
      noValidRows: 'No valid rows available to import.',
    },
    alerts: {
      critical: 'Critical (3+ sessions)',
      warning: 'Warning (2 sessions)',
      noAlerts: 'No students have missed 2 or more consecutive homework sessions in this view.',
      lowSessionTitle: 'Low Remaining Session Balance (≤ 3 sessions)',
      noLowSessions: 'All active students have sufficient session balances.',
      sessionsRemainingUnit: 'sessions left',
      missedSessionsUnit: 'consecutive misses',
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
      templateDownloaded: 'Attendance template downloaded.',
      attendanceImported: 'Attendance entries imported automatically.',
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
