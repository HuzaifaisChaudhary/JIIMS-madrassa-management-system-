import { unwrap } from '../utils/api';
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  GraduationCap, Edit, Trash2, Calendar, BookOpen, User,
  CheckCircle, XCircle, AlertCircle, Phone, MapPin, CreditCard,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import StatusBadge from '../components/shared/StatusBadge';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import { useAppStore } from '../store/useAppStore';

const TABS = [
  { key: 'overview', label: 'Overview', icon: User },
  { key: 'attendance', label: 'Attendance', icon: Calendar },
  { key: 'classes', label: 'Assigned Classes', icon: BookOpen },
];

export default function TeacherProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const [teacher, setTeacher] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [attendance, setAttendance] = useState<any[]>([]);
  const [showDelete, setShowDelete] = useState(false);

  useEffect(() => { loadTeacher(); }, [id]);
  useEffect(() => {
    if (teacher && activeTab === 'attendance') loadAttendance();
  }, [activeTab, teacher]);

  const loadTeacher = async () => {
    setLoading(true);
    try {
      const t = await window.electronAPI.teachers.getById(id);
      const tData = t?.success ? t.data : t; setTeacher(tData);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const loadAttendance = async () => {
    try {
      const data = await window.electronAPI.attendance.getTeacherAttendance(id);
      const attArr = data?.success ? data.data : (Array.isArray(data) ? data : []); setAttendance(Array.isArray(attArr) ? attArr : []);
    } catch (err) { console.error(err); }
  };

  const handleDelete = async () => {
    try {
      const res = await window.electronAPI.teachers.delete(id);
      if (res.success) {
        addToast({ type: 'success', title: 'Deleted', message: 'Teacher moved to Recycle Bin' });
        navigate('/teachers');
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Delete failed' }); }
    setShowDelete(false);
  };

  if (loading) return <LoadingSpinner />;
  if (!teacher) return <div className="text-center py-12 text-gray-500">Teacher not found</div>;

  const typeLabel = teacher.type === 'HIFZ_TEACHER' ? 'Hifz Teacher' : 'Dars-e-Nizami Teacher';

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
      <PageHeader title="Teacher Profile" backTo="/teachers" actions={
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(`/teachers/edit/${id}`)} className="btn-outline flex items-center gap-1">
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
            {teacher.photo ? (
              <img src={`local-file://${teacher.photo}`} alt="" className="w-full h-full object-cover" />
            ) : (
              <GraduationCap className="w-10 h-10 text-gray-400" />
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-xl font-bold text-gray-900">{teacher.nameUrdu}</h2>
              <span className="text-xs px-2.5 py-1 rounded-full bg-secondary/10 text-secondary font-medium">{typeLabel}</span>
            </div>
            {teacher.nameEnglish && <p className="text-sm text-gray-500">{teacher.nameEnglish}</p>}
            <div className="flex items-center gap-6 mt-4 text-sm text-gray-600">
              <div className="flex items-center gap-1.5"><CreditCard className="w-4 h-4 text-gray-400" /> {teacher.cnic}</div>
              {teacher.phone && <div className="flex items-center gap-1.5"><Phone className="w-4 h-4 text-gray-400" /> {teacher.phone}</div>}
              {teacher.address && <div className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-gray-400" /> {teacher.address}</div>}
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
              ${activeTab === tab.key ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <tab.icon className="w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Personal Information</h3>
            <div className="space-y-3">
              {[
                ['CNIC', teacher.cnic],
                ['Phone', teacher.phone],
                ['Address', teacher.address],
                ['Subject', teacher.subjects],
                ['Type', typeLabel],
                ['Joined', new Date(teacher.createdAt).toLocaleDateString()],
              ].map(([label, value]) => (
                <div key={label as string} className="flex items-start">
                  <span className="text-xs text-gray-400 w-24 flex-shrink-0">{label}</span>
                  <span className="text-sm text-gray-700">{value || '—'}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Attendance Summary</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Attendance Rate</span>
                <span className="text-lg font-bold text-primary">{attendancePercent}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Total Days</span>
                <span className="text-lg font-bold text-gray-800">{attendanceSummary.total}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Assigned Classes</span>
                <span className="text-lg font-bold text-gray-800">{teacher.classAssignments?.length || 0}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Attendance */}
      {activeTab === 'attendance' && (
        <div className="card p-5">
          <div className="flex items-center gap-6 mb-6">
            <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-500" /><span className="text-sm">Present: <strong>{attendanceSummary.present}</strong></span></div>
            <div className="flex items-center gap-2"><XCircle className="w-4 h-4 text-red-500" /><span className="text-sm">Absent: <strong>{attendanceSummary.absent}</strong></span></div>
            <div className="flex items-center gap-2"><AlertCircle className="w-4 h-4 text-orange-500" /><span className="text-sm">Leave: <strong>{attendanceSummary.leave}</strong></span></div>
            <div className="ml-auto text-sm text-gray-500">Rate: <strong className="text-primary">{attendancePercent}%</strong></div>
          </div>
          {attendance.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>Hijri Date</th><th>Gregorian Date</th><th>Status</th><th>Remarks</th></tr></thead>
                <tbody>
                  {attendance.map((a: any) => (
                    <tr key={a.id}>
                      <td>{a.hijriDay}/{a.hijriMonth}/{a.hijriYear}</td>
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

      {/* Assigned Classes */}
      {activeTab === 'classes' && (
        <div className="card p-5">
          {teacher.classAssignments?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {teacher.classAssignments.map((ct: any) => (
                <div key={ct.id} className="card p-4 border-l-4 border-l-primary">
                  <h4 className="font-semibold text-gray-800">{ct.class?.name || 'Unknown Class'}</h4>
                  <p className="text-xs text-gray-400 mt-1">{ct.class?.type === 'HIFZ' ? 'Hifz ul Quran' : 'Dars-e-Nizami'}</p>
                  <p className="text-xs text-gray-500 mt-2">Students: {ct.class?._count?.students || 0}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-sm text-gray-400">No classes assigned</div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={showDelete} title="Delete Teacher"
        message={`Are you sure you want to delete "${teacher.nameUrdu}"? This will move them to the Recycle Bin.`}
        confirmLabel="Delete" variant="danger" onConfirm={handleDelete} onCancel={() => setShowDelete(false)}
      />
    </div>
  );
}
