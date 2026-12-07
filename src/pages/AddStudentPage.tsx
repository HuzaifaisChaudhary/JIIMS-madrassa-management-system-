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
  fatherNameUrdu: string;
  fatherNameEng: string;
  admissionNo: string;
  rollNo: string;
  classId: string;
  phone: string;
  address: string;
  photo: string | null;
  remarks: string;
  admissionDateGreg: string;
  admissionDateHijriDay: string;
  admissionDateHijriMonth: string;
  admissionDateHijriYear: string;
}

const HIJRI_MONTHS = [
  'Muharram', 'Safar', 'Rabi ul Awal', 'Rabi us Sani',
  'Jumada ul Ula', 'Jumada us Sania', 'Rajab', 'Shaban',
  'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah',
];

const initialForm: FormData = {
  nameUrdu: '',
  nameEnglish: '',
  fatherNameUrdu: '',
  fatherNameEng: '',
  admissionNo: '',
  rollNo: '',
  classId: '',
  phone: '',
  address: '',
  photo: null,
  remarks: '',
  admissionDateGreg: new Date().toISOString().split('T')[0],
  admissionDateHijriDay: '',
  admissionDateHijriMonth: '',
  admissionDateHijriYear: '',
};

export default function AddStudentPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  const { addToast } = useAppStore();

  const [form, setForm] = useState<FormData>(initialForm);
  const [classes, setClasses] = useState<any[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadClasses();
    if (isEdit) loadStudent();
  }, [id]);

  const loadClasses = async () => {
    try {
      const list = await window.electronAPI.classes.getAll();
      const cArr = list?.success ? list.data : (Array.isArray(list) ? list : []); setClasses((Array.isArray(cArr) ? cArr : []).filter((c: any) => c.parentId));
    } catch (err) {
      console.error(err);
    }
  };

  const loadStudent = async () => {
    try {
      const sRes = await window.electronAPI.students.getById(id); const s = sRes?.success ? sRes.data : sRes;
      if (s) {
        setForm({
          nameUrdu: s.nameUrdu || '',
          nameEnglish: s.nameEnglish || '',
          fatherNameUrdu: s.fatherNameUrdu || '',
          fatherNameEng: s.fatherNameEng || '',
          admissionNo: s.admissionNo || '',
          rollNo: s.rollNo || '',
          // If the student's class was deleted, don't re-save the dead id;
          // make the operator pick a valid class.
          classId: s.class ? (s.classId || '') : '',
          phone: s.phone || '',
          address: s.address || '',
          photo: s.photo || null,
          remarks: s.remarks || '',
          admissionDateGreg: s.admissionDateGreg || '',
          admissionDateHijriDay: s.admissionDateHijriDay?.toString() || '',
          admissionDateHijriMonth: s.admissionDateHijriMonth?.toString() || '',
          admissionDateHijriYear: s.admissionDateHijriYear?.toString() || '',
        });
        if (s.classId && !s.class) {
          setErrors((p) => ({ ...p, classId: 'This student\'s previous class no longer exists. Please choose a class.' }));
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.nameUrdu.trim()) errs.nameUrdu = 'Name is required';
    if (!form.fatherNameUrdu.trim()) errs.fatherNameUrdu = 'Father name is required';
    if (!form.admissionNo.trim()) errs.admissionNo = 'Admission number is required';
    if (!form.rollNo.trim()) errs.rollNo = 'Roll number is required';
    if (!form.classId) errs.classId = 'Class is required';
    if (!form.phone.trim()) errs.phone = 'Phone number is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const submitData = {
        ...form,
        photo: typeof form.photo === 'string' ? form.photo : null,
        admissionDateHijriDay: form.admissionDateHijriDay ? Number(form.admissionDateHijriDay) : null,
        admissionDateHijriMonth: form.admissionDateHijriMonth ? Number(form.admissionDateHijriMonth) : null,
        admissionDateHijriYear: form.admissionDateHijriYear ? Number(form.admissionDateHijriYear) : null,
      };
      let res;
      if (isEdit) {
        res = await window.electronAPI.students.update(id, submitData);
      } else {
        res = await window.electronAPI.students.create(submitData);
      }
      if (res?.success) {
        addToast({
          type: 'success',
          title: isEdit ? 'Student Updated' : 'Student Added',
          message: `${form.nameUrdu} has been ${isEdit ? 'updated' : 'added'} successfully`,
        });
        navigate('/students');
      } else {
        addToast({ type: 'error', title: 'Error', message: res?.error || 'Save failed' });
      }
    } catch {
      addToast({ type: 'error', title: 'Error', message: 'An unexpected error occurred' });
    }
    setSaving(false);
  };

  const updateField = (field: keyof FormData, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  return (
    <div>
      <PageHeader
        title={isEdit ? 'Edit Student' : 'Add New Student'}
        subtitle={isEdit ? 'Update student information' : 'Register a new student'}
        backTo="/students"
      />

      <div className="max-w-3xl">
        <div className="card p-6 space-y-6">
          {/* Photo */}
          <div className="flex justify-center">
            <PhotoUploader
              currentPhoto={form.photo}
              onPhotoSelect={(path) => updateField('photo', path)}
              onRemovePhoto={isEdit ? async () => {
                try { await window.electronAPI.students.removePhoto(id); updateField('photo', null); } catch {}
              } : undefined}
            />
          </div>

          {/* Name Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name (Urdu) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.nameUrdu}
                onChange={(e) => updateField('nameUrdu', e.target.value)}
                autoFocus
                className={`input-field ${errors.nameUrdu ? 'border-red-400' : ''}`}
                dir="rtl"
                placeholder="طالب علم کا نام"
              />
              {errors.nameUrdu && <p className="text-xs text-red-500 mt-1">{errors.nameUrdu}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name (English)</label>
              <input
                type="text"
                value={form.nameEnglish}
                onChange={(e) => updateField('nameEnglish', e.target.value)}
                className="input-field"
                placeholder="Student Name"
              />
            </div>
          </div>

          {/* Father Name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Father Name (Urdu) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.fatherNameUrdu}
                onChange={(e) => updateField('fatherNameUrdu', e.target.value)}
                className={`input-field ${errors.fatherNameUrdu ? 'border-red-400' : ''}`}
                dir="rtl"
                placeholder="والد کا نام"
              />
              {errors.fatherNameUrdu && <p className="text-xs text-red-500 mt-1">{errors.fatherNameUrdu}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Father Name (English)</label>
              <input
                type="text"
                value={form.fatherNameEng}
                onChange={(e) => updateField('fatherNameEng', e.target.value)}
                className="input-field"
                placeholder="Father Name"
              />
            </div>
          </div>

          {/* IDs & Class */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Admission No <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.admissionNo}
                onChange={(e) => updateField('admissionNo', e.target.value)}
                className={`input-field ${errors.admissionNo ? 'border-red-400' : ''}`}
                placeholder="e.g. 2024-001"
              />
              {errors.admissionNo && <p className="text-xs text-red-500 mt-1">{errors.admissionNo}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Roll No <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.rollNo}
                onChange={(e) => updateField('rollNo', e.target.value)}
                className={`input-field ${errors.rollNo ? 'border-red-400' : ''}`}
                placeholder="e.g. 01"
              />
              {errors.rollNo && <p className="text-xs text-red-500 mt-1">{errors.rollNo}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Class <span className="text-red-500">*</span>
              </label>
              <select
                value={form.classId}
                onChange={(e) => updateField('classId', e.target.value)}
                className={`input-field ${errors.classId ? 'border-red-400' : ''}`}
              >
                <option value="">Select Class</option>
                {classes.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {errors.classId && <p className="text-xs text-red-500 mt-1">{errors.classId}</p>}
            </div>
          </div>

          {/* Contact */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                className={`input-field ${errors.phone ? 'border-red-400' : ''}`}
                placeholder="03XX-XXXXXXX"
              />
              {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => updateField('address', e.target.value)}
                className="input-field"
                dir="rtl"
                placeholder="پتہ"
              />
            </div>
          </div>

          {/* Admission Dates */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Admission Dates</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gregorian Date</label>
                <input
                  type="date"
                  value={form.admissionDateGreg}
                  onChange={(e) => updateField('admissionDateGreg', e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hijri Date</label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number" min={1} max={30}
                    value={form.admissionDateHijriDay}
                    onChange={(e) => updateField('admissionDateHijriDay', e.target.value)}
                    className="input-field" placeholder="Day"
                  />
                  <select
                    value={form.admissionDateHijriMonth}
                    onChange={(e) => updateField('admissionDateHijriMonth', e.target.value)}
                    className="input-field"
                  >
                    <option value="">Month</option>
                    {HIJRI_MONTHS.map((name, idx) => (
                      <option key={idx} value={idx + 1}>{name}</option>
                    ))}
                  </select>
                  <input
                    type="number" min={1400} max={1500}
                    value={form.admissionDateHijriYear}
                    onChange={(e) => updateField('admissionDateHijriYear', e.target.value)}
                    className="input-field" placeholder="Year"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
            <textarea
              value={form.remarks}
              onChange={(e) => updateField('remarks', e.target.value)}
              className="input-field min-h-[80px] resize-y"
              dir="rtl"
              placeholder="Any additional notes..."
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button onClick={() => navigate('/students')} className="btn-outline">Cancel</button>
            <button onClick={handleSubmit} disabled={saving} className="btn-primary flex items-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEdit ? 'Update Student' : 'Save Student'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
