import { unwrap } from '../utils/api';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, Loader2 } from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import PhotoUploader from '../components/shared/PhotoUploader';
import { useAppStore } from '../store/useAppStore';

interface FormData {
  nameUrdu: string;
  nameEnglish: string;
  cnic: string;
  phone: string;
  address: string;
  type: string;
  photo: string | null;
  subjects: string;
}

const initialForm: FormData = {
  nameUrdu: '', nameEnglish: '', cnic: '', phone: '', address: '',
  type: '', photo: null, subjects: '',
};

export default function AddTeacherPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  const { addToast } = useAppStore();
  const [form, setForm] = useState<FormData>(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (isEdit) loadTeacher(); }, [id]);

  const loadTeacher = async () => {
    try {
      const tRes = await window.electronAPI.teachers.getById(id); const t = tRes?.success ? tRes.data : tRes;
      if (t) setForm({
        nameUrdu: t.nameUrdu || '', nameEnglish: t.nameEnglish || '', cnic: t.cnic || '',
        phone: t.phone || '', address: t.address || '', type: t.type || '',
        photo: t.photo || null, subjects: t.subjects || '',
      });
    } catch (err) { console.error(err); }
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.nameUrdu.trim()) errs.nameUrdu = 'Name is required';
    if (!form.cnic.trim()) errs.cnic = 'CNIC is required';
    if (!form.type) errs.type = 'Type is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      // Ensure photo is a string path or null, never an object
      const submitData = {
        ...form,
        photo: typeof form.photo === 'string' ? form.photo : null,
      };
      const res = isEdit
        ? await window.electronAPI.teachers.update(id, submitData)
        : await window.electronAPI.teachers.create(submitData);
      if (res?.success) {
        addToast({ type: 'success', title: isEdit ? 'Teacher Updated' : 'Teacher Added', message: `${form.nameUrdu} saved successfully` });
        navigate('/teachers');
      } else {
        addToast({ type: 'error', title: 'Error', message: res?.error || 'Save failed' });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'An unexpected error occurred' }); }
    setSaving(false);
  };

  const updateField = (field: keyof FormData, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  return (
    <div>
      <PageHeader title={isEdit ? 'Edit Teacher' : 'Add New Teacher'} subtitle={isEdit ? 'Update teacher information' : 'Register a new teacher'} backTo="/teachers" />
      <div className="max-w-3xl">
        <div className="card p-6 space-y-6">
          <div className="flex justify-center">
            <PhotoUploader currentPhoto={form.photo} onPhotoSelect={(path) => updateField('photo', path)}
              onRemovePhoto={isEdit ? async () => { try { await window.electronAPI.teachers.removePhoto(id); updateField('photo', null); } catch {} } : undefined} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name (Urdu) <span className="text-red-500">*</span></label>
              <input type="text" value={form.nameUrdu} onChange={(e) => updateField('nameUrdu', e.target.value)}
                autoFocus
                className={`input-field ${errors.nameUrdu ? 'border-red-400' : ''}`} dir="rtl" placeholder="استاذ کا نام" />
              {errors.nameUrdu && <p className="text-xs text-red-500 mt-1">{errors.nameUrdu}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name (English)</label>
              <input type="text" value={form.nameEnglish} onChange={(e) => updateField('nameEnglish', e.target.value)} className="input-field" placeholder="Teacher Name" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">CNIC <span className="text-red-500">*</span></label>
              <input type="text" value={form.cnic} onChange={(e) => updateField('cnic', e.target.value)}
                className={`input-field ${errors.cnic ? 'border-red-400' : ''}`} placeholder="XXXXX-XXXXXXX-X" />
              {errors.cnic && <p className="text-xs text-red-500 mt-1">{errors.cnic}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input type="text" value={form.phone} onChange={(e) => updateField('phone', e.target.value)} className="input-field" placeholder="03XX-XXXXXXX" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type <span className="text-red-500">*</span></label>
              <select value={form.type} onChange={(e) => updateField('type', e.target.value)}
                className={`input-field ${errors.type ? 'border-red-400' : ''}`}>
                <option value="">Select Type</option>
                <option value="HIFZ_TEACHER">Hifz Teacher</option>
                <option value="DARS_TEACHER">Dars-e-Nizami Teacher</option>
              </select>
              {errors.type && <p className="text-xs text-red-500 mt-1">{errors.type}</p>}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject(s)</label>
              <input type="text" value={form.subjects} onChange={(e) => updateField('subjects', e.target.value)} className="input-field" dir="rtl" placeholder="Subject" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <input type="text" value={form.address} onChange={(e) => updateField('address', e.target.value)} className="input-field" dir="rtl" placeholder="پتہ" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button onClick={() => navigate('/teachers')} className="btn-outline">Cancel</button>
            <button onClick={handleSubmit} disabled={saving} className="btn-primary flex items-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEdit ? 'Update Teacher' : 'Save Teacher'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
