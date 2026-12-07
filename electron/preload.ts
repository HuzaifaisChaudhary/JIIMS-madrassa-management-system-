import { contextBridge, ipcRenderer } from 'electron';

// Simple pass-through: every method returns raw IPC result { success, data } or { success: false, error }
// Pages use unwrap() utility to extract data

const api = {
  getPaths: () => ipcRenderer.invoke('app:getPaths'),

  students: {
    getAll:       (filters?: any) => ipcRenderer.invoke('student:getAll', filters),
    getById:      (id: string) => ipcRenderer.invoke('student:getById', id),
    create:       (data: any) => ipcRenderer.invoke('student:create', data),
    update:       (id: string, data: any) => ipcRenderer.invoke('student:update', id, data),
    delete:       (id: string) => ipcRenderer.invoke('student:delete', id),
    updateStatus: (id: string, statusData: any) => ipcRenderer.invoke('student:updateStatus', id, statusData.status, statusData),
    promote:      (id: string, toClassId: string, remarks?: string) => ipcRenderer.invoke('student:promote', id, toClassId, remarks),
    search:       (query: string) => ipcRenderer.invoke('student:search', query),
    uploadPhoto:  (id: string, filePath: string) => ipcRenderer.invoke('student:uploadPhoto', id, filePath),
    removePhoto:  (id: string) => ipcRenderer.invoke("student:removePhoto", id),
    getTimeline:  (id: string) => ipcRenderer.invoke('student:getTimeline', id),
    count:        (filters?: any) => ipcRenderer.invoke('student:count', filters),
  },

  teachers: {
    getAll:      (filters?: any) => ipcRenderer.invoke('teacher:getAll', filters),
    getById:     (id: string) => ipcRenderer.invoke('teacher:getById', id),
    create:      (data: any) => ipcRenderer.invoke('teacher:create', data),
    update:      (id: string, data: any) => ipcRenderer.invoke('teacher:update', id, data),
    delete:      (id: string) => ipcRenderer.invoke('teacher:delete', id),
    search:      (query: string) => ipcRenderer.invoke('teacher:search', query),
    uploadPhoto: (id: string, filePath: string) => ipcRenderer.invoke('teacher:uploadPhoto', id, filePath),
    count:       () => ipcRenderer.invoke('teacher:count'),
    removePhoto: (id: string) => ipcRenderer.invoke("teacher:removePhoto", id),
    stats:       () => ipcRenderer.invoke("teacher:stats"),
  },

  classes: {
    getAll:         () => ipcRenderer.invoke('class:getAll'),
    getById:        (id: string) => ipcRenderer.invoke('class:getById', id),
    getSubclasses:  (parentId?: string) => ipcRenderer.invoke('class:getSubclasses', parentId),
    create:         (data: any) => ipcRenderer.invoke('class:create', data),
    update:         (id: string, data: any) => ipcRenderer.invoke('class:update', id, data),
    delete:         (id: string) => ipcRenderer.invoke('class:delete', id),
    assignTeacher:  (classId: string, teacherId: string) => ipcRenderer.invoke('class:assignTeacher', classId, teacherId),
    removeTeacher:  (classId: string, teacherId: string) => ipcRenderer.invoke('class:removeTeacher', classId, teacherId),
  },

  attendance: {
    getByClass:          (classId: string, month: string, year: number) => ipcRenderer.invoke('attendance:getByClass', classId, month, year),
    getByStudent:        (studentId: string, month?: string, year?: number) => ipcRenderer.invoke('attendance:getByStudent', studentId, month, year),
    getTeacherAttendance:(teacherId: string, month?: string, year?: number) => ipcRenderer.invoke('attendance:getTeacher', teacherId, month, year),
    getSummary:          (classId: string, month: string, year: number) => ipcRenderer.invoke('attendance:getSummary', classId, month, year),
    getTodaySummary:     () => ipcRenderer.invoke('attendance:getTodaySummary'),
    markBulk:            (records: any[]) => ipcRenderer.invoke('attendance:markBulk', records),
    markSingle:          (data: any) => ipcRenderer.invoke('attendance:markSingle', data),
    markTeacherBulk:     (records: any[]) => ipcRenderer.invoke('attendance:markTeacherBulk', records),
    getTeacherByMonth:   (month: string, year: number) => ipcRenderer.invoke('attendance:getTeacherByMonth', month, year),
  },

  results: {
    getByStudent: (studentId: string) => ipcRenderer.invoke('result:getByStudent', studentId),
    getByClass:   (classId: string, examType?: string) => ipcRenderer.invoke('result:getByClass', classId, examType),
    create:       (data: any) => ipcRenderer.invoke('result:create', data),
    createBulk:   (records: any[]) => ipcRenderer.invoke('result:createBulk', records),
    update:       (id: string, data: any) => ipcRenderer.invoke('result:update', id, data),
    delete:       (id: string) => ipcRenderer.invoke('result:delete', id),
  },

  reports: {
    generateStudentReport:    (studentId: string, language: string) => ipcRenderer.invoke('report:generateStudent', studentId, language),
    generateAttendanceReport: (classId: string, month: string, year: number) => ipcRenderer.invoke('report:generateAttendance', classId, month, year),
    generateResultReport:     (classId: string, examType: string) => ipcRenderer.invoke('report:generateResult', classId, examType),
    generate:                 (options: any) => ipcRenderer.invoke('report:generate', options),
  },

  backup: {
    create:     () => ipcRenderer.invoke('backup:create'),
    restore:    (backupPath: string) => ipcRenderer.invoke('backup:restore', backupPath),
    getList:    () => ipcRenderer.invoke('backup:getList'),
    delete:     (backupPath: string) => ipcRenderer.invoke('backup:delete', backupPath),
    selectFile: () => ipcRenderer.invoke('backup:selectFile'),
  },

  settings: {
    getAll:     () => ipcRenderer.invoke('settings:getAll'),
    get:        (key: string) => ipcRenderer.invoke('settings:get', key),
    set:        (key: string, value: string) => ipcRenderer.invoke('settings:set', key, value),
    setBulk:    (items: Record<string, string>) => ipcRenderer.invoke('settings:setBulk', items),
    uploadLogo: (filePath: string) => ipcRenderer.invoke('settings:uploadLogo', filePath),
  },

  recycleBin: {
    getAll:          (type?: string) => ipcRenderer.invoke('recycleBin:getAll', type),
    restore:         (id: string) => ipcRenderer.invoke('recycleBin:restore', id),
    permanentDelete: (id: string) => ipcRenderer.invoke('recycleBin:permanentDelete', id),
    clear:           (type?: string) => ipcRenderer.invoke('recycleBin:clear', type),
  },

  activityLog: {
    getAll:   (filters?: any) => ipcRenderer.invoke('activityLog:getAll', filters),
    getRecent:(limit?: number) => ipcRenderer.invoke('activityLog:getRecent', limit),
  },

  dashboard: {
    getStats:            () => ipcRenderer.invoke('dashboard:getStats'),
    getAttendanceTrend:  (days?: number) => ipcRenderer.invoke('dashboard:getAttendanceTrend', days),
    getClassDistribution:() => ipcRenderer.invoke('dashboard:getClassDistribution'),
    getRecentActivities: (limit?: number) => ipcRenderer.invoke('dashboard:getRecentActivities', limit),
  },

  hijri: {
    getCurrentDate: () => ipcRenderer.invoke('hijri:getCurrentDate'),
    getMonths:      (year?: number) => ipcRenderer.invoke('hijri:getMonths', year),
    setMonthDays:   (monthNumber: number, year: number, days: number) => ipcRenderer.invoke('hijri:setMonthDays', monthNumber, year, days),
    advanceMonth:   () => ipcRenderer.invoke('hijri:advanceMonth'),
    setCurrentDate: (day: number, month: number, year: number) => ipcRenderer.invoke('hijri:setCurrentDate', day, month, year),
  },

  vacations: {
    getAll:  () => ipcRenderer.invoke('vacation:getAll'),
    create:  (data: any) => ipcRenderer.invoke('vacation:create', data),
    delete:  (id: string) => ipcRenderer.invoke('vacation:delete', id),
  },

  search:     (query: string) => ipcRenderer.invoke('global:search', query),
  selectFile: (options?: any) => ipcRenderer.invoke('dialog:selectFile', options),

  workers: {
    getAll:      (filters?: any) => ipcRenderer.invoke('worker:getAll', filters),
    getById:     (id: string) => ipcRenderer.invoke('worker:getById', id),
    create:      (data: any) => ipcRenderer.invoke('worker:create', data),
    update:      (id: string, data: any) => ipcRenderer.invoke('worker:update', id, data),
    delete:      (id: string) => ipcRenderer.invoke('worker:delete', id),
    removePhoto: (id: string) => ipcRenderer.invoke('worker:removePhoto', id),
  },
};

contextBridge.exposeInMainWorld('electronAPI', api);
