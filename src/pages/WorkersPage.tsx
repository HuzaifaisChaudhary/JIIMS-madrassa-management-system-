import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Edit, Trash2, Wrench, Users } from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import EmptyState from '../components/shared/EmptyState';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import { useAppStore } from '../store/useAppStore';

function extract(res: any) {
  if (res?.success && Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res)) return res;
  return [];
}

export default function WorkersPage() {
  const navigate = useNavigate();
  const { addToast } = useAppStore();
  const [workers, setWorkers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  useEffect(() => { loadWorkers(); }, []);

  const loadWorkers = async () => {
    setLoading(true);
    try {
      const res = await window.electronAPI.workers.getAll();
      setWorkers(extract(res));
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await window.electronAPI.workers.delete(deleteTarget.id);
      if (res?.success) {
        addToast({ type: 'success', title: 'Worker Deleted', message: `${deleteTarget.name} moved to Recycle Bin` });
        loadWorkers();
      } else { addToast({ type: 'error', title: 'Error', message: res?.error }); }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Delete failed' }); }
    setDeleteTarget(null);
  };

  const filtered = workers.filter((w) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return w.name?.toLowerCase().includes(q) || w.cnic?.includes(search) || w.phone?.includes(search) || w.designation?.toLowerCase().includes(q);
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader title="Workers & Staff" subtitle={`${workers.length} total workers`}
        actions={<button onClick={() => navigate('/workers/add')} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Worker</button>} />

      <div className="card p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search by name, CNIC, phone, designation..." value={search}
            onChange={(e) => setSearch(e.target.value)} className="input-field pl-9" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Wrench className="w-8 h-8 text-gray-400" />} title="No workers found"
          description={search ? 'Try adjusting your search' : 'Add your first worker to get started'}
          action={!search ? <button onClick={() => navigate('/workers/add')} className="btn-primary">Add Worker</button> : undefined} />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Photo</th><th>Name</th><th>CNIC</th><th>Phone</th><th>Designation</th><th>Joining Date</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map((w) => (
                  <tr key={w.id}>
                    <td><div className="w-9 h-9 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center">
                      {w.photo ? <img src={`local-file://${w.photo}`} alt="" className="w-full h-full object-cover" /> : <Wrench className="w-4 h-4 text-gray-400" />}
                    </div></td>
                    <td className="font-medium text-gray-800">{w.name}</td>
                    <td className="text-gray-600">{w.cnic || '—'}</td>
                    <td className="text-gray-600">{w.phone || '—'}</td>
                    <td><span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{w.designation || '—'}</span></td>
                    <td className="text-gray-500 text-xs">{w.joiningDate || '—'}</td>
                    <td><div className="flex items-center gap-1">
                      <button onClick={() => navigate(`/workers/edit/${w.id}`)} className="btn-icon"><Edit className="w-4 h-4 text-gray-500 hover:text-primary" /></button>
                      <button onClick={() => setDeleteTarget(w)} className="btn-icon"><Trash2 className="w-4 h-4 text-gray-500 hover:text-red-500" /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog open={!!deleteTarget} title="Delete Worker" message={`Delete "${deleteTarget?.name}"? This moves them to Recycle Bin.`}
        confirmLabel="Delete" variant="danger" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}
