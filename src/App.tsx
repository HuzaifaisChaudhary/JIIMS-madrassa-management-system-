import { useState, useEffect, useCallback } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { useAppStore } from './store/useAppStore';
import SplashScreen from './components/SplashScreen';
import MainLayout from './components/layout/MainLayout';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import StudentProfilePage from './pages/StudentProfilePage';
import AddStudentPage from './pages/AddStudentPage';
import TeachersPage from './pages/TeachersPage';
import AddTeacherPage from './pages/AddTeacherPage';
import TeacherProfilePage from './pages/TeacherProfilePage';
import ClassesPage from './pages/ClassesPage';
import AttendancePage from './pages/AttendancePage';
import ResultsPage from './pages/ResultsPage';
import ReportsPage from './pages/ReportsPage';
import NoticePage from './pages/NoticePage';
import BackupPage from './pages/BackupPage';
import RecycleBinPage from './pages/RecycleBinPage';
import ActivityLogPage from './pages/ActivityLogPage';
import SettingsPage from './pages/SettingsPage';
import WorkersPage from './pages/WorkersPage';
import AddWorkerPage from './pages/AddWorkerPage';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const { fetchHijriDate, fetchSettings, fetchDashboardStats } = useAppStore();

  useEffect(() => {
    fetchHijriDate();
    fetchSettings();
    fetchDashboardStats();

    const interval = setInterval(() => {
      fetchDashboardStats();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleSplashFinished = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <>
      {showSplash && <SplashScreen onFinished={handleSplashFinished} />}
      <HashRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/students/add" element={<AddStudentPage />} />
            <Route path="/students/edit/:id" element={<AddStudentPage />} />
            <Route path="/students/:id" element={<StudentProfilePage />} />
            <Route path="/teachers" element={<TeachersPage />} />
            <Route path="/teachers/add" element={<AddTeacherPage />} />
            <Route path="/teachers/edit/:id" element={<AddTeacherPage />} />
            <Route path="/teachers/:id" element={<TeacherProfilePage />} />
            <Route path="/classes" element={<ClassesPage />} />
            <Route path="/workers" element={<WorkersPage />} />
            <Route path="/workers/add" element={<AddWorkerPage />} />
            <Route path="/workers/edit/:id" element={<AddWorkerPage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/notice" element={<NoticePage />} />
            <Route path="/backup" element={<BackupPage />} />
            <Route path="/recycle-bin" element={<RecycleBinPage />} />
            <Route path="/activity-log" element={<ActivityLogPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </>
  );
}
