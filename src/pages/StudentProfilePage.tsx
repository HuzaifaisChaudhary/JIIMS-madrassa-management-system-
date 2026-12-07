import { unwrap } from '../utils/api';
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  User, Edit, Trash2, ArrowUpRight, Calendar, BookOpen, TrendingUp,
  Clock, FileText, CheckCircle, XCircle, AlertCircle,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from 'recharts';
import PageHeader from '../components/shared/PageHeader';
import StatusBadge from '../components/shared/StatusBadge';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import { useAppStore } from '../store/useAppStore';
import { REPORT_FONT_STACK, reportHead, openAndPrint, bdi, text } from '../utils/printReport';

const HIJRI_MONTH_NAMES = [
  'Muharram', 'Safar', 'Rabi ul Awal', 'Rabi us Sani',
  'Jumada ul Ula', 'Jumada us Sania', 'Rajab', 'Shaban',
  'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah',
];

const TABS = [
  { key: 'overview', label: 'Overview', icon: User },
  { key: 'attendance', label: 'Attendance', icon: Calendar },
  { key: 'results', label: 'Results', icon: BookOpen },
  { key: 'progress', label: 'Progress Graph', icon: TrendingUp },
  { key: 'timeline', label: 'Timeline', icon: Clock },
  { key: 'reports', label: 'Reports', icon: FileText },
];

