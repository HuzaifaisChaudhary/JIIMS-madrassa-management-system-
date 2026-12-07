import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore';
import {
  Search,
  HardDrive,
  Settings,
  Clock,
  BookOpen,
  X,
  User,
  GraduationCap,
} from 'lucide-react';

export default function TopNav() {
  const navigate = useNavigate();
  const { hijriDate, settings, searchQuery, setSearchQuery, searchResults, performSearch, addToast } = useAppStore();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showSearch, setShowSearch] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearch(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim().length >= 2) {
      performSearch(query);
      setShowSearch(true);
    } else {
      setShowSearch(false);
    }
  };

  const handleBackup = async () => {
    setBackingUp(true);
    try {
      const res = await window.electronAPI.backup.create();
      if (res.success) {
        addToast({ type: 'success', title: 'Backup Created', message: 'System backup completed successfully' });
      } else {
        addToast({ type: 'error', title: 'Backup Failed', message: res.error });
      }
    } catch {
      addToast({ type: 'error', title: 'Backup Failed', message: 'An unexpected error occurred' });
    }
    setBackingUp(false);
  };

  const gregDate = currentTime.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const hijriDisplay = hijriDate
    ? `${hijriDate.day} ${hijriDate.monthName} ${hijriDate.year} AH`
    : '';

  const timeDisplay = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <header className="h-[56px] bg-white border-b border-gray-200 flex items-center justify-between px-5 flex-shrink-0 z-20">
      {/* Left: Dates */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <BookOpen className="w-4 h-4 text-primary" />
          <span className="font-medium text-primary">{hijriDisplay}</span>
        </div>
        <div className="text-xs text-gray-400">{gregDate}</div>
      </div>

      {/* Center: Search */}
      <div ref={searchRef} className="relative w-[360px]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search students, teachers, classes..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            onFocus={() => searchQuery.length >= 2 && setShowSearch(true)}
            className="w-full pl-9 pr-8 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg
              focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(''); setShowSearch(false); }}
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              <X className="w-3.5 h-3.5 text-gray-400 hover:text-gray-600" />
            </button>
          )}
        </div>

        {/* Search Results Dropdown */}
        {showSearch && searchResults && (
          <div className="absolute top-full mt-1 w-full bg-white rounded-lg shadow-lg border border-gray-200 max-h-[400px] overflow-y-auto z-50">
            {searchResults.students?.length > 0 && (
              <div className="p-2">
                <p className="text-xs font-semibold text-gray-400 uppercase px-2 py-1">Students</p>
                {searchResults.students.map((s: any) => (
                  <button
                    key={s.id}
                    onClick={() => { navigate(`/students/${s.id}`); setShowSearch(false); setSearchQuery(''); }}
                    className="w-full flex items-center gap-3 px-2 py-2 rounded-md hover:bg-gray-50 text-left transition-colors"
                  >
                    <User className="w-4 h-4 text-primary flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{s.nameUrdu}</p>
                      <p className="text-xs text-gray-400">Adm: {s.admissionNo} | {s.class?.name}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {searchResults.teachers?.length > 0 && (
              <div className="p-2 border-t border-gray-100">
                <p className="text-xs font-semibold text-gray-400 uppercase px-2 py-1">Teachers</p>
                {searchResults.teachers.map((t: any) => (
                  <button
                    key={t.id}
                    onClick={() => { navigate(`/teachers/${t.id}`); setShowSearch(false); setSearchQuery(''); }}
                    className="w-full flex items-center gap-3 px-2 py-2 rounded-md hover:bg-gray-50 text-left transition-colors"
                  >
                    <GraduationCap className="w-4 h-4 text-secondary flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{t.nameUrdu}</p>
                      <p className="text-xs text-gray-400">CNIC: {t.cnic}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {(!searchResults.students?.length && !searchResults.teachers?.length) && (
              <div className="p-6 text-center text-sm text-gray-400">No results found</div>
            )}
          </div>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <Clock className="w-3.5 h-3.5" />
          <span className="font-medium tabular-nums">{timeDisplay}</span>
        </div>

        <button
          onClick={handleBackup}
          disabled={backingUp}
          className="btn-icon text-gray-500 hover:text-primary"
          title="Backup Now"
        >
          <HardDrive className={`w-4 h-4 ${backingUp ? 'animate-pulse' : ''}`} />
        </button>

        <button
          onClick={() => navigate('/settings')}
          className="btn-icon text-gray-500 hover:text-primary"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
