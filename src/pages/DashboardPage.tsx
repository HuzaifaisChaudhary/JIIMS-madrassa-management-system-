import { unwrap } from '../utils/api';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import {
  Users, GraduationCap, UserCheck, CheckCircle, AlertCircle, Clock,
  TrendingUp, Calendar, BookOpen, ArrowRight, BookMarked, Library,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

const PIE_COLORS = ['#2F7F7F', '#7A9E7E', '#5BA3A3', '#A3C4A3', '#3D9494'];

export default function DashboardPage() {
  const navigate = useNavigate();
  const { dashboardStats, fetchDashboardStats } = useAppStore();
  const [attendanceTrend, setAttendanceTrend] = useState<any[]>([]);
  const [classDistribution, setClassDistribution] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);

  useEffect(() => {
    // Refresh counts whenever the dashboard is opened (in addition to the
    // 30-second background refresh), so changes made elsewhere show at once.
    fetchDashboardStats();
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [trend, dist, activities] = await Promise.all([
        window.electronAPI.dashboard.getAttendanceTrend(),
        window.electronAPI.dashboard.getClassDistribution(),
        window.electronAPI.dashboard.getRecentActivities(),
      ]);
      const tArr = trend?.success ? trend.data : (Array.isArray(trend) ? trend : []); setAttendanceTrend(Array.isArray(tArr) ? tArr : []);
      const dArr = dist?.success ? dist.data : (Array.isArray(dist) ? dist : []); setClassDistribution(Array.isArray(dArr) ? dArr : []);
      const aArr = activities?.success ? activities.data : (Array.isArray(activities) ? activities : []); setRecentActivities(Array.isArray(aArr) ? aArr : []);
    } catch (err) {
      console.error('Dashboard load error:', err);
    }
  };

  const unassigned = dashboardStats?.unassignedStudents || 0;

  const stats: Array<{ label: string; value: any; icon: JSX.Element; color: string; link: string; note?: string }> = [
    {
      // Currently enrolled (active) students; equals Hifz + Dars-e-Nizami
      // (+ any whose class no longer exists, noted below the number).
      label: 'Total Students',
      value: dashboardStats?.activeStudents || 0,
      icon: <Users className="w-5 h-5" />,
      color: 'text-primary bg-primary/10',
      link: '/students?status=ACTIVE',
      note: unassigned > 0 ? `${unassigned} without a valid class` : undefined,
    },
    {
      label: 'Hifz Students',
      value: dashboardStats?.hifzStudents || 0,
      icon: <BookMarked className="w-5 h-5" />,
      color: 'text-green-600 bg-green-100',
      link: '/students?status=ACTIVE',
    },
    {
      label: 'Dars-e-Nizami Students',
      value: dashboardStats?.darsStudents || 0,
      icon: <Library className="w-5 h-5" />,
      color: 'text-indigo-600 bg-indigo-100',
      link: '/students?status=ACTIVE',
    },
    {
      label: 'Completed',
      value: dashboardStats?.completedStudents || 0,
      icon: <CheckCircle className="w-5 h-5" />,
      color: 'text-blue-600 bg-blue-100',
      link: '/students?status=COMPLETED',
    },
    {
      label: 'Teachers',
      value: dashboardStats?.totalTeachers || 0,
      icon: <GraduationCap className="w-5 h-5" />,
      color: 'text-secondary bg-secondary/10',
      link: '/teachers',
    },
    {
      label: 'Today\'s Attendance',
      value: dashboardStats?.todayAttendance ? `${dashboardStats.todayAttendance}%` : '—',
      icon: <Calendar className="w-5 h-5" />,
      color: 'text-teal-600 bg-teal-100',
      link: '/attendance',
    },
    {
      label: 'Total Classes',
      value: dashboardStats?.totalClasses || 0,
      icon: <BookOpen className="w-5 h-5" />,
      color: 'text-purple-600 bg-purple-100',
      link: '/classes',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Welcome to Jamia Islamia Ihya-ul-Uloom Management System</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-4">
        {stats.map((stat) => (
          <button
            key={stat.label}
            onClick={() => navigate(stat.link)}
            className="card p-4 text-left hover:shadow-md transition-shadow group"
          >
            <div className={`w-10 h-10 rounded-lg ${stat.color} flex items-center justify-center mb-3`}>
              {stat.icon}
            </div>
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-xs text-gray-500 mt-1 group-hover:text-primary transition-colors">{stat.label}</p>
            {stat.note && <p className="text-[11px] text-amber-600 mt-1">{stat.note}</p>}
          </button>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Trend */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-800">Attendance Overview (30 Days)</h2>
            <TrendingUp className="w-4 h-4 text-gray-400" />
          </div>
          {attendanceTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={attendanceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
                <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
                <Tooltip />
                <Line type="monotone" dataKey="present" stroke="#2F7F7F" strokeWidth={2} dot={false} name="Present" />
                <Line type="monotone" dataKey="absent" stroke="#DC3545" strokeWidth={2} dot={false} name="Absent" />
                <Line type="monotone" dataKey="leave" stroke="#FFC107" strokeWidth={2} dot={false} name="Leave" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-sm text-gray-400">
              No attendance data yet
            </div>
          )}
        </div>

        {/* Class Distribution */}
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Class Distribution</h2>
          {classDistribution.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={classDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                  nameKey="name"
                >
                  {classDistribution.map((_, index) => (
                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-sm text-gray-400">
              No class data yet
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-800">Recent Activity</h2>
          <button
            onClick={() => navigate('/activity-log')}
            className="text-xs text-primary hover:underline flex items-center gap-1"
          >
            View All <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        {recentActivities.length > 0 ? (
          <div className="space-y-3">
            {recentActivities.map((activity: any, idx: number) => (
              <div key={idx} className="flex items-start gap-3 py-2 border-b border-gray-100 last:border-0">
                <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-4 h-4 text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700">{activity.action}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{activity.details}</p>
                </div>
                <span className="text-xs text-gray-400 flex-shrink-0">
                  {new Date(activity.createdAt).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-sm text-gray-400">No recent activity</div>
        )}
      </div>
    </div>
  );
}
