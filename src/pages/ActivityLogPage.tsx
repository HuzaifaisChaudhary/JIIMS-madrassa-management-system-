import { unwrap } from '../utils/api';
import { useEffect, useState } from 'react';
import {
  Clock, Filter, ChevronLeft, ChevronRight, Activity,
  User, GraduationCap, BookOpen, Calendar, Settings,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import EmptyState from '../components/shared/EmptyState';
import LoadingSpinner from '../components/shared/LoadingSpinner';

const MODULES = ['All', 'Student', 'Teacher', 'Class', 'Attendance', 'Result', 'Backup', 'Settings'];
const MODULE_ICONS: Record<string, any> = {
  Student: User, Teacher: GraduationCap, Class: BookOpen,
  Attendance: Calendar, Settings: Settings,
};

export default function ActivityLogPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 20;

  useEffect(() => { loadLogs(); }, [page, moduleFilter]);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await window.electronAPI.activityLog.getAll({
        page,
        pageSize,
        module: moduleFilter === 'All' ? undefined : moduleFilter,
      });
      const data = res?.success ? res.data : res; setLogs(Array.isArray(data?.logs) ? data.logs : (Array.isArray(data) ? data : []));
      setTotalPages(Math.ceil(((data?.total || data?.logs?.length) || 0) / pageSize) || 1);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const getModuleIcon = (module: string) => {
    const Icon = MODULE_ICONS[module] || Activity;
    return <Icon className="w-4 h-4" />;
  };

  const getModuleColor = (module: string) => {
    const colors: Record<string, string> = {
      Student: 'bg-primary/10 text-primary',
      Teacher: 'bg-secondary/10 text-secondary',
      Class: 'bg-purple-100 text-purple-600',
      Attendance: 'bg-teal-100 text-teal-600',
      Result: 'bg-blue-100 text-blue-600',
      Backup: 'bg-orange-100 text-orange-600',
      Settings: 'bg-gray-100 text-gray-600',
    };
    return colors[module] || 'bg-gray-100 text-gray-600';
  };

  return (
    <div>
      <PageHeader title="Activity Log" subtitle="System activity and audit trail" />

      {/* Module Filter */}
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        <Filter className="w-4 h-4 text-gray-400" />
        {MODULES.map((mod) => (
          <button
            key={mod}
            onClick={() => { setModuleFilter(mod); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
              ${moduleFilter === mod ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            {mod}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={<Activity className="w-8 h-8 text-gray-400" />}
          title="No Activity Logs"
          description="System activities will appear here"
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="divide-y divide-gray-100">
              {logs.map((log: any) => (
                <div key={log.id} className="flex items-start gap-4 p-4 hover:bg-gray-50/50 transition-colors">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${getModuleColor(log.module)}`}>
                    {getModuleIcon(log.module)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getModuleColor(log.module)}`}>
                        {log.module}
                      </span>
                      <span className="text-sm font-medium text-gray-800">{log.action}</span>
                    </div>
                    {log.details && <p className="text-xs text-gray-500 mt-1">{log.details}</p>}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-gray-400 flex-shrink-0">
                    <Clock className="w-3 h-3" />
                    {new Date(log.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-gray-500">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="btn-outline text-xs flex items-center gap-1"
              >
                <ChevronLeft className="w-3 h-3" /> Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="btn-outline text-xs flex items-center gap-1"
              >
                Next <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
