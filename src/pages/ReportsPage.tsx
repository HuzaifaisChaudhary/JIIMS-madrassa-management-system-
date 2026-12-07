import { useEffect, useState } from 'react';
import { Loader2, Users, GraduationCap, Calendar, BookOpen, BarChart2, Printer, Briefcase } from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import { useAppStore } from '../store/useAppStore';
import {
  ReportLanguage, REPORT_FONT_STACK, reportHead, openAndPrint,
  esc, bdi, tdText, tdNum, tdHtml,
} from '../utils/printReport';

function extract(res: any, fb: any = []) {
  if (res?.success && res?.data) return res.data;
  if (Array.isArray(res)) return res;
  return fb;
}

// ── Labels ──────────────────────────────────────────────────────────────────
const LABELS = {
  english: {
    institute: 'Jamia Islamia Ihya-ul-Uloom',
    location: 'حاصل پور منڈی ضلع بہاولپور',
    generated: 'Generated',
    footer: 'Jamia Islamia Ihya-ul-Uloom Management System',
    phone: 'Phone', whatsapp: 'WhatsApp',
    sr: '#', studentName: 'Student Name', fatherName: "Father's Name", rollNo: 'Roll No', admNo: 'Admission No',
    address: 'Address', lastClass: 'Last Class', phoneNo: 'Phone No', status: 'Status',
    leavingDate: 'Completion / Leaving Date', completionDate: 'Completion Date', remarks: 'Remarks',
    name: 'Name', cnic: 'CNIC', idNo: 'CNIC / ID No', type: 'Type', classes: 'Classes',
    cls: 'Class', department: 'Department', students: 'Students', teacher: 'Teacher',
    totalActive: 'Total active students', totalRecords: 'Total records', totalTeachers: 'Total teachers',
    totalWorkers: 'Total workers', studentsWord: 'students', noRecords: 'No records found',
    classMissing: 'Class no longer exists', stage: 'Stage',
    statuses: { COMPLETED: 'Completed', PARTIAL: 'Partially Completed', ACTIVE: 'Active' } as Record<string, string>,
    departments: { HIFZ: 'Hifz', DARS: 'Dars-e-Nizami' } as Record<string, string>,
    hijriMonths: ['Muharram', 'Safar', 'Rabi ul Awal', 'Rabi us Sani', 'Jumada ul Ula', 'Jumada us Sania', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah'],
    titles: {
      general: 'Active Students',
      historical: 'Completed / Partially Completed / Left Students',
      classActive: (n: string) => `Class Report — ${n} — Active Students`,
      classCompleted: (n: string) => `Class Report — ${n} — Completed / Partially Completed Students`,
      teachers: 'Teacher List',
      workers: 'Workers / Non-Teaching Staff',
      classSummary: 'Class Summary',
    },
  },
  urdu: {
    institute: 'جامعہ اسلامیہ احیاء العلوم',
    location: 'حاصل پور منڈی ضلع بہاولپور',
    generated: 'تاریخ اجراء',
    footer: 'جامعہ اسلامیہ احیاء العلوم مینجمنٹ سسٹم',
    phone: 'فون', whatsapp: 'واٹس ایپ',
    sr: 'نمبر شمار', studentName: 'نام طالب علم', fatherName: 'ولدیت', rollNo: 'رول نمبر', admNo: 'داخلہ نمبر',
    address: 'پتہ', lastClass: 'آخری جماعت', phoneNo: 'فون نمبر', status: 'کیفیت',
    leavingDate: 'تاریخ فراغت / ترک', completionDate: 'تاریخ فراغت', remarks: 'ریمارکس',
    name: 'نام', cnic: 'شناختی کارڈ نمبر', idNo: 'شناختی کارڈ نمبر', type: 'شعبہ', classes: 'جماعتیں',
    cls: 'جماعت', department: 'شعبہ', students: 'طلبہ', teacher: 'استاد',
    totalActive: 'کل موجودہ طلبہ', totalRecords: 'کل ریکارڈ', totalTeachers: 'کل اساتذہ',
    totalWorkers: 'کل عملہ', studentsWord: 'طلبہ', noRecords: 'کوئی ریکارڈ موجود نہیں',
    classMissing: 'جماعت موجود نہیں', stage: 'مرحلہ',
    statuses: { COMPLETED: 'مکمل', PARTIAL: 'جزوی مکمل', ACTIVE: 'موجودہ' } as Record<string, string>,
    departments: { HIFZ: 'حفظ القرآن', DARS: 'درس نظامی' } as Record<string, string>,
    hijriMonths: ['محرم', 'صفر', 'ربیع الاول', 'ربیع الثانی', 'جمادی الاول', 'جمادی الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ'],
    titles: {
      general: 'موجودہ طلبہ کی فہرست',
      historical: 'فارغ التحصیل، جزوی مکمل اور تعلیم چھوڑنے والے طلبہ',
      classActive: (n: string) => `جماعت رپورٹ — ${n} — موجودہ طلبہ`,
      classCompleted: (n: string) => `جماعت رپورٹ — ${n} — فارغ / جزوی مکمل طلبہ`,
      teachers: 'اساتذہ کی فہرست',
      workers: 'عملہ (غیر تدریسی) کی فہرست',
      classSummary: 'جماعتوں کا خلاصہ',
    },
  },
};
type Labels = typeof LABELS.english;

// ── Formatting helpers ──────────────────────────────────────────────────────
function formatGregDate(v: any): string {
  if (!v) return '';
  const d = new Date(v);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Gregorian date (left-to-right) with the Hijri date under it when stored. */
function leavingDateCell(s: any, t: Labels): string {
  const greg = formatGregDate(s.completedDate);
  const hijri = s.completedDateHijriDay && s.completedDateHijriMonth
    ? `${s.completedDateHijriDay} ${t.hijriMonths[(s.completedDateHijriMonth || 1) - 1] || ''} ${s.completedDateHijriYear || ''}`.trim()
    : '';
  const parts = [greg ? bdi(greg, 'ltr') : '', hijri ? `<span class="sub">${bdi(hijri)}</span>` : ''].filter(Boolean);
  return tdHtml(parts.join('<br/>'), 'num');
}

function remarksCell(s: any, t: Labels): string {
  const parts = [s.completedRemarks, s.partialReason, s.partialStage ? `${t.stage}: ${String(s.partialStage).trim()}` : '', s.remarks]
    .map((p) => (p || '').toString().trim())
    .filter(Boolean);
  const unique = [...new Set(parts)];
  return unique.length ? `<td dir="auto">${unique.map((p) => bdi(p)).join(' · ')}</td>` : tdText('');
}

function statusCell(status: string, t: Labels): string {
  return tdText(t.statuses[status] || status);
}

function departmentLabel(cls: any, language: ReportLanguage, t: Labels): string {
  if (!cls) return '';
  const type = cls.parent?.type || cls.type;
  if (language === 'urdu') return t.departments[type] || cls.parent?.name || type || '';
  return cls.parent?.name || t.departments[type] || type || '';
}

// 'num' columns are centred; 'ur' columns hold Urdu data (names, classes,
// addresses), so their heading is aligned to the right like the Urdu text
// beneath it, also in English reports.
const th = (label: string, kind: '' | 'num' | 'ur' = '') => `<th${kind ? ` class="${kind}"` : ''}>${esc(label)}</th>`;

function table(headers: string, rows: string[], colCount: number, t: Labels): string {
  const body = rows.length ? rows.join('') : `<tr><td class="empty" colspan="${colCount}">${esc(t.noRecords)}</td></tr>`;
  return `<table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table>`;
}

/** Summary strip above a table: label/value pairs; values isolated for mixed text. */
function info(items: Array<[string, string]>): string {
  return `<div class="info">${items.map(([label, value]) => `<span class="item"><strong>${esc(label)}:</strong> ${value}</span>`).join('<span class="sep">|</span>')}</div>`;
}

// Reports with many columns print landscape so addresses and remarks stay readable.
const REPORT_TYPES = [
  { key: 'student-general', label: 'General Active Students', desc: 'Name, father name, roll no. and admission no.', icon: Users },
  { key: 'student-historical', label: 'Completed / Partial / Left', desc: 'Alumni with last class, phone, status and date', icon: Calendar },
  { key: 'class-report', label: 'Class Report', desc: 'One class: active or completed students, with addresses', icon: BookOpen },
  { key: 'teacher-list', label: 'Teacher List', desc: 'All teachers with address and classes', icon: GraduationCap },
  { key: 'worker-list', label: 'Workers / Non-Teaching Staff', desc: 'Name, ID card no., phone and address', icon: Briefcase },
  { key: 'class-summary', label: 'Class Summary', desc: 'Overview of all classes', icon: BarChart2 },
];

const REPORT_CSS = (landscape: boolean) => `
  @page { margin: 1.2cm; size: A4${landscape ? ' landscape' : ''}; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: ${REPORT_FONT_STACK}; padding: 20px; color: #333; font-size: 13px; }
  .header { text-align: center; border-bottom: 3px double #2F7F7F; padding-bottom: 10px; margin-bottom: 14px; }
  .header h1 { color: #2F7F7F; font-size: 20px; margin-bottom: 2px; }
  .header p { font-size: 12px; color: #666; }
  .title { text-align: center; font-size: 17px; font-weight: bold; margin: 10px 0; color: #2F7F7F; }
  .date { text-align: end; font-size: 11px; color: #999; margin-bottom: 8px; }
  .info { font-size: 13px; margin-bottom: 12px; padding: 8px 12px; background: #f6f8f8; border-radius: 6px; }
  .info .sep { color: #bbb; margin: 0 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  thead { display: table-header-group; }
  th { background: #2F7F7F; color: #fff; padding: 7px 8px; text-align: start; font-size: 11px; font-weight: 600; }
  td { padding: 5px 8px; border-bottom: 1px solid #e8e8e8; text-align: start; vertical-align: middle; }
  th.num, td.num { text-align: center; white-space: nowrap; }
  th.ur { text-align: right; }
  td.nil { text-align: center; color: #999; }
  td .sub { color: #777; font-size: 0.92em; }
  tbody tr:nth-child(even) td { background: #fafafa; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  tr.group td { background: #e6f0f0; color: #1f5f5f; font-weight: 700; border-bottom: 1px solid #c9dede; }
  tr.group .muted { font-weight: 400; color: #4b7a7a; }
  td.empty { text-align: center; color: #999; padding: 16px; }
  .footer { text-align: center; font-size: 10px; color: #999; margin-top: 24px; border-top: 1px solid #ddd; padding-top: 8px; }
  /* Urdu: Nastaliq needs a slightly larger size and taller lines to stay legible. */
  html[lang="ur"] body { font-size: 14px; }
  html[lang="ur"] .header h1 { font-size: 24px; }
  html[lang="ur"] .title { font-size: 19px; }
  html[lang="ur"] .info { font-size: 14px; line-height: 2.1; }
  html[lang="ur"] table { font-size: 13.5px; }
  html[lang="ur"] th { font-size: 13px; font-weight: 700; }
  html[lang="ur"] .footer { font-size: 11px; }
  td, th { line-height: 1.9; }
`;

export default function ReportsPage() {
  const { addToast } = useAppStore();
  const [selectedReport, setSelectedReport] = useState('');
  const [language, setLanguage] = useState<ReportLanguage>('english');
  const [generating, setGenerating] = useState(false);
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [classGroup, setClassGroup] = useState<'active' | 'completed'>('active');

  useEffect(() => {
    (async () => {
      const res = await window.electronAPI.classes.getAll();
      const arr = extract(res);
      setClasses(Array.isArray(arr) ? arr.filter((c: any) => c.parentId) : []);
    })();
  }, []);

  const buildBody = (data: any, t: Labels): { title: string; body: string; landscape: boolean } => {
    const students: any[] = Array.isArray(data.students) ? data.students : [];
    const num = (n: any) => bdi(n, 'ltr');

    switch (selectedReport) {
      case 'student-general': {
        // Rows grouped under class headings (roll numbers repeat between
        // classes); columns are exactly: #, name, father, roll no., adm no.
        const rows: string[] = [];
        let serial = 0;
        let currentKey: string | null = null;
        const groupSize = new Map<string, number>();
        const keyOf = (s: any) => (s.class ? s.classId : '__missing__');
        students.forEach((s) => groupSize.set(keyOf(s), (groupSize.get(keyOf(s)) || 0) + 1));
        for (const s of students) {
          const key = keyOf(s);
          if (key !== currentKey) {
            currentKey = key;
            const dept = departmentLabel(s.class, language, t);
            const name = s.class ? bdi(s.class.name) : esc(t.classMissing);
            rows.push(`<tr class="group"><td colspan="5">${name} <span class="muted">${dept ? `— ${bdi(dept)} ` : ''}(${num(groupSize.get(key))} ${esc(t.studentsWord)})</span></td></tr>`);
          }
          rows.push(`<tr>${tdNum(++serial)}${tdText(s.nameUrdu)}${tdText(s.fatherNameUrdu)}${tdNum(s.rollNo)}${tdNum(s.admissionNo)}</tr>`);
        }
        return {
          title: t.titles.general,
          landscape: false,
          body: info([[t.totalActive, num(students.length)]]) +
            table(th(t.sr, 'num') + th(t.studentName, 'ur') + th(t.fatherName, 'ur') + th(t.rollNo, 'num') + th(t.admNo, 'num'), rows, 5, t),
        };
      }
      case 'student-historical': {
        const rows = students.map((s, i) => `<tr>${tdNum(i + 1)}${tdText(s.nameUrdu)}${tdText(s.fatherNameUrdu)}${tdText(s.lastClassName)}${tdNum(s.rollNo)}${tdNum(s.admissionNo)}${tdNum(s.phone)}${statusCell(s.status, t)}${leavingDateCell(s, t)}${remarksCell(s, t)}</tr>`);
        return {
          title: t.titles.historical,
          landscape: true,
          body: info([[t.totalRecords, num(students.length)]]) +
            table(th(t.sr, 'num') + th(t.studentName, 'ur') + th(t.fatherName, 'ur') + th(t.lastClass, 'ur') + th(t.rollNo, 'num') + th(t.admNo, 'num') +
              th(t.phoneNo, 'num') + th(t.status) + th(t.leavingDate, 'num') + th(t.remarks, 'ur'), rows, 10, t),
        };
      }
      case 'class-report': {
        const cls = data.class || {};
        const teacher = cls.teachers?.[0]?.teacher?.nameUrdu;
        const completed = data.group === 'completed';
        const head = info([
          [t.cls, bdi(cls.name)],
          [t.department, bdi(departmentLabel(cls, language, t))],
          [t.teacher, bdi(teacher)],
          [completed ? t.totalRecords : t.students, num(students.length)],
        ]);
        if (completed) {
          const rows = students.map((s, i) => `<tr>${tdNum(i + 1)}${tdText(s.nameUrdu)}${tdText(s.fatherNameUrdu)}${tdNum(s.rollNo)}${tdNum(s.admissionNo)}${tdNum(s.phone)}${tdText(s.address)}${statusCell(s.status, t)}${leavingDateCell(s, t)}${remarksCell(s, t)}</tr>`);
          return {
            title: t.titles.classCompleted(cls.name || ''),
            landscape: true,
            body: head + table(th(t.sr, 'num') + th(t.studentName, 'ur') + th(t.fatherName, 'ur') + th(t.rollNo, 'num') + th(t.admNo, 'num') + th(t.phoneNo, 'num') +
              th(t.address, 'ur') + th(t.status) + th(t.completionDate, 'num') + th(t.remarks, 'ur'), rows, 10, t),
          };
        }
        const rows = students.map((s, i) => `<tr>${tdNum(i + 1)}${tdText(s.nameUrdu)}${tdText(s.fatherNameUrdu)}${tdNum(s.rollNo)}${tdNum(s.admissionNo)}${tdNum(s.phone)}${tdText(s.address)}</tr>`);
        return {
          title: t.titles.classActive(cls.name || ''),
          landscape: false,
          body: head + table(th(t.sr, 'num') + th(t.studentName, 'ur') + th(t.fatherName, 'ur') + th(t.rollNo, 'num') + th(t.admNo, 'num') + th(t.phoneNo, 'num') + th(t.address, 'ur'), rows, 7, t),
        };
      }
      case 'teacher-list': {
        const teachers: any[] = Array.isArray(data.teachers) ? data.teachers : [];
        const typeLabel = (type: string) => (type === 'HIFZ_TEACHER' ? t.departments.HIFZ : t.departments.DARS);
        const rows = teachers.map((tc, i) => `<tr>${tdNum(i + 1)}${tdText(tc.nameUrdu)}${tdNum(tc.cnic)}${tdNum(tc.phone)}${tdText(typeLabel(tc.type))}` +
          `${tdText((tc.classAssignments || []).map((ca: any) => ca.class?.name).filter(Boolean).join('، '))}${tdText(tc.address)}</tr>`);
        return {
          title: t.titles.teachers,
          landscape: true,
          body: info([[t.totalTeachers, num(teachers.length)]]) +
            table(th(t.sr, 'num') + th(t.name, 'ur') + th(t.cnic, 'num') + th(t.phoneNo, 'num') + th(t.type) + th(t.classes, 'ur') + th(t.address, 'ur'), rows, 7, t),
        };
      }
      case 'worker-list': {
        const workers: any[] = Array.isArray(data.workers) ? data.workers : [];
        const rows = workers.map((w, i) => `<tr>${tdNum(i + 1)}${tdText(w.name)}${tdNum(w.cnic)}${tdNum(w.phone)}${tdText(w.address)}</tr>`);
        return {
          title: t.titles.workers,
          landscape: false,
          body: info([[t.totalWorkers, num(workers.length)]]) +
            table(th(t.sr, 'num') + th(t.name, 'ur') + th(t.idNo, 'num') + th(t.phoneNo, 'num') + th(t.address, 'ur'), rows, 5, t),
        };
      }
      case 'class-summary': {
        const list: any[] = (Array.isArray(data.classes) ? data.classes : []).filter((c: any) => c.parentId);
        const rows = list.map((c, i) => `<tr>${tdNum(i + 1)}${tdText(c.name)}${tdText(departmentLabel(c, language, t))}${tdNum(c._count?.students || 0)}${tdText(c.teachers?.[0]?.teacher?.nameUrdu)}</tr>`);
        return {
          title: t.titles.classSummary,
          landscape: false,
          body: table(th(t.sr, 'num') + th(t.cls, 'ur') + th(t.department) + th(t.students, 'num') + th(t.teacher, 'ur'), rows, 5, t),
        };
      }
      default:
        return { title: data.title || 'Report', landscape: false, body: '' };
    }
  };

  const handleGenerate = async () => {
    if (!selectedReport) return;
    if (selectedReport === 'class-report' && !selectedClassId) {
      addToast({ type: 'warning', title: 'Select Class', message: 'Please select a class for the report' });
      return;
    }
    setGenerating(true);
    try {
      const res = await window.electronAPI.reports.generate({
        type: selectedReport,
        language,
        filters: { classId: selectedClassId, group: classGroup },
      });
      const data = res?.success ? res.data : null;
      if (!data) { addToast({ type: 'error', title: 'Error', message: res?.error || 'Failed' }); setGenerating(false); return; }

      const t = LABELS[language];
      const { title, body, landscape } = buildBody(data, t);
      const now = new Date();
      const stamp = `${now.toLocaleDateString('en-GB')} ${now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;

      const html = reportHead(language, title, REPORT_CSS(landscape)) + `<body>
          <div class="header">
            <h1>${esc(t.institute)}</h1>
            <p>${esc(t.location)}</p>
          </div>
          <div class="title" dir="auto">${esc(title)}</div>
          <div class="date">${esc(t.generated)}: ${bdi(stamp, 'ltr')}</div>
          ${body}
          <div class="footer">${esc(t.footer)} | ${esc(t.phone)}: ${bdi('03008984650', 'ltr')} | ${esc(t.whatsapp)}: ${bdi('03001884650', 'ltr')}</div>
        </body></html>`;

      const opened = await openAndPrint(html);
      if (!opened) { addToast({ type: 'error', title: 'Error', message: 'Could not open print window' }); setGenerating(false); return; }

      addToast({ type: 'success', title: 'Report Ready', message: 'Use Ctrl+S in the print dialog to save as PDF' });
    } catch { addToast({ type: 'error', title: 'Error', message: 'Report generation failed' }); }
    setGenerating(false);
  };

  return (
    <div>
      <PageHeader title="Reports" subtitle="Generate and print reports" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Select Report Type</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {REPORT_TYPES.map((report) => (
              <button key={report.key} onClick={() => setSelectedReport(report.key)}
                className={`card p-4 text-left transition-all hover:shadow-md ${selectedReport === report.key ? 'ring-2 ring-primary border-primary/30' : ''}`}>
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${selectedReport === report.key ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}>
                    <report.icon className="w-5 h-5" /></div>
                  <div><h4 className="text-sm font-semibold text-gray-800">{report.label}</h4>
                    <p className="text-xs text-gray-400 mt-0.5">{report.desc}</p></div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Options</h3>
          <div className="card p-5 space-y-4">
            {selectedReport === 'class-report' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Class</label>
                  <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} className="input-field">
                    <option value="">Choose class...</option>
                    {classes.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Students</label>
                  <div className="flex gap-2">
                    <button onClick={() => setClassGroup('active')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium ${classGroup === 'active' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}`}>Active</button>
                    <button onClick={() => setClassGroup('completed')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium ${classGroup === 'completed' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}`}>Completed / Partial</button>
                  </div>
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
              <div className="flex gap-2">
                <button onClick={() => setLanguage('urdu')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium ${language === 'urdu' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}`}>اردو</button>
                <button onClick={() => setLanguage('english')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium ${language === 'english' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}`}>English</button>
              </div>
            </div>
            <button onClick={handleGenerate} disabled={!selectedReport || generating} className="w-full btn-primary flex items-center justify-center gap-2">
              {generating ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</> : <><Printer className="w-4 h-4" /> Generate & Print</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
