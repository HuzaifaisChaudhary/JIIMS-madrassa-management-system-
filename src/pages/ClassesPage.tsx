import { unwrap } from '../utils/api';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Users, GraduationCap, ChevronDown, ChevronRight,
  UserPlus, UserMinus, Plus, Edit, Trash2,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import { useAppStore } from '../store/useAppStore';

export default function ClassesPage() {
  const navigate = useNavigate();
  const { addToast } = useAppStore();
  const [classes, setClasses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [showAssign, setShowAssign] = useState<any>(null);
  const [assignTeacherId, setAssignTeacherId] = useState('');
  const [showAddClass, setShowAddClass] = useState(false);
  const [newClass, setNewClass] = useState({ name: '', parentId: '', type: '' });
  const [editClass, setEditClass] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [deleteClass, setDeleteClass] = useState<any>(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [classList, teacherList] = await Promise.all([
        window.electronAPI.classes.getAll(),
        window.electronAPI.teachers.getAll(),
      ]);
      const cArr = classList?.success ? classList.data : (Array.isArray(classList) ? classList : []); setClasses(Array.isArray(cArr) ? cArr : []);
      const tArr = teacherList?.success ? teacherList.data : (Array.isArray(teacherList) ? teacherList : []); setTeachers(Array.isArray(tArr) ? tArr : []);
      // Auto-expand parent classes
      const parents = (classList || []).filter((c: any) => !c.parentId);
      const exp: Record<string, boolean> = {};
      parents.forEach((p: any) => { exp[p.id] = true; });
      setExpanded(exp);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const parentClasses = classes.filter((c) => !c.parentId);
  const getChildren = (parentId: string) => classes.filter((c) => c.parentId === parentId);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAssignTeacher = async () => {
    if (!showAssign || !assignTeacherId) return;
    try {
      const res = await window.electronAPI.classes.assignTeacher(showAssign.id, assignTeacherId);
      if (res.success) {
        addToast({ type: 'success', title: 'Teacher Assigned', message: 'Teacher assigned to class successfully' });
        loadData();
      } else {
        addToast({ type: 'error', title: 'Error', message: res.error });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Assignment failed' }); }
    setShowAssign(null);
    setAssignTeacherId('');
  };

  const handleRemoveTeacher = async (classId: string, teacherId: string) => {
    try {
      const res = await window.electronAPI.classes.removeTeacher(classId, teacherId);
      if (res.success) {
        addToast({ type: 'success', title: 'Teacher Removed', message: 'Teacher removed from class' });
        loadData();
      } else {
        addToast({ type: 'error', title: 'Error', message: res.error });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Removal failed' }); }
  };

  const handleEditClass = async () => {
    if (!editClass || !editName.trim()) return;
    try {
      const res = await window.electronAPI.classes.update(editClass.id, { name: editName.trim() });
      if (res?.success) {
        addToast({ type: 'success', title: 'Class Renamed', message: `Class renamed to "${editName.trim()}"` });
        loadData();
      } else {
        addToast({ type: 'error', title: 'Error', message: res?.error || 'Rename failed' });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Rename failed' }); }
    setEditClass(null);
  };

  const handleDeleteClass = async () => {
    if (!deleteClass) return;
    try {
      const res = await window.electronAPI.classes.delete(deleteClass.id);
      if (res?.success) {
        addToast({ type: 'success', title: 'Class Deleted', message: `"${deleteClass.name}" has been deleted` });
        loadData();
      } else {
        addToast({ type: 'error', title: 'Error', message: res?.error || 'Delete failed. Make sure the class has no students.' });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Delete failed' }); }
    setDeleteClass(null);
  };

  const handleAddClass = async () => {
    if (!newClass.name.trim() || !newClass.parentId) return;
    try {
      const res = await window.electronAPI.classes.create({
        name: newClass.name,
        parentId: newClass.parentId,
        type: newClass.type || undefined,
      });
      if (res.success) {
        addToast({ type: 'success', title: 'Class Created', message: `${newClass.name} has been created` });
        loadData();
        setShowAddClass(false);
        setNewClass({ name: '', parentId: '', type: '' });
      } else {
        addToast({ type: 'error', title: 'Error', message: res.error });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Class creation failed' }); }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Classes"
        subtitle={`${classes.length} total classes across departments`}
        actions={
          <button onClick={() => setShowAddClass(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Class
          </button>
        }
      />

      <div className="space-y-4">
        {parentClasses.map((parent) => {
          const children = getChildren(parent.id);
          const totalStudents = children.reduce((sum: number, c: any) => sum + (c._count?.students || 0), 0);
          const isExpanded = expanded[parent.id];
          const typeColor = parent.type === 'HIFZ' ? 'border-l-primary' : 'border-l-secondary';

          return (
            <div key={parent.id} className={`card border-l-4 ${typeColor} overflow-hidden`}>
              {/* Parent Header */}
              <button
                onClick={() => toggleExpand(parent.id)}
                className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {isExpanded ? <ChevronDown className="w-5 h-5 text-gray-400" /> : <ChevronRight className="w-5 h-5 text-gray-400" />}
                  <BookOpen className="w-5 h-5 text-primary" />
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-gray-800">{parent.name}</h3>
                    <p className="text-xs text-gray-400">{parent.type === 'HIFZ' ? 'Hifz ul Quran' : 'Dars-e-Nizami'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span>{children.length} classes</span>
                  <span>{totalStudents} students</span>
                </div>
              </button>

              {/* Children */}
              {isExpanded && children.length > 0 && (
                <div className="border-t border-gray-100">
                  {children.map((child) => (
                    <div key={child.id} className="flex items-center justify-between px-5 py-4 border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                      <div className="flex items-center gap-3 pl-8">
                        <div className="w-2 h-2 rounded-full bg-primary/40" />
                        <div>
                          <h4 className="text-sm font-medium text-gray-800">{child.name}</h4>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs text-gray-400 flex items-center gap-1">
                              <Users className="w-3 h-3" /> {child._count?.students || 0} students
                            </span>
                            {child.teachers?.map((ct: any) => (
                              <span key={ct.id} className="text-xs bg-secondary/10 text-secondary px-2 py-0.5 rounded-full flex items-center gap-1">
                                <GraduationCap className="w-3 h-3" />
                                {ct.teacher?.nameUrdu}
                                <button
                                  onClick={() => handleRemoveTeacher(child.id, ct.teacher.id)}
                                  className="ml-1 hover:text-red-500"
                                  title="Remove teacher"
                                >
                                  <UserMinus className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => { setEditClass(child); setEditName(child.name); }}
                          className="btn-outline text-xs flex items-center gap-1">
                          <Edit className="w-3 h-3" /> Rename
                        </button>
                        <button
                          onClick={() => setShowAssign(child)}
                          className="btn-outline text-xs flex items-center gap-1">
                          <UserPlus className="w-3 h-3" /> Assign Teacher
                        </button>
                        <button
                          onClick={() => navigate(`/students?classId=${child.id}`)}
                          className="btn-outline text-xs flex items-center gap-1">
                          <Users className="w-3 h-3" /> View Students
                        </button>
                        <button onClick={() => setDeleteClass(child)}
                          className="btn-icon" title="Delete class">
                          <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Assign Teacher Dialog */}
      {showAssign && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAssign(null)} />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2">Assign Teacher</h3>
            <p className="text-sm text-gray-500 mb-4">Assign a teacher to <strong>{showAssign.name}</strong></p>
            <select value={assignTeacherId} onChange={(e) => setAssignTeacherId(e.target.value)} className="input-field mb-4">
              <option value="">Select Teacher</option>
              {teachers.map((t: any) => (
                <option key={t.id} value={t.id}>{t.nameUrdu} ({t.type === 'HIFZ_TEACHER' ? 'Hifz' : 'Dars'})</option>
              ))}
            </select>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowAssign(null)} className="btn-outline">Cancel</button>
              <button onClick={handleAssignTeacher} disabled={!assignTeacherId} className="btn-primary">Assign</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Class Dialog */}
      {showAddClass && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAddClass(false)} />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Add New Class</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Class Name</label>
                <input
                  type="text" value={newClass.name} onChange={(e) => setNewClass((p) => ({ ...p, name: e.target.value }))}
                  className="input-field" dir="auto" placeholder="Class name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                <select
                  value={newClass.parentId} onChange={(e) => {
                    const parent = parentClasses.find((p) => p.id === e.target.value);
                    setNewClass((p) => ({ ...p, parentId: e.target.value, type: parent?.type || '' }));
                  }}
                  className="input-field"
                >
                  <option value="">Select Department</option>
                  {parentClasses.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowAddClass(false)} className="btn-outline">Cancel</button>
              <button onClick={handleAddClass} disabled={!newClass.name.trim() || !newClass.parentId} className="btn-primary">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Class Dialog */}
      {editClass && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setEditClass(null)} />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Rename Class</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New Name</label>
              <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                className="input-field" dir="auto" placeholder="Class name" autoFocus />
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setEditClass(null)} className="btn-outline">Cancel</button>
              <button onClick={handleEditClass} disabled={!editName.trim()} className="btn-primary">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Class Confirm */}
      {deleteClass && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDeleteClass(null)} />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2">Delete Class</h3>
            <p className="text-sm text-gray-500 mb-1">Are you sure you want to delete <strong>"{deleteClass.name}"</strong>?</p>
            <p className="text-xs text-red-500 mb-4">This will fail if the class has students. Move or remove all students first.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteClass(null)} className="btn-outline">Cancel</button>
              <button onClick={handleDeleteClass} className="btn-danger">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
