// Shared helpers for printable reports (opened in a popup window and printed
// or saved as PDF through the print dialog).
//
// Urdu handling:
//  * An Urdu Nastaliq font is embedded (no internet or installed font needed).
//    It only covers Arabic-script characters, so English text and digits keep
//    using the normal Latin font.
//  * Urdu reports are laid out right-to-left (dir="rtl" on the document), so
//    columns, headings and paragraphs start from the right.
//  * Free-text cells use dir="auto": each cell takes the direction of its own
//    content, so an Urdu name flows right-to-left and is right-aligned even in
//    an English report, and an English value stays left-to-right.
//  * Numbers and codes (serial, roll no., admission no., phone, dates) are
//    isolated as left-to-right so their digits and dashes never get reordered.
// Stored text is never altered; only how it is displayed.

import { URDU_FONT_WOFF2_BASE64 } from '../assets/fonts/notoNastaliqUrdu';

export type ReportLanguage = 'urdu' | 'english';

const URDU_FONT = 'JIIMS Nastaliq';

// Arabic-script blocks plus joiners/marks; Latin falls through to the next font.
const URDU_UNICODE_RANGE =
  'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,' +
  'U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC';

export const REPORT_FONT_STACK =
  `'${URDU_FONT}','Jameel Noori Nastaleeq','Noto Nastaliq Urdu','Segoe UI',Tahoma,Arial,sans-serif`;

/** @font-face rule for the embedded Urdu font. */
export function urduFontFaceCss(): string {
  return `@font-face{font-family:'${URDU_FONT}';font-style:normal;font-weight:400 700;font-display:block;` +
    `src:url(data:font/woff2;base64,${URDU_FONT_WOFF2_BASE64}) format('woff2');unicode-range:${URDU_UNICODE_RANGE};}`;
}

/** Escape a value for interpolation into report HTML. */
export function esc(v: any): string {
  if (v === null || v === undefined) return '';
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Trimmed, escaped value, or a dash when empty. */
export function text(v: any): string {
  const s = v === null || v === undefined ? '' : String(v).trim();
  return s ? esc(s) : '—';
}

/** Inline value isolated from the surrounding text direction. */
export function bdi(v: any, dir: 'auto' | 'ltr' | 'rtl' = 'auto'): string {
  return `<bdi dir="${dir}">${text(v)}</bdi>`;
}

function isEmpty(v: any): boolean {
  return v === null || v === undefined || String(v).trim() === '';
}

/** Table cell for names, addresses, remarks and other free text. Empty → centred dash. */
export function tdText(v: any): string {
  return isEmpty(v) ? '<td class="nil">—</td>' : `<td dir="auto">${text(v)}</td>`;
}

/** Table cell for numbers and codes — always left-to-right, centred. */
export function tdNum(v: any): string {
  return `<td class="num" dir="ltr">${text(v)}</td>`;
}

/** Table cell with pre-built (already escaped) HTML. */
export function tdHtml(html: string, className = ''): string {
  if (!html) return '<td class="nil">—</td>';
  return `<td${className ? ` class="${className}"` : ''}>${html}</td>`;
}

// In an Urdu (right-to-left) report every text cell lines up on the right
// under its heading, even when its content is English (e.g. an exam name);
// the content itself still keeps its own direction.
const BIDI_CSS = 'html[dir="rtl"] td[dir="auto"],html[dir="rtl"] th:not(.num){text-align:right}';

/** `<!DOCTYPE html><html lang dir><head>…</head>` with the Urdu font loaded. */
export function reportHead(language: ReportLanguage, title: string, css: string): string {
  const urdu = language === 'urdu';
  return `<!DOCTYPE html><html lang="${urdu ? 'ur' : 'en'}" dir="${urdu ? 'rtl' : 'ltr'}"><head>` +
    `<meta charset="utf-8"><title>${esc(title)}</title><style>${urduFontFaceCss()}${css}${BIDI_CSS}</style></head>`;
}

/** Wait (briefly) until the embedded Urdu font is ready in the popup. */
async function waitForFonts(w: Window) {
  try {
    const fonts: any = (w.document as any).fonts;
    if (!fonts?.load) return;
    await Promise.race([
      Promise.all([
        fonts.load(`400 16px '${URDU_FONT}'`, 'اردو'),
        fonts.load(`700 16px '${URDU_FONT}'`, 'اردو'),
      ]).then(() => fonts.ready),
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ]);
  } catch { /* print anyway with whatever font is available */ }
}

/**
 * Open the report in a new window and show the print dialog once the Urdu
 * font has loaded (so the PDF/printout never falls back to another font).
 * Returns false if the window could not be opened.
 */
export async function openAndPrint(html: string): Promise<boolean> {
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  await waitForFonts(w);
  setTimeout(() => w.print(), 250);
  return true;
}
