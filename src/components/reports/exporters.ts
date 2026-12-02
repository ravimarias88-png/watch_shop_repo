'use client';
// CSV / PDF exporters driven by the same ReportTable objects rendered on screen.
import { downloadCSV, formatLKR, toDateKey } from '@/lib/format';
import type { Kpi, ReportBundle, ReportView } from './engine';
import { cellKind, formatCell, isNumericKind } from './engine';

export interface ExportMeta {
  shopName: string;
  address: string;
  contactNumber: string;
  generatedBy: string;
  env: string;
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const reportFileName = (view: ReportView, bundle: ReportBundle, ext: 'csv' | 'pdf') =>
  `capital-watch-${slug(view.label)}-${bundle.range.from}_to_${bundle.range.to}.${ext}`;

export function formatKpi(k: Kpi): string {
  if (k.format === 'money') return formatLKR(k.value);
  if (k.format === 'pct') return `${k.value.toFixed(1)}%`;
  if (k.format === 'dec') return k.value.toFixed(2);
  return Math.round(k.value).toLocaleString('en-US');
}

// ---------------------------------------------------------------------------
// CSV — raw numbers (spreadsheet friendly), all tables of the active view.
// ---------------------------------------------------------------------------
export function exportViewCSV(view: ReportView, bundle: ReportBundle, meta: ExportMeta) {
  const rows: Array<Array<string | number>> = [
    ['Report', view.label],
    ['Period / Filters', bundle.filterLabel],
    ['Generated', `${new Date().toLocaleString('en-GB')} by ${meta.generatedBy} (${meta.env})`],
    [],
    ['KPI', 'Value'],
    ...view.kpis.map((k) => [k.label, k.value] as Array<string | number>)
  ];
  for (const t of view.tables) {
    rows.push([], [t.title]);
    if (t.subtitle) rows.push([t.subtitle]);
    rows.push(t.columns);
    if (!t.rows.length) rows.push([t.emptyHint || 'No data']);
    t.rows.forEach((r) => rows.push(r));
    if (t.totals) rows.push(t.totals);
  }
  downloadCSV(reportFileName(view, bundle, 'csv'), [meta.shopName, `${meta.address} • ${meta.contactNumber}`], rows);
}

// ---------------------------------------------------------------------------
// PDF — jspdf + jspdf-autotable (dynamically imported to keep bundles small).
// ---------------------------------------------------------------------------
type RGB = [number, number, number];
const AMBER: RGB = [217, 119, 6];
const SLATE: RGB = [15, 23, 42];
const MUTED: RGB = [100, 116, 139];

export async function exportViewPDF(view: ReportView, bundle: ReportBundle, meta: ExportMeta) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const wide = view.tables.some((t) => t.columns.length > 7);
  const doc = new jsPDF({ orientation: wide ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 12;
  const lastY = () => (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 40;

  // Header
  doc.setFillColor(...AMBER);
  doc.rect(0, 0, pageW, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...SLATE);
  doc.text(meta.shopName, margin, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(`${meta.address}  •  ${meta.contactNumber}`, margin, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...AMBER);
  doc.text(view.label, margin, 26);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(pdfSafe(bundle.filterLabel), margin, 31);
  doc.text(`Generated ${new Date().toLocaleString('en-GB')} by ${meta.generatedBy} (${meta.env})`, pageW - margin, 13, { align: 'right' });

  // KPI strip
  autoTable(doc, {
    startY: 35,
    margin: { left: margin, right: margin },
    head: [view.kpis.map((k) => pdfSafe(k.label))],
    body: [view.kpis.map((k) => pdfSafe(formatKpi(k)))],
    theme: 'grid',
    styles: { fontSize: 8, halign: 'center', cellPadding: 2 },
    headStyles: { fillColor: [255, 251, 235], textColor: [146, 64, 14], fontStyle: 'bold' },
    bodyStyles: { fontStyle: 'bold', textColor: SLATE }
  });

  for (const t of view.tables) {
    let y = lastY() + 8;
    if (y > doc.internal.pageSize.getHeight() - 30) {
      doc.addPage();
      y = 16;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...SLATE);
    doc.text(t.title, margin, y);
    let startY = y + 3;
    if (t.subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...MUTED);
      const lines = doc.splitTextToSize(pdfSafe(t.subtitle), pageW - margin * 2);
      doc.text(lines, margin, y + 4);
      startY = y + 4 + lines.length * 3;
    }
    const numericCols = t.columns.map((_, i) => {
      const sample = t.rows.find((r) => typeof r[i] === 'number')?.[i] ?? t.totals?.[i] ?? '';
      return isNumericKind(cellKind(t, i, sample));
    });
    const fmt = (row: Array<string | number>) => row.map((v, i) => pdfSafe(formatCell(v, cellKind(t, i, v))));
    const columnStyles: Record<number, { halign: 'right' }> = {};
    numericCols.forEach((n, i) => {
      if (n) columnStyles[i] = { halign: 'right' };
    });
    autoTable(doc, {
      startY,
      margin: { left: margin, right: margin },
      head: [t.columns.map(pdfSafe)],
      body: t.rows.length ? t.rows.map(fmt) : [[{ content: t.emptyHint || 'No data for this period.', colSpan: t.columns.length, styles: { halign: 'center', textColor: MUTED } }]],
      foot: t.totals ? [fmt(t.totals)] : undefined,
      showFoot: 'lastPage',
      theme: 'striped',
      styles: { fontSize: t.columns.length > 10 ? 6.5 : 7.5, cellPadding: 1.6, overflow: 'linebreak' },
      headStyles: { fillColor: AMBER, textColor: [255, 255, 255], fontStyle: 'bold' },
      footStyles: { fillColor: [241, 245, 249], textColor: SLATE, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles
    });
  }

  // Footer page numbers
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text(`Capital Watch POS • ${toDateKey(Date.now())} • Page ${p} of ${pages}`, pageW / 2, doc.internal.pageSize.getHeight() - 6, { align: 'center' });
  }
  doc.save(reportFileName(view, bundle, 'pdf'));
}

/** Helvetica in jsPDF only supports WinAnsi — swap unsupported glyphs. */
function pdfSafe(s: string): string {
  return s.replace(/[≤≥→’–×]/g, (c) => ({ '≤': '<=', '≥': '>=', '→': 'to', '’': "'", '–': '-', '×': 'x' })[c] || c);
}
