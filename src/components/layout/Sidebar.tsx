import { NavLink } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore';
import logoImg from '../../assets/logo.png';
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, CalendarCheck,
  ClipboardList, FileText, StickyNote, HardDrive, Trash2, ScrollText,
  Settings, ChevronLeft, ChevronRight, Wrench,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/students', label: 'Students', icon: Users },
  { to: '/teachers', label: 'Teachers', icon: GraduationCap },
  { to: '/classes', label: 'Classes', icon: BookOpen },
  { to: '/workers', label: 'Workers', icon: Wrench },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/results', label: 'Results', icon: ClipboardList },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/notice', label: 'Notice', icon: StickyNote },
  { to: '/backup', label: 'Backup', icon: HardDrive },
  { to: '/recycle-bin', label: 'Recycle Bin', icon: Trash2 },
  { to: '/activity-log', label: 'Activity Log', icon: ScrollText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useAppStore();

  return (
    <aside
      className={`h-screen flex flex-col flex-shrink-0 transition-all duration-300
        ${sidebarCollapsed ? 'w-[68px]' : 'w-[240px]'}`}
      style={{ backgroundColor: '#2F7F7F' }}
    >
      {/* Logo */}
      <div className="px-3 py-3 border-b border-white/20 flex items-center gap-3 min-h-[64px]">
        <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-white/20 p-0.5">
          <img src={logoImg} alt="Logo" className="w-full h-full object-contain" />
        </div>
        {!sidebarCollapsed && (
          <div className="overflow-hidden">
            <h1 className="text-sm font-bold text-white leading-tight truncate">Jamia Islamia</h1>
            <p className="text-[10px] text-white/70 truncate">Ihya-ul-Uloom</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 overflow-y-auto space-y-0.5">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
              ${isActive
                ? 'bg-white/20 text-white font-semibold'
                : 'text-white/80 hover:bg-white/10 hover:text-white'}
              ${sidebarCollapsed ? 'justify-center px-2' : ''}`
            }
            title={sidebarCollapsed ? item.label : undefined}
          >
            <item.icon className="w-[18px] h-[18px] flex-shrink-0" />
            {!sidebarCollapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Collapse */}
      <div className="border-t border-white/20 p-2">
        <button onClick={toggleSidebar}
          className="w-full flex items-center justify-center p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors">
          {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
}
