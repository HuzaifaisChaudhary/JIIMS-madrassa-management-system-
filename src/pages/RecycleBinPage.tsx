import { unwrap } from '../utils/api';
import { useEffect, useState } from 'react';
import {
  Trash2, RotateCcw, User, GraduationCap, AlertTriangle,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import EmptyState from '../components/shared/EmptyState';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import { useAppStore } from '../store/useAppStore';

export default function RecycleBinPage() {
  const { addToast } = useAppStore();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'student' | 'teacher'>('all');
  const [restoreTarget, setRestoreTarget] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  useEffect(() => { loadItems(); }, []);

  const loadItems = async () => {
    setLoading(true);
    try {
      const data = await window.electronAPI.recycleBin.getAll();
      const iArr = data?.success ? data.data : (Array.isArray(data) ? data : []); setItems(Array.isArray(iArr) ? iArr : []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const handleRestore = async () => {
    if (!restoreTarget) return;
    try {
      const res = await window.electronAPI.recycleBin.restore(restoreTarget.id);
      if (res.success) {
        addToast({ type: 'success', title: 'Restored', message: `${restoreTarget.entityName} has been restored` });
        loadItems();
      } else {
        addToast({ type: 'error', title: 'Error', message: res.error });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Restore failed' }); }
    setRestoreTarget(null);
  };

  const handlePermanentDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await window.electronAPI.recycleBin.permanentDelete(deleteTarget.id);
      if (res.success) {
        addToast({ type: 'success', title: 'Permanently Deleted', message: 'Item permanently removed' });
        loadItems();
      } else {
        addToast({ type: 'error', title: 'Error', message: res.error });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Delete failed' }); }
    setDeleteTarget(null);
  };

  const filtered = items.filter((item) => {
    if (filter === 'all') return true;
    return item.entityType === filter;
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader title="Recycle Bin" subtitle={`${items.length} deleted items`} />

      {/* Info */}
      <div className="card p-4 mb-6 bg-yellow-50/50 border-yellow-200">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-yellow-800">
            Deleted students and teachers are stored here. You can restore them or permanently delete them. Permanent deletion removes all associated data including attendance, results, and promotions.
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-6">
        {(['all', 'student', 'teacher'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${filter === f ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            {f === 'all' ? 'All' : f === 'student' ? 'Students' : 'Teachers'}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Trash2 className="w-8 h-8 text-gray-400" />}
          title="Recycle Bin is Empty"
          description="Deleted items will appear here"
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div key={item.id} className="card p-4 flex items-center justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center
                  ${item.entityType === 'student' ? 'bg-primary/10' : 'bg-secondary/10'}`}>
                  {item.entityType === 'student'
                    ? <User className="w-5 h-5 text-primary" />
                    : <GraduationCap className="w-5 h-5 text-secondary" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">{item.entityName}</p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-xs text-gray-400 capitalize">{item.entityType}</span>
                    <span className="text-xs text-gray-400">
                      Deleted: {new Date(item.deletedAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setRestoreTarget(item)}
                  className="btn-outline text-xs flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Restore
                </button>
                <button
                  onClick={() => setDeleteTarget(item)}
                  className="btn-danger text-xs flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Delete Forever
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!restoreTarget}
        title="Restore Item"
        message={`Restore "${restoreTarget?.entityName}" back to the system?`}
        confirmLabel="Restore"
        variant="info"
        onConfirm={handleRestore}
        onCancel={() => setRestoreTarget(null)}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Permanently Delete"
        message={`Permanently delete "${deleteTarget?.entityName}"? This will remove ALL associated data and cannot be undone.`}
        confirmLabel="Delete Forever"
        variant="danger"
        onConfirm={handlePermanentDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
