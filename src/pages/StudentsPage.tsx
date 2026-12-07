import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, Filter, Eye, Edit, Trash2, User, BookOpen } from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import StatusBadge from '../components/shared/StatusBadge';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import EmptyState from '../components/shared/EmptyState';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import { useAppStore } from '../store/useAppStore';

/** Safely pull the array out of any IPC response shape */
function getArray(res: any): any[] {
  if (!res) return [];
  // { success: true, data: { students: [...] } }
  if (res?.success && res?.data?.students) return res.data.students;
  // { success: true, data: [...] }
  if (res?.success && Array.isArray(res?.data)) return res.data;
  // { students: [...] }
  if (res?.students && Array.isArray(res.students)) return res.students;
  // direct array
  if (Array.isArray(res)) return res;
  return [];
}

export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addToast } = useAppStore();

  const [students, setStudents] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState(searchParams.get('classId') || '');
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') || 'ACTIVE');
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([
        window.electronAPI.students.getAll(),
        window.electronAPI.classes.getAll(),
      ]);
      setStudents(getArray(sRes));
      // Classes come as flat array
      const cData = cRes?.success ? cRes.data : (Array.isArray(cRes) ? cRes : []);
      setClasses(Array.isArray(cData) ? cData : []);
    } catch (err) {
      console.error('Load students error:', err);
      setStudents([]);
      setClasses([]);
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await window.electronAPI.students.delete(deleteTarget.id);
      if (res?.success) {
        addToast({ type: 'success', title: 'Student Deleted', message: `${deleteTarget.nameUrdu} moved to Recycle Bin` });
        loadData();
      } else {
        addToast({ type: 'error', title: 'Error', message: res?.error || 'Delete failed' });
      }
    } catch {
      addToast({ type: 'error', title: 'Error', message: 'Failed to delete student' });
    }
    setDeleteTarget(null);
  };

  const subclasses = classes.filter((c: any) => c.parentId);

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    const matchSearch = !search ||
      s.nameUrdu?.toLowerCase().includes(q) ||
      s.nameEnglish?.toLowerCase().includes(q) ||
      s.fatherNameUrdu?.toLowerCase().includes(q) ||
      s.admissionNo?.toLowerCase().includes(q) ||
      s.rollNo?.toLowerCase().includes(q) ||
      s.phone?.includes(search);
    const matchClass = !filterClass || s.classId === filterClass;
    const matchStatus = !filterStatus || s.status === filterStatus;
    return matchSearch && matchClass && matchStatus;
  });

  const orphanCount = students.filter((s) => s.classId && !s.class).length;

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader title="Students" subtitle={`${filtered.length} shown · ${students.length} total records`}
        actions={<button onClick={() => navigate('/students/add')} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Student</button>} />

      {orphanCount > 0 && (
        <div className="card p-4 mb-4 border-l-4 border-l-amber-500 bg-amber-50">
          <p className="text-sm font-medium text-amber-900">
            {orphanCount} student{orphanCount === 1 ? '' : 's'} linked to a class that no longer exists
          </p>
          <p className="text-xs text-amber-800 mt-1">
            Their records are safe and listed under "Class no longer exists" below. Open each one with Edit and choose their current class.
          </p>
        </div>
      )}

      <div className="card p-4 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Search by name, admission no, phone..." value={search}
              onChange={(e) => setSearch(e.target.value)} className="input-field pl-9" />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} className="input-field w-[180px]">
              <option value="">All Classes</option>
              {subclasses.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input-field w-[180px]">
              <option value="ACTIVE">Active Students</option>
              <option value="">All Students</option>
              <option value="COMPLETED">Passed Out (Completed)</option>
              <option value="PARTIAL">Partially Completed</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<User className="w-8 h-8 text-gray-400" />} title="No students found"
          description={search || filterClass || filterStatus ? 'Try adjusting your filters' : 'Add your first student to get started'}
          action={!search && !filterClass && !filterStatus ? <button onClick={() => navigate('/students/add')} className="btn-primary">Add Student</button> : undefined} />
      ) : (
        <div className="space-y-4">
          {(() => {
            // Group students by class
            const groups: Record<string, { className: string; classType: string; students: any[] }> = {};
            filtered.forEach((s) => {
              // All students whose class row is missing go into one group.
              const key = s.class ? s.classId : '__missing_class__';
              if (!groups[key]) groups[key] = { className: s.class?.name || 'Class no longer exists', classType: s.class?.type || '', students: [] };
              groups[key].students.push(s);
            });
            const classColors = ['border-l-[#2F7F7F]', 'border-l-[#7A9E7E]', 'border-l-[#5BA3A3]', 'border-l-[#3D9494]', 'border-l-[#A3C4A3]'];
            return Object.entries(groups).map(([key, group], gIdx) => (
              <div key={key} className={`card overflow-hidden border-l-4 ${classColors[gIdx % classColors.length]}`}>
                <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-b">
                  <div className="flex items-center gap-3">
                    <BookOpen className="w-4 h-4 text-primary" />
                    <span className="font-semibold text-gray-800">{group.className}</span>
                    {group.classType && <span className="text-xs text-gray-400">({group.classType === 'HIFZ' ? 'Hifz' : 'Dars'})</span>}
                  </div>
                  <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-medium">{group.students.length} students</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead><tr><th>Photo</th><th>Name</th><th>Father Name</th><th>Roll No</th><th>Adm. No</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {group.students.map((student) => (
                        <tr key={student.id}>
                          <td><div className="w-9 h-9 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center">
                            {student.photo ? <img src={`local-file://${student.photo}`} alt="" className="w-full h-full object-cover" /> : <User className="w-4 h-4 text-gray-400" />}
                          </div></td>
                          <td><p className="font-medium text-gray-800">{student.nameUrdu}</p>{student.nameEnglish && <p className="text-xs text-gray-400">{student.nameEnglish}</p>}</td>
                          <td className="text-gray-600">{student.fatherNameUrdu}</td>
                          <td className="text-gray-600">{student.rollNo}</td>
                          <td className="text-gray-600">{student.admissionNo}</td>
                          <td><StatusBadge status={student.status} /></td>
                          <td><div className="flex items-center gap-1">
                            <button onClick={() => navigate(`/students/${student.id}`)} className="btn-icon"><Eye className="w-4 h-4 text-gray-500 hover:text-primary" /></button>
                            <button onClick={() => navigate(`/students/edit/${student.id}`)} className="btn-icon"><Edit className="w-4 h-4 text-gray-500 hover:text-primary" /></button>
                            <button onClick={() => setDeleteTarget(student)} className="btn-icon"><Trash2 className="w-4 h-4 text-gray-500 hover:text-red-500" /></button>
                          </div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ));
          })()}
        </div>
      )}

      <ConfirmDialog open={!!deleteTarget} title="Delete Student" message={`Delete "${deleteTarget?.nameUrdu}"? This moves them to Recycle Bin.`}
        confirmLabel="Delete" variant="danger" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}
