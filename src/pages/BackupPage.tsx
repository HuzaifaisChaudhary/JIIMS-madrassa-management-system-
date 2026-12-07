import { unwrap } from '../utils/api';
import { useEffect, useState } from 'react';
import {
  HardDrive, Download, Upload, Trash2, Plus, Loader2, Clock,
  FileArchive, AlertTriangle,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import EmptyState from '../components/shared/EmptyState';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import { useAppStore } from '../store/useAppStore';

export default function BackupPage() {
  const { addToast } = useAppStore();
  const [backups, setBackups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  useEffect(() => { loadBackups(); }, []);

  const loadBackups = async () => {
    setLoading(true);
    try {
      const list = await window.electronAPI.backup.getList();
      const bArr = list?.success ? list.data : (Array.isArray(list) ? list : []); setBackups(Array.isArray(bArr) ? bArr : []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const handleRestoreFromFile = async () => {
    try {
      const result = await window.electronAPI.backup.selectFile();
      let filePath: string | null = null;
      if (typeof result === 'string') filePath = result;
      else if (result?.success && typeof result.data === 'string') filePath = result.data;
      else if (result?.filePaths?.[0]) filePath = result.filePaths[0];

      if (!filePath) return;

      const confirmRestore = window.confirm(
        `Restore from:\n${filePath}\n\nThis will replace ALL current data. Continue?`
      );
      if (!confirmRestore) return;

      const res = await window.electronAPI.backup.restore(filePath);
      if (res?.success) {
        addToast({ type: 'success', title: 'Restored', message: 'Backup restored. Application will reload.' });
        setTimeout(() => window.location.reload(), 2000);
      } else {
        addToast({ type: 'error', title: 'Error', message: res?.error || 'Restore failed' });
      }
    } catch (e: any) {
      addToast({ type: 'error', title: 'Error', message: e.message || 'Restore failed' });
    }
  };

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await window.electronAPI.backup.create();
      if (res.success) {
        addToast({ type: 'success', title: 'Backup Created', message: 'System backup completed successfully' });
        loadBackups();
      } else {
        addToast({ type: 'error', title: 'Error', message: res.error });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Backup creation failed' }); }
    setCreating(false);
  };

  const handleRestore = async () => {
    if (!restoreTarget) return;
    try {
      const res = await window.electronAPI.backup.restore(restoreTarget.path);
      if (res.success) {
        addToast({ type: 'success', title: 'Backup Restored', message: 'System restored from backup. Application will reload.' });
      } else {
        addToast({ type: 'error', title: 'Error', message: res.error });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Restore failed' }); }
    setRestoreTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await window.electronAPI.backup.delete(deleteTarget.path);
      if (res.success) {
        addToast({ type: 'success', title: 'Deleted', message: 'Backup file deleted' });
        loadBackups();
      } else {
        addToast({ type: 'error', title: 'Error', message: res.error });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Delete failed' }); }
    setDeleteTarget(null);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Backup & Restore"
        subtitle={`${backups.length} backups available (auto-backup at 8:00 PM daily, last 30 kept)`}
        actions={
          <div className="flex gap-2">
            <button onClick={handleRestoreFromFile} className="btn-outline flex items-center gap-2">
              <Upload className="w-4 h-4" /> Restore from File
            </button>
            <button onClick={handleCreate} disabled={creating} className="btn-primary flex items-center gap-2">
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Backup
            </button>
          </div>
        }
      />

      {/* Info Card */}
      <div className="card p-4 mb-6 bg-blue-50/50 border-blue-200">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-blue-800">Backup includes database, uploads, and settings</p>
            <p className="text-xs text-blue-600 mt-0.5">Restoring a backup will replace all current data. The system keeps the last 30 backups automatically.</p>
          </div>
        </div>
      </div>

      {backups.length === 0 ? (
        <EmptyState
          icon={<HardDrive className="w-8 h-8 text-gray-400" />}
          title="No Backups Found"
          description="Create your first backup to protect your data"
          action={<button onClick={handleCreate} className="btn-primary">Create Backup Now</button>}
        />
      ) : (
        <div className="space-y-3">
          {backups.map((backup, idx) => (
            <div key={idx} className="card p-4 flex items-center justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FileArchive className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">{backup.name}</p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(backup.createdAt).toLocaleString()}
                    </span>
                    <span className="text-xs text-gray-400">{formatSize(backup.size)}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setRestoreTarget(backup)}
                  className="btn-outline text-xs flex items-center gap-1"
                >
                  <Upload className="w-3 h-3" /> Restore
                </button>
                <button
                  onClick={() => setDeleteTarget(backup)}
                  className="btn-icon"
                >
                  <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!restoreTarget}
        title="Restore Backup"
        message={`Restoring "${restoreTarget?.name}" will replace ALL current data. This action cannot be undone. Are you sure?`}
        confirmLabel="Restore"
        variant="warning"
        onConfirm={handleRestore}
        onCancel={() => setRestoreTarget(null)}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Backup"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
