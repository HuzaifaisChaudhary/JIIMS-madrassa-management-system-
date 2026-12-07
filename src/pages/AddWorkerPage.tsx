import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, Loader2 } from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import PhotoUploader from '../components/shared/PhotoUploader';
import { useAppStore } from '../store/useAppStore';

export default function AddWorkerPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  const { addToast } = useAppStore();

  const [form, setForm] = useState({
    name: '', phone: '', cnic: '', address: '', photo: null as string | null,
    designation: '', joiningDate: '', remarks: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (isEdit) loadWorker(); }, [id]);

  const loadWorker = async () => {
    try {
      const res = await window.electronAPI.workers.getById(id);
      const w = res?.success ? res.data : res;
      if (w) setForm({
        name: w.name || '', phone: w.phone || '', cnic: w.cnic || '', address: w.address || '',
        photo: w.photo || null, designation: w.designation || '', joiningDate: w.joiningDate || '', remarks: w.remarks || '',
      });
    } catch (err) { console.error(err); }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const submitData = { ...form, photo: typeof form.photo === 'string' ? form.photo : null };
      const res = isEdit
        ? await window.electronAPI.workers.update(id, submitData)
        : await window.electronAPI.workers.create(submitData);
      if (res?.success) {
        addToast({ type: 'success', title: isEdit ? 'Updated' : 'Added', message: `${form.name} saved` });
        navigate('/workers');
      } else { addToast({ type: 'error', title: 'Error', message: res?.error }); }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Save failed' }); }
    setSaving(false);
  };

  const u = (field: string, value: any) => {
    setForm((p) => ({ ...p, [field]: value }));
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }));
  };

  return (
    <div>
      <PageHeader title={isEdit ? 'Edit Worker' : 'Add New Worker'} subtitle={isEdit ? 'Update worker info' : 'Register a new worker/staff'} backTo="/workers" />
      <div className="max-w-3xl">
        <div className="card p-6 space-y-6">
          <div className="flex justify-center">
            <PhotoUploader currentPhoto={form.photo} onPhotoSelect={(path) => u('photo', path)}
              onRemovePhoto={isEdit ? async () => { try { await window.electronAPI.workers.removePhoto(id); u('photo', null); } catch {} } : undefined} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
              <input type="text" value={form.name} onChange={(e) => u('name', e.target.value)}
                autoFocus
                className={`input-field ${errors.name ? 'border-red-400' : ''}`} dir="rtl" placeholder="Worker name" />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}</div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Designation</label>
              <input type="text" value={form.designation} onChange={(e) => u('designation', e.target.value)} className="input-field" placeholder="e.g. Chowkidar, Cook" /></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">CNIC / ID</label>
              <input type="text" value={form.cnic} onChange={(e) => u('cnic', e.target.value)} className="input-field" placeholder="XXXXX-XXXXXXX-X" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input type="text" value={form.phone} onChange={(e) => u('phone', e.target.value)} className="input-field" placeholder="03XX-XXXXXXX" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Joining Date</label>
              <input type="date" value={form.joiningDate} onChange={(e) => u('joiningDate', e.target.value)} className="input-field" /></div>
          </div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <input type="text" value={form.address} onChange={(e) => u('address', e.target.value)} className="input-field" dir="rtl" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
            <textarea value={form.remarks} onChange={(e) => u('remarks', e.target.value)} className="input-field min-h-[60px] resize-y" /></div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button onClick={() => navigate('/workers')} className="btn-outline">Cancel</button>
            <button onClick={handleSubmit} disabled={saving} className="btn-primary flex items-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEdit ? 'Update Worker' : 'Save Worker'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