export default function StudentProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [attendance, setAttendance] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [showPromote, setShowPromote] = useState(false);
  const [showStatusChange, setShowStatusChange] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [includeAttendance, setIncludeAttendance] = useState(true);

  const generateReport = async (lang: 'urdu' | 'english') => {
    const res = await window.electronAPI.reports.generateStudentReport(id!, lang);
    const d = res?.success ? res.data : res;
    if (!d?.student) return;
    const s = d.student;
    const att = Array.isArray(d.attendance) ? d.attendance : [];
    const pres = att.filter((a: any) => a.status === 'PRESENT').length;
    const abs = att.filter((a: any) => a.status === 'ABSENT').length;
    const leav = att.filter((a: any) => a.status === 'LEAVE').length;
    const attPct = att.length > 0 ? Math.round((pres / att.length) * 100) : 0;
    const absPct = att.length > 0 ? Math.round((abs / att.length) * 100) : 0;
    const leavPct = att.length > 0 ? Math.round((leav / att.length) * 100) : 0;

    // Build admission date strings
    const gregAdm = s.admissionDateGreg ? new Date(s.admissionDateGreg).toLocaleDateString() : new Date(s.createdAt).toLocaleDateString();
    const hijriAdm = s.admissionDateHijriDay && s.admissionDateHijriMonth
      ? `${s.admissionDateHijriDay} ${HIJRI_MONTH_NAMES[(s.admissionDateHijriMonth || 1) - 1]} ${s.admissionDateHijriYear || ''}`
      : '';

    // Build attendance calendar grid
    let attCalendarHTML = '';
    if (includeAttendance && att.length > 0) {
      const statusColors: Record<string, string> = { PRESENT: '#22c55e', ABSENT: '#ef4444', LEAVE: '#eab308', HOLIDAY: '#3b82f6' };
      const statusLabels: Record<string, string> = lang === 'urdu'
        ? { PRESENT: 'حاضر', ABSENT: 'غیرحاضر', LEAVE: 'چھٹی', HOLIDAY: 'تعطیل' }
        : { PRESENT: 'Present', ABSENT: 'Absent', LEAVE: 'Leave', HOLIDAY: 'Holiday' };

      const summaryLabel = lang === 'urdu' ? 'خلاصہ حاضری' : 'Attendance Summary';
      const grid = att.map((a: any) => {
        const color = statusColors[a.status] || '#9ca3af';
        const gDate = a.gregDate ? new Date(a.gregDate).toLocaleDateString() : '';
        return `<div style="display:inline-block;width:28px;height:28px;border-radius:4px;background:${color};margin:2px;position:relative;cursor:pointer" title="${a.hijriDay}/${a.hijriMonth}/${a.hijriYear} | ${gDate} — ${a.status}"></div>`;
      }).join('');

      const legend = Object.entries(statusColors).map(([k, c]) =>
        `<span style="display:inline-flex;align-items:center;gap:4px;margin-inline-end:12px"><span style="width:12px;height:12px;border-radius:2px;background:${c};display:inline-block"></span>${statusLabels[k] || k}</span>`
      ).join('');

      attCalendarHTML = `
        <div style="margin-top:20px;page-break-inside:avoid">
          <h3 style="font-size:14px;color:#2F7F7F;margin-bottom:8px">${summaryLabel}</h3>
          <div style="display:flex;gap:20px;margin-bottom:12px;font-size:12px">
            <div><strong style="color:#22c55e"><bdi dir="ltr">${attPct}%</bdi></strong> ${lang === 'urdu' ? 'حاضری' : 'Present'}</div>
            <div><strong style="color:#ef4444"><bdi dir="ltr">${absPct}%</bdi></strong> ${lang === 'urdu' ? 'غیرحاضری' : 'Absent'}</div>
            <div><strong style="color:#eab308"><bdi dir="ltr">${leavPct}%</bdi></strong> ${lang === 'urdu' ? 'چھٹی' : 'Leave'}</div>
            <div><strong>${att.length}</strong> ${lang === 'urdu' ? 'کل دن' : 'Total Days'}</div>
          </div>
          <div style="margin-bottom:8px">${grid}</div>
          <div style="font-size:10px;color:#666">${legend}</div>
        </div>`;
    }

    const isUrdu = lang === 'urdu';
    // Numbers, codes and dates stay left-to-right inside Urdu text.
    const n = (v: any) => bdi(v, 'ltr');

    const html = reportHead(lang, `${isUrdu ? 'رپورٹ' : 'Report'} - ${String(s.nameUrdu || '').trim()}`, `
        @page{margin:1.5cm}
        html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
        body{font-family:${REPORT_FONT_STACK};padding:20px;color:#333}
        .header{text-align:center;border-bottom:3px double #2F7F7F;padding-bottom:12px;margin-bottom:20px}
        .header h1{color:#2F7F7F;font-size:${isUrdu ? '24px' : '20px'}}
        .title{text-align:center;font-size:18px;font-weight:bold;margin:15px 0;color:#2F7F7F}
        table{width:100%;border-collapse:collapse;font-size:${isUrdu ? '14px' : '13px'};margin:10px 0}
        th{background:#2F7F7F;color:#fff;padding:8px;text-align:start;line-height:1.9}
        td{padding:6px 8px;border-bottom:1px solid #eee;text-align:start;line-height:1.9}
        h3{line-height:2}
        .footer{text-align:center;font-size:10px;color:#999;margin-top:30px;border-top:1px solid #ddd;padding-top:10px}
      `) + `<body>
      <div class="header"><h1>${isUrdu ? 'جامعہ اسلامیہ احیاء العلوم' : 'Jamia Islamia Ihya-ul-Uloom'}</h1>
        <p>${isUrdu ? 'حاصل پور منڈی ضلع بہاولپور' : 'Hasil Pur Mandi, District Bahawalpur'}</p></div>
      <div class="title">${isUrdu ? 'رپورٹ کارڈ' : 'Student Report Card'}</div>
      <table>
        <tr><th>${isUrdu ? 'نام' : 'Name'}</th><td dir="auto">${text(isUrdu ? s.nameUrdu : (s.nameEnglish || s.nameUrdu))}</td>
            <th>${isUrdu ? 'والد کا نام' : 'Father Name'}</th><td dir="auto">${text(isUrdu ? s.fatherNameUrdu : (s.fatherNameEng || s.fatherNameUrdu))}</td></tr>
        <tr><th>${isUrdu ? 'رول نمبر' : 'Roll No'}</th><td>${n(s.rollNo)}</td>
            <th>${isUrdu ? 'داخلہ نمبر' : 'Admission No'}</th><td>${n(s.admissionNo)}</td></tr>
        <tr><th>${isUrdu ? 'جماعت' : 'Class'}</th><td dir="auto">${text(s.class?.name)}</td>
            <th>${isUrdu ? 'حاضری' : 'Attendance'}</th><td>${n(attPct + '%')}</td></tr>
        <tr><th>${isUrdu ? 'تاریخ داخلہ' : 'Admission Date'}</th><td>${n(gregAdm)}</td>
            <th>${isUrdu ? 'تاریخ داخلہ (ہجری)' : 'Admission (Hijri)'}</th><td>${bdi(hijriAdm)}</td></tr>
      </table>
      ${(s.results || []).length > 0 ? `<h3 style="margin-top:20px;color:#2F7F7F">${isUrdu ? 'نتائج' : 'Examination Results'}</h3>
        <table><tr><th>${isUrdu ? 'امتحان' : 'Exam'}</th><th>${isUrdu ? 'تاریخ' : 'Date'}</th><th>${isUrdu ? 'کل نمبر' : 'Total'}</th><th>${isUrdu ? 'حاصل نمبر' : 'Obtained'}</th><th>${isUrdu ? 'فیصد' : '%'}</th></tr>
        ${(s.results || []).map((r: any) => `<tr><td dir="auto">${text(String(r.examType || '').replace(/_/g, ' '))}</td><td>${n(r.gregDate ? new Date(r.gregDate).toLocaleDateString() : '')}</td><td>${n(r.totalMarks)}</td><td>${n(r.obtainedMarks)}</td><td>${n(r.percentage + '%')}</td></tr>`).join('')}
        </table>` : ''}
      ${attCalendarHTML}
      <div class="footer">${isUrdu ? 'فون' : 'Phone'}: ${n('03008984650')} | ${isUrdu ? 'واٹس ایپ' : 'WhatsApp'}: ${n('03001884650')}</div>
    </body></html>`;
    await openAndPrint(html);
  };
  const [classes, setClasses] = useState<any[]>([]);
  const [promoteClassId, setPromoteClassId] = useState('');
  const [statusForm, setStatusForm] = useState({ status: '', remarks: '', completedDate: '' });

  useEffect(() => { loadStudent(); }, [id]);

  useEffect(() => {
    if (student && activeTab === 'attendance') loadAttendance();
    if (student && activeTab === 'results') loadResults();
    if (student && (activeTab === 'timeline' || activeTab === 'progress')) loadTimeline();
  }, [activeTab, student]);

  const loadStudent = async () => {
    setLoading(true);
    try {
      const [s, classList] = await Promise.all([
        window.electronAPI.students.getById(id),
        window.electronAPI.classes.getAll(),
      ]);
      const sData = s?.success ? s.data : s; setStudent(sData);
      const cArr = classList?.success ? classList.data : (Array.isArray(classList) ? classList : []); setClasses(Array.isArray(cArr) ? cArr.filter((c: any) => c.parentId) : []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const loadAttendance = async () => {
    try {
      const data = await window.electronAPI.attendance.getByStudent(id);
      const arr = data?.success ? data.data : (Array.isArray(data) ? data : []); setAttendance(Array.isArray(arr) ? arr : []);
    } catch (err) { console.error(err); }
  };

  const loadResults = async () => {
    try {
      const data = await window.electronAPI.results.getByStudent(id);
      const rArr = data?.success ? data.data : (Array.isArray(data) ? data : []); setResults(Array.isArray(rArr) ? rArr : []);
    } catch (err) { console.error(err); }
  };

  const loadTimeline = async () => {
    try {
      const data = await window.electronAPI.students.getTimeline(id);
      const tArr = data?.success ? data.data : (Array.isArray(data) ? data : []); setTimeline(Array.isArray(tArr) ? tArr : []);
    } catch (err) { console.error(err); }
  };

  const handlePromote = async () => {
    if (!promoteClassId) return;
    try {
      const res = await window.electronAPI.students.promote(id, promoteClassId);
      if (res.success) {
        addToast({ type: 'success', title: 'Promoted', message: 'Student promoted successfully' });
        loadStudent();
      } else {
        addToast({ type: 'error', title: 'Error', message: res.error });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Promotion failed' }); }
    setShowPromote(false);
    setPromoteClassId('');
  };

  const handleStatusChange = async () => {
    try {
      const res = await window.electronAPI.students.updateStatus(id, statusForm);
      if (res.success) {
        addToast({ type: 'success', title: 'Status Updated', message: 'Student status has been updated' });
        loadStudent();
      } else {
        addToast({ type: 'error', title: 'Error', message: res.error });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Status update failed' }); }
    setShowStatusChange(false);
  };

  const handleDelete = async () => {
    try {
      const res = await window.electronAPI.students.delete(id);
      if (res.success) {
        addToast({ type: 'success', title: 'Deleted', message: 'Student moved to Recycle Bin' });
        navigate('/students');
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Delete failed' }); }
    setShowDelete(false);
  };

  if (loading) return <LoadingSpinner />;
  if (!student) return <div className="text-center py-12 text-gray-500">Student not found</div>;

  const attendanceSummary = {
    present: attendance.filter((a) => a.status === 'PRESENT').length,
    absent: attendance.filter((a) => a.status === 'ABSENT').length,
    leave: attendance.filter((a) => a.status === 'LEAVE').length,
    total: attendance.length,
  };
  const attendancePercent = attendanceSummary.total > 0
    ? Math.round((attendanceSummary.present / attendanceSummary.total) * 100) : 0;

  return (
    <div>
      <PageHeader title="Student Profile" backTo="/students" actions={
        <div className="flex items-center gap-2">
          <button onClick={() => setShowPromote(true)} className="btn-outline flex items-center gap-1">
            <ArrowUpRight className="w-4 h-4" /> Promote
          </button>
          <button onClick={() => navigate(`/students/edit/${id}`)} className="btn-outline flex items-center gap-1">
            <Edit className="w-4 h-4" /> Edit
          </button>
          <button onClick={() => setShowDelete(true)} className="btn-danger flex items-center gap-1">
            <Trash2 className="w-4 h-4" /> Delete
          </button>
        </div>
      } />

      {/* Header Card */}
      <div className="card p-6 mb-6">
        <div className="flex items-start gap-6">
          <div className="w-24 h-24 rounded-xl bg-gray-100 overflow-hidden flex items-center justify-center flex-shrink-0">
            {student.photo ? (
              <img src={`local-file://${student.photo}`} alt="" className="w-full h-full object-cover" />
            ) : (
              <User className="w-10 h-10 text-gray-400" />
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-xl font-bold text-gray-900">{student.nameUrdu}</h2>
              <StatusBadge status={student.status} size="md" />
            </div>
            {student.nameEnglish && <p className="text-sm text-gray-500">{student.nameEnglish}</p>}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              <div><p className="text-xs text-gray-400">Father Name</p><p className="text-sm font-medium">{student.fatherNameUrdu}</p></div>
              <div><p className="text-xs text-gray-400">Admission No</p><p className="text-sm font-medium">{student.admissionNo}</p></div>
              <div><p className="text-xs text-gray-400">Roll No</p><p className="text-sm font-medium">{student.rollNo}</p></div>
              <div><p className="text-xs text-gray-400">Class</p><p className="text-sm font-medium">{student.class?.name || '—'}</p></div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200 mb-6">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors
              ${activeTab === tab.key
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <tab.icon className="w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Personal Information</h3>
            <div className="space-y-3">
              {[
                ['Phone', student.phone],
                ['Address', student.address],
                ['Admission (Greg)', student.admissionDateGreg ? new Date(student.admissionDateGreg).toLocaleDateString() : new Date(student.createdAt).toLocaleDateString()],
                ['Admission (Hijri)', student.admissionDateHijriDay && student.admissionDateHijriMonth ? `${student.admissionDateHijriDay} ${HIJRI_MONTH_NAMES[(student.admissionDateHijriMonth || 1) - 1]} ${student.admissionDateHijriYear || ''}` : '—'],
                ...((student.status === 'COMPLETED' || student.status === 'PARTIAL')
                  ? [[student.status === 'COMPLETED' ? 'Completion Date' : 'Leaving Date',
                      student.completedDate ? new Date(student.completedDate).toLocaleDateString() : '—']]
                  : []),
                ['Remarks', student.remarks],
              ].map(([label, value]) => (
                <div key={label as string} className="flex items-start">
                  <span className="text-xs text-gray-400 w-32 flex-shrink-0">{label}</span>
                  <span className="text-sm text-gray-700">{value || '—'}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Quick Stats</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Attendance Rate</span>
                <span className="text-lg font-bold text-primary">{attendancePercent}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Total Results</span>
                <span className="text-lg font-bold text-gray-800">{results.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Status</span>
                <StatusBadge status={student.status} />
              </div>
              <button
                onClick={() => { setStatusForm({ status: '', remarks: '', completedDate: '' }); setShowStatusChange(true); }}
                className="w-full btn-outline text-sm mt-2"
              >
                Change Status
              </button>
            </div>
          </div>
          {student.promotions?.length > 0 && (
            <div className="card p-5 md:col-span-2">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Promotion History</h3>
              <div className="space-y-2">
                {student.promotions.map((p: any, idx: number) => (
                  <div key={idx} className="flex items-center gap-3 text-sm py-2 border-b border-gray-50 last:border-0">
                    <span className="text-gray-400">{new Date(p.createdAt).toLocaleDateString()}</span>
                    <span className="text-gray-600">{p.fromClass?.name}</span>
                    <ArrowUpRight className="w-3 h-3 text-primary" />
                    <span className="font-medium text-gray-800">{p.toClass?.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="card p-5">
          <div className="flex items-center gap-6 mb-6">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-sm">Present: <strong>{attendanceSummary.present}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <XCircle className="w-4 h-4 text-red-500" />
              <span className="text-sm">Absent: <strong>{attendanceSummary.absent}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-orange-500" />
              <span className="text-sm">Leave: <strong>{attendanceSummary.leave}</strong></span>
            </div>
            <div className="ml-auto text-sm text-gray-500">
              Attendance: <strong className="text-primary">{attendancePercent}%</strong>
            </div>
          </div>
          {attendance.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>Hijri Date</th><th>Gregorian Date</th><th>Status</th><th>Remarks</th></tr></thead>
                <tbody>
                  {attendance.map((a: any) => (
                    <tr key={a.id}>
                      <td className="text-gray-700">{a.hijriDay}/{a.hijriMonth}/{a.hijriYear}</td>
                      <td className="text-gray-500">{new Date(a.gregDate).toLocaleDateString()}</td>
                      <td><StatusBadge status={a.status} /></td>
                      <td className="text-gray-500 text-xs">{a.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-sm text-gray-400">No attendance records yet</div>
          )}
        </div>
      )}

      {activeTab === 'results' && (
        <div className="card p-5">
          {results.length > 0 ? (
            <>
              <div className="overflow-x-auto mb-6">
                <table className="data-table">
                  <thead><tr><th>Exam Type</th><th>Total</th><th>Obtained</th><th>Percentage</th><th>Remarks</th></tr></thead>
                  <tbody>
                    {results.map((r: any) => (
                      <tr key={r.id}>
                        <td className="font-medium">{r.examType.replace(/_/g, ' ')}</td>
                        <td>{r.totalMarks}</td>
                        <td>{r.obtainedMarks}</td>
                        <td><span className={`font-semibold ${r.percentage >= 50 ? 'text-green-600' : 'text-red-500'}`}>{r.percentage}%</span></td>
                        <td className="text-gray-500 text-xs">{r.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={results}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="examType" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="percentage" name="Percentage">
                    {results.map((r: any, i: number) => (
                      <Cell key={i} fill={r.percentage >= 50 ? '#7A9E7E' : '#DC3545'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </>
          ) : (
            <div className="text-center py-8 text-sm text-gray-400">No results recorded yet</div>
          )}
        </div>
      )}

      {activeTab === 'progress' && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Academic Progress</h3>
          {results.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={results}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="examType" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="percentage" stroke="#2F7F7F" strokeWidth={2} dot={{ fill: '#2F7F7F' }} name="Score %" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center py-8 text-sm text-gray-400">Not enough data for progress graph</div>
          )}
        </div>
      )}

      {activeTab === 'timeline' && (
        <div className="card p-5">
          {timeline.length > 0 ? (
            <div className="space-y-4">
              {timeline.map((entry: any, idx: number) => (
                <div key={idx} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-primary" />
                    {idx < timeline.length - 1 && <div className="w-0.5 flex-1 bg-gray-200 mt-1" />}
                  </div>
                  <div className="pb-4">
                    <p className="text-sm font-medium text-gray-800">{entry.action}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{entry.details}</p>
                    <p className="text-xs text-gray-400 mt-1">{new Date(entry.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-sm text-gray-400">No timeline events</div>
          )}
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Generate Reports</h3>
          <div className="mb-4">
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input type="checkbox" checked={includeAttendance} onChange={(e) => setIncludeAttendance(e.target.checked)}
                className="rounded border-gray-300 text-primary" />
              Include attendance visualization in report
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => generateReport('urdu')}
              className="card p-6 text-center hover:shadow-md transition-shadow border-2 border-transparent hover:border-primary/30"
            >
              <FileText className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="font-semibold text-gray-800">اردو رپورٹ</p>
              <p className="text-xs text-gray-400 mt-1">Generate Urdu Report</p>
            </button>
            <button
              onClick={() => generateReport('english')}
              className="card p-6 text-center hover:shadow-md transition-shadow border-2 border-transparent hover:border-primary/30"
            >
              <FileText className="w-8 h-8 text-secondary mx-auto mb-2" />
              <p className="font-semibold text-gray-800">English Report</p>
              <p className="text-xs text-gray-400 mt-1">Generate English Report</p>
            </button>
          </div>
        </div>
      )}

      {/* Promote Dialog */}
      {showPromote && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowPromote(false)} />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Promote Student</h3>
            <p className="text-sm text-gray-500 mb-3">Current Class: <strong>{student.class?.name}</strong></p>
            <select
              value={promoteClassId}
              onChange={(e) => setPromoteClassId(e.target.value)}
              className="input-field mb-4"
            >
              <option value="">Select New Class</option>
              {classes.filter((c: any) => c.id !== student.classId).map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowPromote(false)} className="btn-outline">Cancel</button>
              <button onClick={handlePromote} disabled={!promoteClassId} className="btn-primary">Promote</button>
            </div>
          </div>
        </div>
      )}

      {/* Status Change Dialog */}
      {showStatusChange && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowStatusChange(false)} />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Change Student Status</h3>
            <select
              value={statusForm.status}
              onChange={(e) => setStatusForm((prev) => ({ ...prev, status: e.target.value }))}
              className="input-field mb-3"
            >
              <option value="">Select Status</option>
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
              <option value="PARTIAL">Partially Completed</option>
            </select>
            {(statusForm.status === 'COMPLETED' || statusForm.status === 'PARTIAL') && (
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {statusForm.status === 'COMPLETED' ? 'Completion Date' : 'Leaving Date'}
                </label>
                <input
                  type="date"
                  value={statusForm.completedDate}
                  onChange={(e) => setStatusForm((prev) => ({ ...prev, completedDate: e.target.value }))}
                  className="input-field"
                />
              </div>
            )}
            <textarea
              value={statusForm.remarks}
              onChange={(e) => setStatusForm((prev) => ({ ...prev, remarks: e.target.value }))}
              className="input-field mb-4 min-h-[60px]"
              placeholder="Remarks..."
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowStatusChange(false)} className="btn-outline">Cancel</button>
              <button onClick={handleStatusChange} disabled={!statusForm.status} className="btn-primary">Update</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showDelete}
        title="Delete Student"
        message={`Are you sure you want to delete "${student.nameUrdu}"? This will move them to the Recycle Bin.`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </div>
  );
}
