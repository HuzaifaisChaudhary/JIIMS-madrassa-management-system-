// ── Electron API Types ─────────────────────────

export interface Student {
  id: string;
  admissionNo: string;
  rollNo: string;
  nameUrdu: string;
  nameEnglish?: string | null;
  fatherNameUrdu: string;
  fatherNameEng?: string | null;
  phone?: string | null;
  address?: string | null;
  photo?: string | null;
  remarks?: string | null;
  status: StudentStatus;
  completedDate?: string | null;
  completedRemarks?: string | null;
  partialReason?: string | null;
  partialStage?: string | null;
  classId: string;
  class?: ClassInfo;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
  attendance?: AttendanceRecord[];
  results?: Result[];
  promotions?: Promotion[];
}

export type StudentStatus = 'ACTIVE' | 'COMPLETED' | 'PARTIAL';

export interface Teacher {
  id: string;
  nameUrdu: string;
  nameEnglish?: string | null;
  cnic: string;
  phone?: string | null;
  address?: string | null;
  photo?: string | null;
  subjects?: string | null;
  type: TeacherType;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
  classAssignments?: ClassTeacherAssignment[];
  attendance?: TeacherAttendanceRecord[];
}

export type TeacherType = 'HIFZ_TEACHER' | 'DARS_TEACHER';

export interface ClassInfo {
  id: string;
  name: string;
  type: ClassType;
  parentId?: string | null;
  parent?: ClassInfo | null;
  children?: ClassInfo[];
  students?: Student[];
  teachers?: ClassTeacherAssignment[];
  _count?: { students: number };
  createdAt: string;
}

export type ClassType = 'HIFZ' | 'DARS';

export interface ClassTeacherAssignment {
  id: string;
  classId: string;
  teacherId: string;
  class?: ClassInfo;
  teacher?: Teacher;
  assignedAt: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  hijriDay: number;
  hijriMonth: string;
  hijriYear: number;
  gregDate: string;
  status: AttendanceStatus;
  leaveType?: LeaveType | null;
  remarks?: string | null;
  createdAt: string;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LEAVE' | 'HOLIDAY';
export type LeaveType = 'MEDICAL' | 'HOME' | 'TRAVEL' | 'RELIGIOUS' | 'OTHER';

export interface TeacherAttendanceRecord {
  id: string;
  teacherId: string;
  hijriDay: number;
  hijriMonth: string;
  hijriYear: number;
  gregDate: string;
  status: AttendanceStatus;
  leaveType?: string | null;
  remarks?: string | null;
  createdAt: string;
}

export interface Result {
  id: string;
  studentId: string;
  student?: Student;
  examType: ExamType;
  classId: string;
  className: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  remarks?: string | null;
  hijriMonth?: string | null;
  hijriYear?: number | null;
  gregDate: string;
  createdAt: string;
}

export type ExamType = 'MID' | 'FINAL' | 'BOARD' | 'SESSION_1' | 'SESSION_2' | 'SESSION_3';

export interface Promotion {
  id: string;
  studentId: string;
  fromClassId: string;
  fromClassName: string;
  toClassId: string;
  toClassName: string;
  promotedAt: string;
  remarks?: string | null;
}

export interface Vacation {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  reason?: string | null;
  createdAt: string;
}

export interface ActivityLogEntry {
  id: string;
  action: string;
  module: string;
  details: string;
  createdAt: string;
}

export interface RecycleBinItem {
  id: string;
  entityType: 'STUDENT' | 'TEACHER';
  entityId: string;
  data: any;
  deletedAt: string;
}

export interface HijriDate {
  day: number;
  month: number;
  monthName: string;
  year: number;
  totalDays: number;
  gregDate: string;
  allMonths: string[];
}

export interface HijriMonthInfo {
  monthNumber: number;
  monthName: string;
  year: number;
  days: number;
}

export interface BackupInfo {
  name: string;
  path: string;
  size: number;
  createdAt: string;
  type: 'auto' | 'manual';
}

export interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  completedStudents: number;
  partialStudents: number;
  totalTeachers: number;
  todayAttendance: number;
  lastBackup: string | null;
}

export interface AttendanceTrend {
  date: string;
  present: number;
  absent: number;
  leave: number;
}

export interface ClassDistribution {
  name: string;
  type: string;
  students: number;
}

export interface TimelineEvent {
  type: string;
  date: string;
  details: string;
  remarks?: string | null;
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  students?: T[];
  logs?: T[];
  total: number;
  page: number;
  limit: number;
}

// ── Settings ───────────────────────────────────
export interface AppSettings {
  jamiaName: string;
  jamiaNameEn: string;
  logo: string;
  autoBackup: string;
  backupTime: string;
  reportLanguage: string;
  currentHijriMonth: string;
  currentHijriYear: string;
  currentHijriMonthDays: string;
  [key: string]: string;
}

