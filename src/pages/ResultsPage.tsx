import { useEffect, useState } from 'react';
import { BookOpen, Save, Loader2, Eye, Edit, Trash2, CheckSquare, Square } from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import EmptyState from '../components/shared/EmptyState';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import { useAppStore } from '../store/useAppStore';

const HIFZ_EXAMS = ['MID_EXAM', 'FINAL_EXAM', 'BOARD_EXAM'];
const DARS_EXAMS = ['SESSIONAL_1', 'SESSIONAL_2', 'SESSIONAL_3', 'FINAL_EXAM'];

function extract(res: any, fb: any = []) {
  if (res?.success && res?.data?.students) return res.data.students;
  if (res?.success && Array.isArray(res?.data)) return res.data;
  if (res?.success && res?.data) return res.data;
  if (Array.isArray(res)) return res;
  return fb;
}

export default function ResultsPage() {
  const { addToast } = useAppStore();
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedExam, setSelectedExam] = useState('');
  const [examDate, setExamDate] = useState(new Date().toISOString().split('T')[0]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [results, setResults] = useState<Record<string, { totalMarks: number; obtainedMarks: number; remarks: string }>>({});
  const [existingResults, setExistingResults] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<'select' | 'entry' | 'view'>('select');
  const [classType, setClassType] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [editForm, setEditForm] = useState({ totalMarks: 0, obtainedMarks: 0, remarks: '', examDate: '' });

  useEffect(() => { loadClasses(); }, []);

  const loadClasses = async () => {
    setLoading(true);
    try {
      const res = await window.electronAPI.classes.getAll();
      const arr = extract(res);
      setClasses(Array.isArray(arr) ? arr.filter((c: any) => c.parentId) : []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const handleClassChange = async (classId: string) => {
    setSelectedClass(classId);
    setSelectedExam('');
    setAllStudents([]);
    setSelectedStudentIds(new Set());
    setExistingResults([]);
    setMode('select');
    if (!classId) return;

    const cls = classes.find((c) => c.id === classId);
    setClassType(cls?.type || cls?.parent?.type || '');

    try {
      const res = await window.electronAPI.students.getAll({ classId });
      const list = extract(res);
      setAllStudents(Array.isArray(list) ? list.filter((s: any) => s.status === 'ACTIVE') : []);
    } catch (err) { console.error(err); }
  };

  const handleExamChange = async (examType: string) => {
    setSelectedExam(examType);
    if (!examType || !selectedClass) return;

    try {
      const existingRes = await window.electronAPI.results.getByClass(selectedClass, examType);
      const existingList = extract(existingRes);
      setExistingResults(Array.isArray(existingList) ? existingList : []);
    } catch (err) { console.error(err); }
  };

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedStudentIds.size === allStudents.length) {
      setSelectedStudentIds(new Set());
    } else {
      setSelectedStudentIds(new Set(allStudents.map((s) => s.id)));
    }
  };

  const proceedToEntry = () => {
    if (selectedStudentIds.size === 0) {
      addToast({ type: 'warning', title: 'No Students Selected', message: 'Please select students who appeared in the exam' });
      return;
    }
    const res: Record<string, { totalMarks: number; obtainedMarks: number; remarks: string }> = {};
    allStudents.filter((s) => selectedStudentIds.has(s.id)).forEach((s) => {
      const ex = existingResults.find((r: any) => r.studentId === s.id);
      res[s.id] = ex
        ? { totalMarks: ex.totalMarks, obtainedMarks: ex.obtainedMarks, remarks: ex.remarks || '' }
        : { totalMarks: 100, obtainedMarks: 0, remarks: '' };
    });
    setResults(res);
    setMode('entry');
  };

  const handleSave = async () => {
    if (!selectedClass || !selectedExam) return;
    setSaving(true);
    try {
      const cls = classes.find((c) => c.id === selectedClass);
      const records = Object.entries(results).map(([studentId, data]) => ({
        studentId,
        classId: selectedClass,
        className: cls?.name || '',
        examType: selectedExam,
        examDate: examDate,
        totalMarks: Number(data.totalMarks),
        obtainedMarks: Number(data.obtainedMarks),
        remarks: data.remarks || '',
      }));
      const res = await window.electronAPI.results.createBulk(records);
      if (res?.success) {
        addToast({ type: 'success', title: 'Results Saved', message: `Results saved for ${records.length} students` });
        handleExamChange(selectedExam);
        setMode('view');
      } else {
        addToast({ type: 'error', title: 'Error', message: res?.error || 'Failed' });
      }
    } catch (e: any) { addToast({ type: 'error', title: 'Error', message: e.message || 'Failed to save' }); }
    setSaving(false);
  };

  const handleEditResult = async () => {
    if (!editTarget) return;
    try {
      const res = await window.electronAPI.results.update(editTarget.id, {
        totalMarks: Number(editForm.totalMarks),
        obtainedMarks: Number(editForm.obtainedMarks),
        remarks: editForm.remarks,
        gregDate: editForm.examDate ? new Date(editForm.examDate).toISOString() : undefined,
      });
      if (res?.success) {
        addToast({ type: 'success', title: 'Updated', message: 'Result updated successfully' });
        handleExamChange(selectedExam);
      } else {
        addToast({ type: 'error', title: 'Error', message: res?.error || 'Update failed' });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Update failed' }); }
    setEditTarget(null);
  };

  const handleDeleteResult = async () => {
    if (!deleteTarget) return;
    try {
      const res = await window.electronAPI.results.delete(deleteTarget.id);
      if (res?.success) { addToast({ type: 'success', title: 'Deleted' }); handleExamChange(selectedExam); }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Delete failed' }); }
    setDeleteTarget(null);
  };

  const selectedStudents = allStudents.filter((s) => selectedStudentIds.has(s.id));
  const examTypes = classType === 'HIFZ' ? HIFZ_EXAMS : DARS_EXAMS;
  const fmt = (name: string) => name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader title="Results" subtitle="Manage examination results" />

      {/* Controls */}
      <div className="card p-4 mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Class</label>
            <select value={selectedClass} onChange={(e) => handleClassChange(e.target.value)} className="input-field">
              <option value="">Choose class...</option>
              {classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} ({c.type === 'HIFZ' ? 'Hifz' : 'Dars'})</option>)}
            </select>
          </div>
          {selectedClass && (
            <div className="flex-1 min-w-[180px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">Exam Type</label>
              <select value={selectedExam} onChange={(e) => handleExamChange(e.target.value)} className="input-field">
                <option value="">Choose exam...</option>
                {examTypes.map((ex) => <option key={ex} value={ex}>{fmt(ex)}</option>)}
              </select>
            </div>
          )}
          {selectedExam && (
            <div className="min-w-[150px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">Exam Date</label>
              <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className="input-field" />
            </div>
          )}
          {selectedExam && (
            <div className="flex gap-2">
              <button onClick={() => setMode('select')} className={`px-3 py-2 rounded-lg text-sm font-medium ${mode === 'select' || mode === 'entry' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}`}>
                <Edit className="w-4 h-4 inline mr-1" /> Entry</button>
              <button onClick={() => setMode('view')} className={`px-3 py-2 rounded-lg text-sm font-medium ${mode === 'view' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}`}>
                <Eye className="w-4 h-4 inline mr-1" /> View</button>
            </div>
          )}
        </div>
      </div>

      {/* Student Selection Phase */}
      {selectedClass && selectedExam && mode === 'select' && allStudents.length > 0 && (
        <div className="card overflow-hidden">
          <div className="bg-gray-50 px-4 py-3 border-b flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700">Select students who appeared in this exam</h3>
            <div className="flex items-center gap-3">
              <button onClick={selectAll} className="text-xs text-primary hover:underline">
                {selectedStudentIds.size === allStudents.length ? 'Deselect All' : 'Select All'}
              </button>
              <span className="text-xs text-gray-400">{selectedStudentIds.size} / {allStudents.length} selected</span>
            </div>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {allStudents.map((s) => (
              <button key={s.id} onClick={() => toggleStudent(s.id)}
                className={`flex items-center gap-3 p-3 rounded-lg text-left transition-all border
                  ${selectedStudentIds.has(s.id) ? 'bg-primary/5 border-primary/30' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>
                {selectedStudentIds.has(s.id) ? <CheckSquare className="w-5 h-5 text-primary flex-shrink-0" /> : <Square className="w-5 h-5 text-gray-300 flex-shrink-0" />}
                <div>
                  <p className="text-sm font-medium text-gray-800">{s.nameUrdu}</p>
                  <p className="text-xs text-gray-400">Roll: {s.rollNo}</p>
                </div>
              </button>
            ))}
          </div>
          <div className="p-4 border-t flex justify-end">
            <button onClick={proceedToEntry} className="btn-primary">Proceed to Mark Entry →</button>
          </div>
        </div>
      )}

      {/* Mark Entry Phase */}
      {selectedClass && selectedExam && mode === 'entry' && selectedStudents.length > 0 && (
        <div className="card overflow-hidden">
          <div className="bg-gray-50 px-4 py-3 border-b flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700">Enter marks for {selectedStudents.length} students</h3>
            <button onClick={() => setMode('select')} className="text-xs text-primary hover:underline">← Back to selection</button>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>#</th><th>Roll No</th><th>Name</th><th>Total</th><th>Obtained</th><th>%</th><th>Remarks</th></tr></thead>
              <tbody>
                {selectedStudents.map((s, idx) => {
                  const r = results[s.id] || { totalMarks: 100, obtainedMarks: 0, remarks: '' };
                  const pct = r.totalMarks > 0 ? Math.round((r.obtainedMarks / r.totalMarks) * 100) : 0;
                  return (
                    <tr key={s.id}>
                      <td className="text-gray-400">{idx + 1}</td>
                      <td className="font-medium">{s.rollNo}</td>
                      <td>{s.nameUrdu}</td>
                      <td><input type="number" value={r.totalMarks} min={0}
                        onChange={(e) => setResults((p) => ({ ...p, [s.id]: { ...p[s.id], totalMarks: Number(e.target.value) } }))}
                        className="input-field w-20 text-center py-1" /></td>
                      <td><input type="number" value={r.obtainedMarks} min={0} max={r.totalMarks}
                        onChange={(e) => setResults((p) => ({ ...p, [s.id]: { ...p[s.id], obtainedMarks: Number(e.target.value) } }))}
                        className="input-field w-20 text-center py-1" /></td>
                      <td><span className={`font-semibold ${pct >= 50 ? 'text-green-600' : 'text-red-500'}`}>{pct}%</span></td>
                      <td><input type="text" value={r.remarks}
                        onChange={(e) => setResults((p) => ({ ...p, [s.id]: { ...p[s.id], remarks: e.target.value } }))}
                        className="input-field text-xs py-1" placeholder="Remarks..." /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t flex justify-end">
            <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Results
            </button>
          </div>
        </div>
      )}

      {/* View Mode */}
      {selectedClass && selectedExam && mode === 'view' && (
        <div className="card overflow-hidden">
          {existingResults.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>#</th><th>Roll No</th><th>Name</th><th>Total</th><th>Obtained</th><th>%</th><th>Date</th><th>Remarks</th><th>Actions</th></tr></thead>
                <tbody>
                  {existingResults.map((r: any, idx: number) => (
                    <tr key={r.id}>
                      <td className="text-gray-400">{idx + 1}</td>
                      <td className="font-medium">{r.student?.rollNo}</td>
                      <td>{r.student?.nameUrdu}</td>
                      <td>{r.totalMarks}</td>
                      <td>{r.obtainedMarks}</td>
                      <td><span className={`font-semibold ${r.percentage >= 50 ? 'text-green-600' : 'text-red-500'}`}>{r.percentage}%</span></td>
                      <td className="text-xs text-gray-500">{r.gregDate ? new Date(r.gregDate).toLocaleDateString() : '—'}</td>
                      <td className="text-gray-500 text-xs">{r.remarks || '—'}</td>
                      <td>
                        <div className="flex gap-1">
                          <button onClick={() => { setEditTarget(r); setEditForm({ totalMarks: r.totalMarks, obtainedMarks: r.obtainedMarks, remarks: r.remarks || '', examDate: r.gregDate ? new Date(r.gregDate).toISOString().split('T')[0] : '' }); }} className="btn-icon">
                            <Edit className="w-4 h-4 text-gray-400 hover:text-primary" /></button>
                          <button onClick={() => setDeleteTarget(r)} className="btn-icon">
                            <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-gray-400">No results found for this exam</div>
          )}
        </div>
      )}

      {!selectedClass && <EmptyState icon={<BookOpen className="w-8 h-8 text-gray-400" />} title="Select a Class" description="Choose a class and exam type to manage results" />}

      {/* Edit Dialog */}
      {editTarget && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setEditTarget(null)} />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Edit Result — {editTarget.student?.nameUrdu}</h3>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs text-gray-500">Total Marks</label>
                  <input type="number" value={editForm.totalMarks} onChange={(e) => setEditForm((p) => ({ ...p, totalMarks: Number(e.target.value) }))} className="input-field" /></div>
                <div><label className="text-xs text-gray-500">Obtained Marks</label>
                  <input type="number" value={editForm.obtainedMarks} onChange={(e) => setEditForm((p) => ({ ...p, obtainedMarks: Number(e.target.value) }))} className="input-field" /></div>
              </div>
              <div><label className="text-xs text-gray-500">Exam Date</label>
                <input type="date" value={editForm.examDate} onChange={(e) => setEditForm((p) => ({ ...p, examDate: e.target.value }))} className="input-field" /></div>
              <div><label className="text-xs text-gray-500">Remarks</label>
                <input type="text" value={editForm.remarks} onChange={(e) => setEditForm((p) => ({ ...p, remarks: e.target.value }))} className="input-field" /></div>
              <p className="text-sm text-gray-500">New percentage: <strong>{editForm.totalMarks > 0 ? Math.round((editForm.obtainedMarks / editForm.totalMarks) * 100) : 0}%</strong></p>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setEditTarget(null)} className="btn-outline">Cancel</button>
              <button onClick={handleEditResult} className="btn-primary">Update</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog open={!!deleteTarget} title="Delete Result" message={`Delete result for "${deleteTarget?.student?.nameUrdu}"?`}
        confirmLabel="Delete" variant="danger" onConfirm={handleDeleteResult} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}
