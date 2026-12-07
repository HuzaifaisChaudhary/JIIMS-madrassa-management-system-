import { unwrap } from '../utils/api';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Edit, Trash2, GraduationCap } from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import EmptyState from '../components/shared/EmptyState';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import { useAppStore } from '../store/useAppStore';

export default function TeachersPage() {
  const navigate = useNavigate();
  const { addToast } = useAppStore();
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [stats, setStats] = useState<any>({});

  useEffect(() => { loadTeachers(); loadStats(); }, []);

  const loadStats = async () => {
    try {
      const res = await window.electronAPI.teachers.stats?.();
      const d = res?.success ? res.data : {};
      setStats(d || {});
    } catch {}
  };

  const loadTeachers = async () => {
    setLoading(true);
    try {
      const data = await window.electronAPI.teachers.getAll();
      const tArr = data?.success ? data.data : (Array.isArray(data) ? data : []); setTeachers(Array.isArray(tArr) ? tArr : []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await window.electronAPI.teachers.delete(deleteTarget.id);
      if (res.success) {
        addToast({ type: 'success', title: 'Teacher Deleted', message: `${deleteTarget.nameUrdu} moved to Recycle Bin` });
        loadTeachers();
      } else {
        addToast({ type: 'error', title: 'Error', message: res.error });
      }
    } catch {
      addToast({ type: 'error', title: 'Error', message: 'Failed to delete teacher' });
    }
    setDeleteTarget(null);
  };

  const filtered = teachers.filter((t) => {
    const matchSearch = !search ||
      t.nameUrdu?.toLowerCase().includes(search.toLowerCase()) ||
      t.nameEnglish?.toLowerCase().includes(search.toLowerCase()) ||
      t.cnic?.includes(search) ||
      t.phone?.includes(search);
    const matchType = !filterType || t.type === filterType;
    return matchSearch && matchType;
  });

  const typeLabel = (type: string) => type === 'HIFZ_TEACHER' ? 'Hifz Teacher' : 'Dars-e-Nizami Teacher';

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Teachers"
        subtitle={`${teachers.length} total teachers`}
        actions={
          <button onClick={() => navigate('/teachers/add')} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Teacher
          </button>
        }
      />

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-4"><p className="text-2xl font-bold text-gray-900">{stats.total || teachers.length}</p><p className="text-xs text-gray-500 mt-1">Total Teachers</p></div>
        <div className="card p-4"><p className="text-2xl font-bold text-primary">{stats.hifz || 0}</p><p className="text-xs text-gray-500 mt-1">Hifz Teachers</p></div>
        <div className="card p-4"><p className="text-2xl font-bold text-secondary">{stats.dars || 0}</p><p className="text-xs text-gray-500 mt-1">Dars-e-Nizami Teachers</p></div>
      </div>

      <div className="card p-4 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, CNIC, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9"
            />
          </div>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="input-field w-[200px]">
            <option value="">All Types</option>
            <option value="HIFZ_TEACHER">Hifz Teacher</option>
            <option value="DARS_TEACHER">Dars-e-Nizami Teacher</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="w-8 h-8 text-gray-400" />}
          title="No teachers found"
          description={search || filterType ? 'Try adjusting your filters' : 'Add your first teacher to get started'}
          action={!search && !filterType ? <button onClick={() => navigate('/teachers/add')} className="btn-primary">Add Teacher</button> : undefined}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Photo</th><th>Name</th><th>CNIC</th><th>Phone</th><th>Type</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} className="group">
                    <td>
                      <div className="w-9 h-9 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center">
                        {t.photo ? (
                          <img src={`local-file://${t.photo}`} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <GraduationCap className="w-4 h-4 text-gray-400" />
                        )}
                      </div>
                    </td>
                    <td>
                      <p className="font-medium text-gray-800">{t.nameUrdu}</p>
                      {t.nameEnglish && <p className="text-xs text-gray-400">{t.nameEnglish}</p>}
                    </td>
                    <td className="text-gray-600">{t.cnic}</td>
                    <td className="text-gray-600">{t.phone || '—'}</td>
                    <td><span className="text-xs px-2 py-0.5 rounded-full bg-secondary/10 text-secondary font-medium">{typeLabel(t.type)}</span></td>
                    <td>
                      <div className="flex items-center gap-1">
                        <button onClick={() => navigate(`/teachers/${t.id}`)} className="btn-icon" title="View"><Eye className="w-4 h-4 text-gray-500 hover:text-primary" /></button>
                        <button onClick={() => navigate(`/teachers/edit/${t.id}`)} className="btn-icon" title="Edit"><Edit className="w-4 h-4 text-gray-500 hover:text-primary" /></button>
                        <button onClick={() => setDeleteTarget(t)} className="btn-icon" title="Delete"><Trash2 className="w-4 h-4 text-gray-500 hover:text-red-500" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Teacher"
        message={`Are you sure you want to delete "${deleteTarget?.nameUrdu}"? This will move them to the Recycle Bin.`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