// ── Electron Window API ────────────────────────
declare global {
  interface Window {
    electronAPI: {
      getPaths: () => Promise<any>;
      students: {
        getAll: (filters?: any) => Promise<APIResponse>;
        getById: (id: string) => Promise<APIResponse>;
        create: (data: any) => Promise<APIResponse>;
        update: (id: string, data: any) => Promise<APIResponse>;
        delete: (id: string) => Promise<APIResponse>;
        updateStatus: (id: string, status: string, data?: any) => Promise<APIResponse>;
        promote: (id: string, toClassId: string, remarks?: string) => Promise<APIResponse>;
        search: (query: string) => Promise<APIResponse>;
        uploadPhoto: (id: string, filePath: string) => Promise<APIResponse>;
        getTimeline: (id: string) => Promise<APIResponse>;
        count: (filters?: any) => Promise<APIResponse>;
      };
      teachers: {
        getAll: (filters?: any) => Promise<APIResponse>;
        getById: (id: string) => Promise<APIResponse>;
        create: (data: any) => Promise<APIResponse>;
        update: (id: string, data: any) => Promise<APIResponse>;
        delete: (id: string) => Promise<APIResponse>;
        search: (query: string) => Promise<APIResponse>;
        uploadPhoto: (id: string, filePath: string) => Promise<APIResponse>;
        count: () => Promise<APIResponse>;
      };
      classes: {
        getAll: () => Promise<APIResponse>;
        getById: (id: string) => Promise<APIResponse>;
        getSubclasses: (parentId?: string) => Promise<APIResponse>;
        create: (data: any) => Promise<APIResponse>;
        update: (id: string, data: any) => Promise<APIResponse>;
        delete: (id: string) => Promise<APIResponse>;
        assignTeacher: (classId: string, teacherId: string) => Promise<APIResponse>;
        removeTeacher: (classId: string, teacherId: string) => Promise<APIResponse>;
      };
      attendance: {
        getByClass: (classId: string, hijriMonth: string, hijriYear: number) => Promise<APIResponse>;
        getByStudent: (studentId: string, hijriMonth?: string, hijriYear?: number) => Promise<APIResponse>;
        markBulk: (records: any[]) => Promise<APIResponse>;
        markSingle: (data: any) => Promise<APIResponse>;
        getTeacherAttendance: (teacherId: string, hijriMonth?: string, hijriYear?: number) => Promise<APIResponse>;
        markTeacherBulk: (records: any[]) => Promise<APIResponse>;
        getSummary: (classId: string, hijriMonth: string, hijriYear: number) => Promise<APIResponse>;
        getTodaySummary: () => Promise<APIResponse>;
      };
      results: {
        getByStudent: (studentId: string) => Promise<APIResponse>;
        getByClass: (classId: string, examType?: string) => Promise<APIResponse>;
        create: (data: any) => Promise<APIResponse>;
        createBulk: (records: any[]) => Promise<APIResponse>;
        update: (id: string, data: any) => Promise<APIResponse>;
        delete: (id: string) => Promise<APIResponse>;
      };
      reports: {
        generateStudentReport: (studentId: string, language: string) => Promise<APIResponse>;
        generateAttendanceReport: (classId: string, month: string, year: number) => Promise<APIResponse>;
        generateResultReport: (classId: string, examType: string) => Promise<APIResponse>;
        generate: (options: any) => Promise<APIResponse>;
      };
      backup: {
        create: () => Promise<APIResponse>;
        restore: (backupPath: string) => Promise<APIResponse>;
        getList: () => Promise<APIResponse>;
        delete: (backupPath: string) => Promise<APIResponse>;
        selectFile: () => Promise<APIResponse>;
      };
      settings: {
        getAll: () => Promise<APIResponse>;
        get: (key: string) => Promise<APIResponse>;
        set: (key: string, value: string) => Promise<APIResponse>;
        setBulk: (items: Record<string, string>) => Promise<APIResponse>;
        uploadLogo: (filePath: string) => Promise<APIResponse>;
      };
      recycleBin: {
        getAll: (type?: string) => Promise<APIResponse>;
        restore: (id: string) => Promise<APIResponse>;
        permanentDelete: (id: string) => Promise<APIResponse>;
        clear: (type?: string) => Promise<APIResponse>;
      };
      activityLog: {
        getAll: (filters?: any) => Promise<APIResponse>;
        getRecent: (limit?: number) => Promise<APIResponse>;
      };
      dashboard: {
        getStats: () => Promise<APIResponse>;
        getAttendanceTrend: (days?: number) => Promise<APIResponse>;
        getClassDistribution: () => Promise<APIResponse>;
        getRecentActivities: (limit?: number) => Promise<APIResponse>;
      };
      hijri: {
        getCurrentDate: () => Promise<APIResponse>;
        setMonthDays: (monthNumber: number, year: number, days: number) => Promise<APIResponse>;
        getMonths: (year: number) => Promise<APIResponse>;
        advanceMonth: () => Promise<APIResponse>;
      };
      vacations: {
        getAll: () => Promise<APIResponse>;
        create: (data: any) => Promise<APIResponse>;
        delete: (id: string) => Promise<APIResponse>;
      };
      search: (query: string) => Promise<APIResponse>;
      selectFile: (options?: any) => Promise<APIResponse>;
    };
  }
}

export {};
