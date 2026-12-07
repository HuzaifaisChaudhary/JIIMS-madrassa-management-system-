import { useEffect, useState } from 'react';
import { Settings, Save, Loader2, Calendar, Building, Image, ChevronRight, Info } from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import { useAppStore } from '../store/useAppStore';

const HIJRI_MONTHS = [
  'Muharram', 'Safar', 'Rabi ul Awal', 'Rabi us Sani',
  'Jumada ul Ula', 'Jumada us Sania', 'Rajab', 'Shaban',
  'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah',
];

function extract(res: any, fallback: any = null) {
  if (res && typeof res === 'object' && 'success' in res) return res.data ?? fallback;
  return res ?? fallback;
}

export default function SettingsPage() {
  const { addToast, fetchHijriDate, refreshSettings } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState('hijri');

  // Jamia Info
  const [jamia, setJamia] = useState({ jamiaName: '', jamiaNameUrdu: '', address: '', phone: '', email: '', logo: '' });

  // Hijri Date
  const [hijriForm, setHijriForm] = useState({ day: 1, month: 1, year: 1446 });
  const [hijriMonths, setHijriMonths] = useState<any[]>([]);

  useEffect(() => { loadSettings(); }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const [settingsRes, hijriRes, monthsRes] = await Promise.all([
        window.electronAPI.settings.getAll(),
        window.electronAPI.hijri.getCurrentDate(),
        window.electronAPI.hijri.getMonths(1446),
      ]);
      const settingsList = extract(settingsRes, []);
      const hijri = extract(hijriRes);
      const months = extract(monthsRes, []);

      const map: Record<string, string> = {};
      if (Array.isArray(settingsList)) settingsList.forEach((s: any) => { map[s.key] = s.value; });

      setJamia({
        jamiaName: map.jamiaName || '', jamiaNameUrdu: map.jamiaNameUrdu || '',
        address: map.address || '', phone: map.phone || '', email: map.email || '', logo: map.logo || '',
      });

      if (hijri) setHijriForm({ day: hijri.day || 1, month: hijri.month || 1, year: hijri.year || 1446 });
      setHijriMonths(Array.isArray(months) ? months : []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const handleSaveJamia = async () => {
    setSaving(true);
    try {
      for (const [key, value] of Object.entries(jamia)) {
        await window.electronAPI.settings.set(key, value);
      }
      addToast({ type: 'success', title: 'Saved', message: 'Jamia information updated' });
      refreshSettings();
    } catch { addToast({ type: 'error', title: 'Error', message: 'Failed to save' }); }
    setSaving(false);
  };

  const handleSetHijriDate = async () => {
    try {
      const res = await window.electronAPI.hijri.setCurrentDate(hijriForm.day, hijriForm.month, hijriForm.year);
      if (res?.success) {
        addToast({ type: 'success', title: 'Date Updated', message: `Hijri date set to ${hijriForm.day} ${HIJRI_MONTHS[hijriForm.month - 1]} ${hijriForm.year}` });
        fetchHijriDate();
      } else {
        addToast({ type: 'error', title: 'Error', message: res?.error || 'Failed' });
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Failed to set date' }); }
  };

  const handleAdvanceMonth = async () => {
    try {
      const res = await window.electronAPI.hijri.advanceMonth();
      if (res?.success) {
        addToast({ type: 'success', title: 'Month Advanced', message: 'Hijri calendar advanced to next month' });
        fetchHijriDate();
        loadSettings();
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Advance failed' }); }
  };

  const handleSetMonthDays = async (monthNumber: number, year: number, days: number) => {
    try {
      const res = await window.electronAPI.hijri.setMonthDays(monthNumber, year, days);
      if (res?.success) {
        addToast({ type: 'success', title: 'Updated', message: `Month set to ${days} days` });
        loadSettings();
      }
    } catch { addToast({ type: 'error', title: 'Error', message: 'Update failed' }); }
  };

  const handleSelectLogo = async () => {
    try {
      const result = await window.electronAPI.selectFile({ filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }] });
      let filePath: string | null = null;
      if (typeof result === 'string') filePath = result;
      else if (result?.success && typeof result.data === 'string') filePath = result.data;
      else if (result?.filePaths?.[0]) filePath = result.filePaths[0];
      if (filePath) setJamia((p) => ({ ...p, logo: filePath! }));
    } catch (err) { console.error(err); }
  };

  const sections = [
    { key: 'hijri', label: 'Hijri Calendar', icon: Calendar },
    { key: 'jamia', label: 'Jamia Information', icon: Building },
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage system configuration" />
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <div className="card p-2">
            {sections.map((sec) => (
              <button key={sec.key} onClick={() => setActiveSection(sec.key)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors text-left
                  ${activeSection === sec.key ? 'bg-primary/10 text-primary' : 'text-gray-600 hover:bg-gray-50'}`}>
                <sec.icon className="w-4 h-4" />{sec.label}
                {activeSection === sec.key && <ChevronRight className="w-4 h-4 ml-auto" />}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3">
          {/* Hijri Calendar */}
          {activeSection === 'hijri' && (
            <div className="space-y-6">
              {/* Set Current Date */}
              <div className="card p-6">
                <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-4">
                  <Calendar className="w-5 h-5 text-primary" /> Set Current Hijri Date
                </h3>
                <div className="card p-4 bg-blue-50/50 border-blue-200 mb-4">
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-blue-800">Set the correct Islamic date here. This date will be used for all attendance records.</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Day</label>
                    <input type="number" min={1} max={30} value={hijriForm.day}
                      onChange={(e) => setHijriForm((p) => ({ ...p, day: Number(e.target.value) }))} className="input-field" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
                    <select value={hijriForm.month} onChange={(e) => setHijriForm((p) => ({ ...p, month: Number(e.target.value) }))} className="input-field">
                      {HIJRI_MONTHS.map((name, idx) => <option key={idx} value={idx + 1}>{idx + 1} — {name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
                    <input type="number" min={1400} max={1500} value={hijriForm.year}
                      onChange={(e) => setHijriForm((p) => ({ ...p, year: Number(e.target.value) }))} className="input-field" />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button onClick={handleSetHijriDate} className="btn-primary flex items-center gap-2">
                    <Save className="w-4 h-4" /> Set Date
                  </button>
                  <button onClick={handleAdvanceMonth} className="btn-outline">Advance to Next Month</button>
                </div>
              </div>

              {/* Month Days */}
              <div className="card p-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">Month Days (29 or 30)</h3>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead><tr><th>#</th><th>Month</th><th>Days</th><th>Set Days</th></tr></thead>
                    <tbody>
                      {hijriMonths.map((m: any) => (
                        <tr key={m.monthNumber}>
                          <td className="text-gray-400">{m.monthNumber}</td>
                          <td className="font-medium">{m.monthName}</td>
                          <td><span className="font-semibold">{m.days}</span></td>
                          <td>
                            <div className="flex gap-1">
                              <button onClick={() => handleSetMonthDays(m.monthNumber, hijriForm.year, 29)}
                                className={`px-3 py-1 rounded-md text-xs font-medium ${m.days === 29 ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>29</button>
                              <button onClick={() => handleSetMonthDays(m.monthNumber, hijriForm.year, 30)}
                                className={`px-3 py-1 rounded-md text-xs font-medium ${m.days === 30 ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>30</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Jamia Information */}
          {activeSection === 'jamia' && (
            <div className="card p-6 space-y-6">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Building className="w-5 h-5 text-primary" /> Jamia Information</h3>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Logo</label>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl bg-gray-100 border-2 border-dashed border-gray-300 overflow-hidden flex items-center justify-center">
                    {jamia.logo ? <img src={`local-file://${jamia.logo}`} alt="Logo" className="w-full h-full object-contain" /> : <Image className="w-8 h-8 text-gray-400" />}
                  </div>
                  <button onClick={handleSelectLogo} className="btn-outline text-sm">{jamia.logo ? 'Change' : 'Select Logo'}</button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Name (English)</label>
                  <input type="text" value={jamia.jamiaName} onChange={(e) => setJamia((p) => ({ ...p, jamiaName: e.target.value }))} className="input-field" placeholder="Jamia Islamia Ihya-ul-Uloom" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Name (Urdu)</label>
                  <input type="text" value={jamia.jamiaNameUrdu} onChange={(e) => setJamia((p) => ({ ...p, jamiaNameUrdu: e.target.value }))} className="input-field" dir="rtl" /></div>
              </div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <input type="text" value={jamia.address} onChange={(e) => setJamia((p) => ({ ...p, address: e.target.value }))} className="input-field" dir="auto" /></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input type="text" value={jamia.phone} onChange={(e) => setJamia((p) => ({ ...p, phone: e.target.value }))} className="input-field" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input type="text" value={jamia.email} onChange={(e) => setJamia((p) => ({ ...p, email: e.target.value }))} className="input-field" /></div>
              </div>
              <div className="flex justify-end pt-4 border-t border-gray-100">
                <button onClick={handleSaveJamia} disabled={saving} className="btn-primary flex items-center gap-2">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Settings
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
