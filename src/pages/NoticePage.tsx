import { useState } from 'react';
import { Printer, RotateCcw, Type, AlignLeft, Plus, Minus } from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import { useAppStore } from '../store/useAppStore';
import logoImg from '../assets/logo.png';
import nameImg from '../assets/name-urdu.jpeg';

export default function NoticePage() {
  const { addToast } = useAppStore();
  const [notice, setNotice] = useState({
    title: '', body: '',
    date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    showPhone: true,
    muhtamimName: 'حافظ مولانا محمد عدنان',
    fontSize: 16,
  });

  const handlePrint = () => {
    if (!notice.title.trim() && !notice.body.trim()) {
      addToast({ type: 'warning', title: 'Empty', message: 'Add content before printing' });
      return;
    }
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head><title>Notice</title>
      <style>
        @page{margin:1.5cm;size:A4}*{margin:0;padding:0;box-sizing:border-box}
        body{font-family:'Noto Nastaliq Urdu','Jameel Noori Nastaleeq',serif;direction:rtl;min-height:100vh;display:flex;flex-direction:column;position:relative}
        .page{padding:20px;flex:1;display:flex;flex-direction:column;position:relative}
        .header{text-align:center;border-bottom:3px double #2F7F7F;padding-bottom:15px;margin-bottom:20px;position:relative;z-index:2}
        .header img.logo{width:90px;height:90px;object-fit:contain;margin-bottom:6px}
        .header img.name{height:36px;object-fit:contain;margin-bottom:4px}
        .header .subtitle{font-size:11px;color:#555;margin-top:4px}
        .date{text-align:left;font-size:12px;color:#666;margin-bottom:20px;direction:ltr;position:relative;z-index:2}
        .title{text-align:center;font-size:22px;font-weight:bold;margin:15px 0 20px;border-bottom:1px solid #ccc;padding-bottom:10px;position:relative;z-index:2}
        .body{font-size:${notice.fontSize}px;line-height:2.2;white-space:pre-wrap;flex:1;margin-bottom:40px;position:relative;z-index:2}
        .watermark{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:60%;opacity:0.06;z-index:1;pointer-events:none}
        .watermark img{width:100%;height:auto;filter:grayscale(100%) blur(1px)}
        .footer{border-top:2px solid #2F7F7F;padding-top:12px;margin-top:auto;position:relative;z-index:2}
        .footer-row{display:flex;align-items:flex-start;justify-content:space-between;direction:rtl}
        .footer-left,.footer-right{font-size:11px;color:#333}
        .footer-center{text-align:center}
        .footer-center img{height:40px;object-fit:contain;opacity:0.3}
        .muhtamim-name{font-size:13px;font-weight:bold;margin-top:2px}
      </style></head><body><div class="page">
        <div class="watermark"><img src="${logoImg}" alt="" /></div>
        <div class="header"><img class="logo" src="${logoImg}" alt="" /><br/><img class="name" src="${nameImg}" alt="" /><div class="subtitle">حاصل پور منڈی ضلع بہاولپور</div></div>
        <div class="date">${notice.date}</div>
        <div class="title">${notice.title}</div>
        <div class="body">${notice.body}</div>
        <div class="footer"><div class="footer-row">
          <div class="footer-right"><div style="font-weight:bold;font-size:14px">مہتمم</div><div class="muhtamim-name">${notice.muhtamimName}</div></div>
          <div class="footer-center"><img src="${logoImg}" alt="" /></div>
          <div class="footer-left"><div style="font-weight:bold;font-size:13px;margin-bottom:4px">جامعہ اسلامیہ احیاء العلوم</div>
            ${notice.showPhone ? '<div>📞 فون: 03008984650</div><div>واٹس ایپ: 03001884650</div>' : ''}
          </div>
        </div></div></div></body></html>`);
    w.document.close(); w.focus(); setTimeout(() => w.print(), 600);
  };

  const handleReset = () => setNotice({ title: '', body: '', date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), showPhone: true, muhtamimName: 'حافظ مولانا محمد عدنان', fontSize: 16 });

  return (
    <div>
      <PageHeader title="Notice" subtitle="Create and print notices — not saved"
        actions={<div className="flex gap-2">
          <button onClick={handleReset} className="btn-outline flex items-center gap-2"><RotateCcw className="w-4 h-4" /> Reset</button>
          <button onClick={handlePrint} className="btn-primary flex items-center gap-2"><Printer className="w-4 h-4" /> Print</button>
        </div>} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2"><Type className="w-4 h-4" /> Content</h3>
          <div className="space-y-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input type="text" value={notice.date} onChange={(e) => setNotice(p => ({ ...p, date: e.target.value }))} className="input-field" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input type="text" value={notice.title} onChange={(e) => setNotice(p => ({ ...p, title: e.target.value }))}
                className="input-field text-lg font-semibold" dir="auto" placeholder="اعلان / Notice Title" /></div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-medium text-gray-700">Body</label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">Font: {notice.fontSize}px</span>
                  <button onClick={() => setNotice(p => ({ ...p, fontSize: Math.max(12, p.fontSize - 1) }))}
                    className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center hover:bg-gray-200"><Minus className="w-3 h-3" /></button>
                  <button onClick={() => setNotice(p => ({ ...p, fontSize: Math.min(28, p.fontSize + 1) }))}
                    className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center hover:bg-gray-200"><Plus className="w-3 h-3" /></button>
                  <button onClick={() => setNotice(p => ({ ...p, fontSize: 16 }))} className="text-xs text-primary hover:underline">Reset</button>
                </div>
              </div>
              <textarea value={notice.body} onChange={(e) => setNotice(p => ({ ...p, body: e.target.value }))}
                className="input-field min-h-[200px] resize-y" dir="auto" placeholder="Notice body..."
                style={{ fontSize: `${notice.fontSize}px`, lineHeight: '2' }} />
            </div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">مہتمم Name (footer)</label>
              <input type="text" value={notice.muhtamimName} onChange={(e) => setNotice(p => ({ ...p, muhtamimName: e.target.value }))}
                className="input-field" dir="auto" placeholder="حافظ مولانا محمد عدنان" /></div>
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input type="checkbox" checked={notice.showPhone} onChange={(e) => setNotice(p => ({ ...p, showPhone: e.target.checked }))}
                className="rounded border-gray-300 text-primary" /> Show phone numbers
            </label>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2"><AlignLeft className="w-4 h-4" /> Preview</h3>
          <div className="border rounded-lg p-6 bg-white min-h-[500px] flex flex-col relative" dir="rtl">
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 1 }}>
              <img src={logoImg} alt="" className="w-3/5 opacity-[0.06]" style={{ filter: 'grayscale(100%) blur(1px)' }} />
            </div>
            <div className="text-center border-b-2 border-primary pb-3 mb-4 relative z-10">
              <img src={logoImg} alt="" className="w-16 h-16 mx-auto mb-2 object-contain" />
              <img src={nameImg} alt="" className="h-7 mx-auto mb-1 object-contain" />
              <p className="text-[10px] text-gray-500">حاصل پور منڈی ضلع بہاولپور</p>
            </div>
            <div className="text-left text-xs text-gray-500 mb-4 relative z-10" dir="ltr">{notice.date}</div>
            {notice.title && <h3 className="text-center text-lg font-bold mb-4 border-b border-gray-200 pb-2 relative z-10">{notice.title}</h3>}
            {notice.body ? (
              <div className="whitespace-pre-wrap flex-1 mb-6 relative z-10" style={{ fontSize: `${notice.fontSize}px`, lineHeight: '2' }}>{notice.body}</div>
            ) : (
              <div className="text-center py-12 text-gray-300 text-sm flex-1 relative z-10">Preview</div>
            )}
            <div className="border-t-2 border-primary pt-3 mt-auto relative z-10">
              <div className="flex items-start justify-between text-xs text-gray-600">
                <div className="text-left"><p className="font-bold text-sm">مہتمم</p><p className="font-bold text-xs mt-0.5">{notice.muhtamimName}</p></div>
                <div className="text-center"><img src={logoImg} alt="" className="w-8 h-8 mx-auto object-contain opacity-30" /></div>
                <div><p className="font-bold text-sm mb-1">جامعہ اسلامیہ احیاء العلوم</p>
                  {notice.showPhone && <><p>📞 03008984650</p><p>واٹس ایپ: 03001884650</p></>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
