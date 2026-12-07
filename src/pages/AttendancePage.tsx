import { useEffect, useState } from 'react';
import { Users, Save, Loader2, GraduationCap, Palmtree, Plus, Trash2, AlertTriangle, History, Search } from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import { useAppStore } from '../store/useAppStore';

const SESSION_LABELS: Record<string, string> = { MORNING: 'Morning', AFTERNOON: 'Afternoon', EVENING: 'Evening', FULL_DAY: 'Full Day' };

function extract(res: any, fb: any = []) {
  if (res?.success && res?.data?.students) return res.data.students;
  if (res?.success && Array.isArray(res?.data)) return res.data;
  if (res?.success && res?.data) return res.data;
  if (Array.isArray(res)) return res;
  return fb;
}

// Status button — no emojis, just P/A/L with color
function StatusBtn({ status, current, onClick }: { status: string; current: string; onClick: () => void }) {
  const label = status === 'PRESENT' ? 'P' : status === 'ABSENT' ? 'A' : 'L';
  const active = current === status;
  const colors = status === 'PRESENT'
    ? (active ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-400')
    : status === 'ABSENT'
      ? (active ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-400')
      : (active ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-400');
  return <button onClick={onClick} className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${colors} hover:opacity-90`}>{label}</button>;
}

// Status badge for history view
function StatusBadge({ status }: { status: string }) {
  const cls = status === 'PRESENT' ? 'bg-green-100 text-green-700' : status === 'ABSENT' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700';
  const label = status === 'PRESENT' ? 'P' : status === 'ABSENT' ? 'A' : status === 'LEAVE' ? 'L' : status;
  return <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${cls}`}>{label}</span>;
}

export default function AttendancePage() {
  const { hijriDate, addToast } = useAppStore();
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [classInfo, setClassInfo] = useState<any>(null);
  const [classType, setClassType] = useState('HIFZ');
  const [students, setStudents] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState('MORNING');
  const [attendance, setAttendance] = useState<Record<string, { status: string; remarks: string }>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'student' | 'teacher' | 'history' | 'teacherHistory' | 'vacation'>('student');

  // Teacher
  const [teachers, setTeachers] = useState<any[]>([]);
  const [teacherSession, setTeacherSession] = useState('MORNING');
  const [teacherAttendance, setTeacherAttendance] = useState<Record<string, { status: string; remarks: string }>>({});

  // History
  const [histClass, setHistClass] = useState('');
  const [histClassType, setHistClassType] = useState('HIFZ');
  const [histSession, setHistSession] = useState('MORNING');
  const [histDay, setHistDay] = useState('');
  const [histMonth, setHistMonth] = useState('');
  const [histYear, setHistYear] = useState('');
  const [histStudents, setHistStudents] = useState<any[]>([]);
  const [histRecords, setHistRecords] = useState<any[]>([]);

  // Teacher History
  const [thDay, setThDay] = useState('');
  const [thMonth, setThMonth] = useState('');
  const [thYear, setThYear] = useState('');
  const [thSession, setThSession] = useState('MORNING');
  const [thFilter, setThFilter] = useState('');
  const [thSearch, setThSearch] = useState('');
  const [thRecords, setThRecords] = useState<any[]>([]);

  // Vacations
  const [vacations, setVacations] = useState<any[]>([]);
  const [newVacation, setNewVacation] = useState({ name: '', fromDay: '', fromMonth: '', fromYear: '', toDay: '', toMonth: '', toYear: '' });
  const [showAddVacation, setShowAddVacation] = useState(false);
  const [isFriday] = useState(new Date().getDay() === 5);

  useEffect(() => { loadInit(); }, []);

  const loadInit = async () => {
    setLoading(true);
    try {
      const [cR, tR, vR] = await Promise.all([
        window.electronAPI.classes.getAll(), window.electronAPI.teachers.getAll(), window.electronAPI.vacations.getAll(),
      ]);
      setClasses(extract(cR).filter((c: any) => c.parentId));
      setTeachers(extract(tR));
      setVacations(extract(vR));
      if (hijriDate) {
        setHistDay(String(hijriDate.day)); setHistMonth(String(hijriDate.month)); setHistYear(String(hijriDate.year));
        setThDay(String(hijriDate.day)); setThMonth(String(hijriDate.month)); setThYear(String(hijriDate.year));
      }
    } catch {}
    setLoading(false);
  };

  // ── Student attendance ──
  const loadClassStudents = async (classId: string) => {
    setSelectedClass(classId);
    if (!classId) { setStudents([]); setClassInfo(null); return; }
    const cls = classes.find((c: any) => c.id === classId);
    const type = cls?.type || 'HIFZ';
    setClassType(type); setClassInfo(cls); setSelectedSession('MORNING');
    try {
      const res = await window.electronAPI.students.getAll({ classId });
      const list = extract(res).filter((s: any) => s.status === 'ACTIVE');
      setStudents(list);
      loadSessionAttendance(list, 'MORNING', classId);
    } catch {}
  };

  const loadSessionAttendance = async (studentList: any[], session: string, classId?: string) => {
    const def = isFriday ? 'HOLIDAY' : 'PRESENT';
    const att: Record<string, { status: string; remarks: string }> = {};
    studentList.forEach(s => { att[s.id] = { status: def, remarks: '' }; });
    if (hijriDate) {
      try {
        const res = await window.electronAPI.attendance.getByClass(classId || selectedClass, String(hijriDate.month), Number(hijriDate.year));
        // getByClass returns students with nested .attendance arrays
        const studentsWithAtt = extract(res);
        studentsWithAtt.forEach((s: any) => {
          const attArray = Array.isArray(s.attendance) ? s.attendance : [];
          const match = attArray.find((a: any) =>
            a.hijriDay === hijriDate.day && (a.session || 'FULL_DAY') === session
          );
          if (match && att[s.id]) {
            att[s.id] = { status: match.status, remarks: match.remarks || '' };
          }
        });
      } catch {}
    }
    setAttendance(att);
  };

  const changeSession = (s: string) => { setSelectedSession(s); loadSessionAttendance(students, s); };

  const handleSave = async () => {
    if (!selectedClass || !hijriDate) return;
    setSaving(true);
    try {
      const records = Object.entries(attendance).map(([studentId, d]) => ({
        studentId, session: selectedSession, status: d.status, remarks: d.remarks,
        hijriDay: hijriDate.day, hijriMonth: String(hijriDate.month), hijriYear: Number(hijriDate.year),
        gregDate: new Date().toISOString(),
      }));
      const res = await window.electronAPI.attendance.markBulk(records);
      if (res?.success) addToast({ type: 'success', title: 'Saved', message: `${SESSION_LABELS[selectedSession]} attendance saved` });
      else addToast({ type: 'error', title: 'Error', message: res?.error });
    } catch { addToast({ type: 'error', title: 'Error', message: 'Failed' }); }
    setSaving(false);
  };

  // ── Teacher attendance ──
  useEffect(() => {
    if (tab === 'teacher' && teachers.length > 0) {
      const att: Record<string, { status: string; remarks: string }> = {};
      teachers.forEach(t => { att[t.id] = { status: isFriday ? 'HOLIDAY' : 'PRESENT', remarks: '' }; });
      setTeacherAttendance(att);
    }
  }, [tab, teachers.length]);

  const handleSaveTeacher = async () => {
    if (!hijriDate) return;
    setSaving(true);
    try {
      const records = Object.entries(teacherAttendance).map(([teacherId, d]) => ({
        teacherId, session: teacherSession, status: d.status, remarks: d.remarks,
        hijriDay: hijriDate.day, hijriMonth: String(hijriDate.month), hijriYear: Number(hijriDate.year),
        gregDate: new Date().toISOString(),
      }));
      const res = await window.electronAPI.attendance.markTeacherBulk(records);
      if (res?.success) addToast({ type: 'success', title: 'Saved' });
      else addToast({ type: 'error', title: 'Error', message: res?.error });
    } catch { addToast({ type: 'error', title: 'Error', message: 'Failed' }); }
    setSaving(false);
  };

  // ── Student Attendance History ──
  const loadHistory = async () => {
    if (!histClass || !histDay || !histMonth || !histYear) return;
    const cls = classes.find((c: any) => c.id === histClass);
    setHistClassType(cls?.type || 'HIFZ');
    try {
      // getByClass returns students with nested .attendance arrays
      const attRes = await window.electronAPI.attendance.getByClass(histClass, histMonth, Number(histYear));
      const studentsWithAtt = extract(attRes);

      // Separate students and their matching attendance records
      const studs: any[] = [];
      const matchedRecords: any[] = [];

      studentsWithAtt.forEach((s: any) => {
        studs.push(s);
        // Look inside this student's attendance array for the matching day + session
        const attArray = Array.isArray(s.attendance) ? s.attendance : [];
        const match = attArray.find((a: any) =>
          a.hijriDay === Number(histDay) &&
          (a.session || 'FULL_DAY') === histSession
        );
        if (match) {
          matchedRecords.push({ ...match, studentId: s.id });
        }
      });

      setHistStudents(studs);
      setHistRecords(matchedRecords);
    } catch (e) {
      console.error('loadHistory error:', e);
      setHistRecords([]);
    }
  };

  // ── Teacher Attendance History ──
  const loadTeacherHistory = async () => {
    if (!thDay || !thMonth || !thYear) return;
    try {
      // Fetch all teacher attendance for the month
      const res = await window.electronAPI.attendance.getTeacherByMonth?.(thMonth, Number(thYear));
      let records = extract(res);
      // Filter to exact day + session
      records = records.filter((r: any) =>
        r.hijriDay === Number(thDay) && (r.session || 'FULL_DAY') === thSession
      );
      setThRecords(records);
    } catch { setThRecords([]); }
  };

  const filteredThRecords = thRecords.filter((r: any) => {
    const t = teachers.find((t: any) => t.id === r.teacherId);
    if (!t) return false;
    if (thFilter && t.type !== thFilter) return false;
    if (thSearch) {
      const q = thSearch.toLowerCase();
      if (!t.nameUrdu?.toLowerCase().includes(q) && !t.cnic?.includes(thSearch) && !t.phone?.includes(thSearch)) return false;
    }
    return true;
  });

  const sessions = classType === 'DARS' ? ['MORNING', 'AFTERNOON', 'EVENING'] : ['MORNING', 'AFTERNOON'];
  const histSessions = histClassType === 'DARS' ? ['MORNING', 'AFTERNOON', 'EVENING'] : ['MORNING', 'AFTERNOON'];
  const pCount = Object.values(attendance).filter(a => a.status === 'PRESENT').length;
  const aCount = Object.values(attendance).filter(a => a.status === 'ABSENT').length;
  const lCount = Object.values(attendance).filter(a => a.status === 'LEAVE').length;

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader title="Attendance" subtitle={hijriDate ? `${hijriDate.day} ${hijriDate.monthName} ${hijriDate.year} AH` : 'Today'} />
      {isFriday && <div className="card p-3 mb-4 bg-yellow-50 border-yellow-300"><div className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-yellow-600" /><p className="text-sm text-yellow-800 font-medium">Friday — Holiday</p></div></div>}

      <div className="flex gap-1 border-b border-gray-200 mb-6 flex-wrap">
        {[{ key: 'student' as const, label: 'Mark Attendance', icon: Users },
          { key: 'teacher' as const, label: 'Teacher Attendance', icon: GraduationCap },
          { key: 'history' as const, label: 'Class History', icon: History },
          { key: 'teacherHistory' as const, label: 'Teacher History', icon: History },
          { key: 'vacation' as const, label: 'Vacations', icon: Palmtree }].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-3 py-2.5 text-sm font-medium border-b-2 ${tab === t.key ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            <t.icon className="w-4 h-4" /> {t.label}</button>))}
      </div>

      {/* ═══ MARK STUDENT ATTENDANCE ═══ */}
      {tab === 'student' && (<>
        <div className="card p-4 mb-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Class</label>
              <select value={selectedClass} onChange={e => loadClassStudents(e.target.value)} className="input-field">
                <option value="">Choose class...</option>
                {classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} ({c.type === 'HIFZ' ? 'Hifz' : 'Dars'})</option>)}
              </select>
            </div>
            {selectedClass && (
              <div className="min-w-[160px]">
                <label className="block text-sm font-medium text-gray-700 mb-1">Session</label>
                <select value={selectedSession} onChange={e => changeSession(e.target.value)} className="input-field">
                  {sessions.map(s => <option key={s} value={s}>{SESSION_LABELS[s]}</option>)}
                </select>
              </div>
            )}
          </div>
        </div>
        {selectedClass && students.length > 0 && (
          <div className="card overflow-hidden">
            <div className="bg-primary/5 px-5 py-4 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{classInfo?.name}</h3>
                  <p className="text-xs text-gray-500 mt-1">{hijriDate ? `${hijriDate.day} ${hijriDate.monthName} ${hijriDate.year} AH` : ''} • {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  <p className="text-xs text-primary font-semibold mt-1">Session: {SESSION_LABELS[selectedSession]}</p>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="text-center"><p className="text-lg font-bold text-gray-800">{students.length}</p><p className="text-[10px] text-gray-400">Total</p></div>
                  <div className="text-center"><p className="text-lg font-bold text-green-600">{pCount}</p><p className="text-[10px] text-gray-400">Present</p></div>
                  <div className="text-center"><p className="text-lg font-bold text-red-500">{aCount}</p><p className="text-[10px] text-gray-400">Absent</p></div>
                  <div className="text-center"><p className="text-lg font-bold text-orange-500">{lCount}</p><p className="text-[10px] text-gray-400">Leave</p></div>
                </div>
              </div>
            </div>
            <table className="data-table"><thead><tr><th className="w-10">#</th><th>Roll</th><th>Student Name</th><th className="text-center w-36">Attendance</th><th>Remarks</th></tr></thead>
              <tbody>{students.map((s: any, idx) => {
                const d = attendance[s.id] || { status: 'PRESENT', remarks: '' };
                return (<tr key={s.id} className={d.status === 'ABSENT' ? 'bg-red-50/40' : d.status === 'LEAVE' ? 'bg-orange-50/40' : ''}>
                  <td className="text-gray-400 font-medium">{String(idx+1).padStart(2,'0')}</td>
                  <td className="font-medium">{s.rollNo}</td><td>{s.nameUrdu}</td>
                  <td><div className="flex items-center justify-center gap-1">
                    {['PRESENT','ABSENT','LEAVE'].map(st => <StatusBtn key={st} status={st} current={d.status} onClick={() => setAttendance(p => ({...p, [s.id]: {...p[s.id], status: st}}))} />)}
                  </div></td>
                  <td><input type="text" value={d.remarks} onChange={e => setAttendance(p => ({...p, [s.id]: {...p[s.id], remarks: e.target.value}}))} className="input-field text-xs py-1" placeholder="..." /></td>
                </tr>);
              })}</tbody>
            </table>
            <div className="p-4 border-t flex justify-end">
              <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save {SESSION_LABELS[selectedSession]}
              </button>
            </div>
          </div>
        )}
      </>)}

      {/* ═══ MARK TEACHER ATTENDANCE ═══ */}
      {tab === 'teacher' && (
        <div>
          <div className="card p-4 mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Session</label>
            <select value={teacherSession} onChange={e => setTeacherSession(e.target.value)} className="input-field w-48">
              <option value="MORNING">Morning</option><option value="AFTERNOON">Afternoon</option>
            </select>
          </div>
          <div className="card overflow-hidden">
            <div className="bg-primary/5 px-5 py-3 border-b flex items-center justify-between">
              <div><h3 className="font-bold">Teacher Attendance</h3><p className="text-xs text-gray-500">{hijriDate ? `${hijriDate.day} ${hijriDate.monthName} ${hijriDate.year}` : ''} • {SESSION_LABELS[teacherSession]}</p></div>
              <div className="flex gap-3 text-sm">
                <span className="text-green-600 font-bold">{Object.values(teacherAttendance).filter(a => a.status === 'PRESENT').length} P</span>
                <span className="text-red-500 font-bold">{Object.values(teacherAttendance).filter(a => a.status === 'ABSENT').length} A</span>
                <span className="text-orange-500 font-bold">{Object.values(teacherAttendance).filter(a => a.status === 'LEAVE').length} L</span>
              </div>
            </div>
            <table className="data-table"><thead><tr><th>#</th><th>Teacher</th><th>Type</th><th className="text-center">Attendance</th><th>Remarks</th></tr></thead>
              <tbody>{teachers.map((t: any, idx) => {
                const d = teacherAttendance[t.id] || { status: 'PRESENT', remarks: '' };
                return (<tr key={t.id} className={d.status === 'ABSENT' ? 'bg-red-50/40' : d.status === 'LEAVE' ? 'bg-orange-50/40' : ''}>
                  <td className="text-gray-400">{String(idx+1).padStart(2,'0')}</td>
                  <td className="font-medium">{t.nameUrdu}</td>
                  <td className="text-xs text-gray-500">{t.type === 'HIFZ_TEACHER' ? 'Hifz' : 'Dars'}</td>
                  <td><div className="flex items-center justify-center gap-1">
                    {['PRESENT','ABSENT','LEAVE'].map(st => <StatusBtn key={st} status={st} current={d.status} onClick={() => setTeacherAttendance(p => ({...p, [t.id]: {...p[t.id], status: st}}))} />)}
                  </div></td>
                  <td><input type="text" value={d.remarks} onChange={e => setTeacherAttendance(p => ({...p, [t.id]: {...p[t.id], remarks: e.target.value}}))} className="input-field text-xs py-1" /></td>
                </tr>);
              })}</tbody>
            </table>
            <div className="p-4 border-t flex justify-end">
              <button onClick={handleSaveTeacher} disabled={saving} className="btn-primary flex items-center gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ CLASS ATTENDANCE HISTORY ═══ */}
      {tab === 'history' && (
        <div>
          <div className="card p-4 mb-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex-1 min-w-[180px]"><label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
                <select value={histClass} onChange={e => { setHistClass(e.target.value); const c = classes.find((c:any)=>c.id===e.target.value); setHistClassType(c?.type||'HIFZ'); }} className="input-field">
                  <option value="">Choose class...</option>
                  {classes.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Hijri Date (Day/Month/Year)</label>
                <div className="flex gap-2">
                  <input type="number" value={histDay} onChange={e => setHistDay(e.target.value)} className="input-field w-16" placeholder="Day" min="1" max="30" />
                  <input type="number" value={histMonth} onChange={e => setHistMonth(e.target.value)} className="input-field w-16" placeholder="Mon" min="1" max="12" />
                  <input type="number" value={histYear} onChange={e => setHistYear(e.target.value)} className="input-field w-20" placeholder="Year" />
                </div></div>
              <div className="min-w-[140px]"><label className="block text-sm font-medium text-gray-700 mb-1">Session</label>
                <select value={histSession} onChange={e => setHistSession(e.target.value)} className="input-field">
                  {histSessions.map(s => <option key={s} value={s}>{SESSION_LABELS[s]}</option>)}
                </select></div>
              <button onClick={loadHistory} className="btn-primary">Load</button>
            </div>
          </div>

          {histStudents.length > 0 ? (
            <div className="card overflow-hidden">
              <div className="bg-primary/5 px-5 py-3 border-b">
                <h3 className="font-bold">{classes.find((c:any)=>c.id===histClass)?.name}</h3>
                <p className="text-xs text-gray-500">{histDay}/{histMonth}/{histYear} AH • {SESSION_LABELS[histSession]}</p>
              </div>
              <table className="data-table"><thead><tr><th>#</th><th>Roll</th><th>Student</th><th className="text-center">Status</th><th>Remarks</th></tr></thead>
                <tbody>{histStudents.map((s: any, idx) => {
                  const rec = histRecords.find((r: any) => r.studentId === s.id);
                  return (<tr key={s.id}>
                    <td className="text-gray-400">{String(idx+1).padStart(2,'0')}</td>
                    <td className="font-medium">{s.rollNo}</td><td>{s.nameUrdu}</td>
                    <td className="text-center">{rec ? <StatusBadge status={rec.status} /> : <span className="text-xs text-gray-300">—</span>}</td>
                    <td className="text-xs text-gray-500">{rec?.remarks || '—'}</td>
                  </tr>);
                })}</tbody>
              </table>
              <div className="px-5 py-3 border-t bg-gray-50 text-xs text-gray-500">
                Present: {histRecords.filter(r=>r.status==='PRESENT').length} | Absent: {histRecords.filter(r=>r.status==='ABSENT').length} | Leave: {histRecords.filter(r=>r.status==='LEAVE').length} | No Record: {histStudents.length - histRecords.length}
              </div>
            </div>
          ) : (
            <div className="card p-8 text-center text-sm text-gray-400">Select a class, date, and session, then click Load</div>
          )}
        </div>
      )}

      {/* ═══ TEACHER ATTENDANCE HISTORY ═══ */}
      {tab === 'teacherHistory' && (
        <div>
          <div className="card p-4 mb-4">
            <div className="flex flex-wrap items-end gap-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Hijri Date (Day/Month/Year)</label>
                <div className="flex gap-2">
                  <input type="number" value={thDay} onChange={e => setThDay(e.target.value)} className="input-field w-16" placeholder="Day" />
                  <input type="number" value={thMonth} onChange={e => setThMonth(e.target.value)} className="input-field w-16" placeholder="Mon" />
                  <input type="number" value={thYear} onChange={e => setThYear(e.target.value)} className="input-field w-20" placeholder="Year" />
                </div></div>
              <div className="min-w-[140px]"><label className="block text-sm font-medium text-gray-700 mb-1">Session</label>
                <select value={thSession} onChange={e => setThSession(e.target.value)} className="input-field">
                  <option value="MORNING">Morning</option><option value="AFTERNOON">Afternoon</option>
                </select></div>
              <div className="min-w-[140px]"><label className="block text-sm font-medium text-gray-700 mb-1">Filter</label>
                <select value={thFilter} onChange={e => setThFilter(e.target.value)} className="input-field">
                  <option value="">All Teachers</option><option value="HIFZ_TEACHER">Hifz</option><option value="DARS_TEACHER">Dars</option>
                </select></div>
              <div className="flex-1 min-w-[150px]"><label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
                <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="text" value={thSearch} onChange={e => setThSearch(e.target.value)} className="input-field pl-9" placeholder="Name, CNIC..." /></div></div>
              <button onClick={loadTeacherHistory} className="btn-primary">Load</button>
            </div>
          </div>

          {thRecords.length > 0 || filteredThRecords.length > 0 ? (
            <div className="card overflow-hidden">
              <div className="bg-primary/5 px-5 py-3 border-b flex items-center justify-between">
                <div><h3 className="font-bold">Teacher Attendance</h3>
                  <p className="text-xs text-gray-500">{thDay}/{thMonth}/{thYear} AH • {SESSION_LABELS[thSession]}</p></div>
                <div className="flex gap-3 text-sm">
                  <span className="text-green-600 font-bold">{filteredThRecords.filter(r=>r.status==='PRESENT').length} P</span>
                  <span className="text-red-500 font-bold">{filteredThRecords.filter(r=>r.status==='ABSENT').length} A</span>
                  <span className="text-orange-500 font-bold">{filteredThRecords.filter(r=>r.status==='LEAVE').length} L</span>
                </div>
              </div>
              <table className="data-table"><thead><tr><th>#</th><th>Teacher</th><th>Type</th><th className="text-center">Status</th><th>Remarks</th></tr></thead>
                <tbody>{filteredThRecords.map((r: any, idx) => {
                  const t = teachers.find((t: any) => t.id === r.teacherId);
                  return (<tr key={r.id}>
                    <td className="text-gray-400">{String(idx+1).padStart(2,'0')}</td>
                    <td className="font-medium">{t?.nameUrdu || '—'}</td>
                    <td className="text-xs text-gray-500">{t?.type === 'HIFZ_TEACHER' ? 'Hifz' : 'Dars'}</td>
                    <td className="text-center"><StatusBadge status={r.status} /></td>
                    <td className="text-xs text-gray-500">{r.remarks || '—'}</td>
                  </tr>);
                })}</tbody>
              </table>
            </div>
          ) : (
            <div className="card p-8 text-center text-sm text-gray-400">Select a date and session, then click Load</div>
          )}
        </div>
      )}

      {/* ═══ VACATIONS ═══ */}
      {tab === 'vacation' && (
        <div>
          <div className="flex justify-end mb-4"><button onClick={() => setShowAddVacation(true)} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Vacation</button></div>
          <div className="card overflow-hidden">
            {vacations.length > 0 ? (
              <table className="data-table"><thead><tr><th>Name</th><th>Start</th><th>End</th><th></th></tr></thead><tbody>
                {vacations.map((v: any) => (<tr key={v.id}><td className="font-medium">{v.title || v.name}</td><td>{new Date(v.startDate).toLocaleDateString()}</td><td>{new Date(v.endDate).toLocaleDateString()}</td>
                  <td><button onClick={async () => { await window.electronAPI.vacations.delete(v.id); loadInit(); }} className="btn-icon"><Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" /></button></td></tr>))}
              </tbody></table>
            ) : <div className="p-8 text-center text-sm text-gray-400">No vacations</div>}
          </div>
          {showAddVacation && (
            <div className="fixed inset-0 z-[80] flex items-center justify-center"><div className="absolute inset-0 bg-black/40" onClick={() => setShowAddVacation(false)} />
              <div className="relative bg-white rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
                <h3 className="text-lg font-semibold mb-4">Add Vacation</h3>
                <div className="space-y-3">
                  <input type="text" value={newVacation.name} onChange={e => setNewVacation(p => ({...p, name: e.target.value}))} className="input-field" placeholder="Name" />
                  <div><label className="text-xs text-gray-500 block mb-1">Start</label><div className="grid grid-cols-3 gap-2">
                    <input type="number" value={newVacation.fromDay} onChange={e => setNewVacation(p => ({...p, fromDay: e.target.value}))} className="input-field" placeholder="Day" />
                    <input type="number" value={newVacation.fromMonth} onChange={e => setNewVacation(p => ({...p, fromMonth: e.target.value}))} className="input-field" placeholder="Mon" />
                    <input type="number" value={newVacation.fromYear} onChange={e => setNewVacation(p => ({...p, fromYear: e.target.value}))} className="input-field" placeholder="Year" /></div></div>
                  <div><label className="text-xs text-gray-500 block mb-1">End</label><div className="grid grid-cols-3 gap-2">
                    <input type="number" value={newVacation.toDay} onChange={e => setNewVacation(p => ({...p, toDay: e.target.value}))} className="input-field" placeholder="Day" />
                    <input type="number" value={newVacation.toMonth} onChange={e => setNewVacation(p => ({...p, toMonth: e.target.value}))} className="input-field" placeholder="Mon" />
                    <input type="number" value={newVacation.toYear} onChange={e => setNewVacation(p => ({...p, toYear: e.target.value}))} className="input-field" placeholder="Year" /></div></div>
                </div>
                <div className="flex justify-end gap-3 mt-6"><button onClick={() => setShowAddVacation(false)} className="btn-outline">Cancel</button><button onClick={async () => {
                  if (!newVacation.name) return;
                  const r = await window.electronAPI.vacations.create(newVacation);
                  if (r?.success) { setShowAddVacation(false); setNewVacation({name:'',fromDay:'',fromMonth:'',fromYear:'',toDay:'',toMonth:'',toYear:''}); loadInit(); }
                  else addToast({type:'error',title:'Error',message:r?.error});
                }} className="btn-primary">Add</button></div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
