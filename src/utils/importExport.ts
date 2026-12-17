import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  LEDGER_FONT_BOLD_BASE64,
  LEDGER_FONT_REGULAR_BASE64,
} from '../assets/fonts/ledgerFontBase64';
import {
  BUSINESS_COLOR_LIST,
  Business,
  BusinessColorId,
  BusinessDetails,
  DEFAULT_CURRENCY,
  EMPTY_BUSINESS_DETAILS,
  JournalEntry,
  LedgerLine,
  SaleRecord,
} from '../types/ledger';
import {
  computeBusinessLedger,
  computeBusinessSummary,
  computeEntryLedger,
  formatDisplayDate,
  formatMoney,
  generateId,
  getTodayOSDate,
  round2,
} from './ledgerMath';

const LEDGER_FONT = 'LedgerSans';

/** Registers a Unicode font once per document so ₦ and other symbols render correctly. */
function useLedgerFont(doc: jsPDF, stylesWithFont?: Record<string, unknown>): void {
  doc.addFileToVFS('LedgerSans-Regular.ttf', LEDGER_FONT_REGULAR_BASE64);
  doc.addFileToVFS('LedgerSans-Bold.ttf', LEDGER_FONT_BOLD_BASE64);
  doc.addFont('LedgerSans-Regular.ttf', LEDGER_FONT, 'normal');
  doc.addFont('LedgerSans-Bold.ttf', LEDGER_FONT, 'bold');
  doc.setFont(LEDGER_FONT, 'normal');
  if (stylesWithFont) {
    // Autotable accepts a font name in its styles; callers pass their style objects here.
    Object.values(stylesWithFont).forEach((style) => {
      if (style && typeof style === 'object') (style as Record<string, unknown>).font = LEDGER_FONT;
    });
  }
}

const LEDGER_HEADERS = [
  'Business Name',
  'Currency',
  'Color',
  'Entry #',
  'Row Type',
  'Date',
  'Item / Note',
  'Unit Price',
  'Units',
  'Debit (Price x Units)',
  'Credit',
  'Payment Method',
  'Confirmed',
  'Remaining Balance',
];

/** Older exported files used letter labels; accept both spellings. */
function readField(row: Record<string, unknown>, current: string, legacy: string): unknown {
  const value = row[current];
  return value === undefined || value === '' ? row[legacy] ?? value : value;
}

export function buildAllLedgerRows(businesses: Business[]): (string | number)[][] {
  const rows: (string | number)[][] = [LEDGER_HEADERS];

  businesses.forEach((biz) => {
    if (biz.entries.length === 0) {
      rows.push([
        biz.name,
        biz.currency,
        biz.colorId,
        0,
        'BUSINESS_EMPTY',
        getTodayOSDate(),
        '',
        0,
        0,
        0,
        0,
        '',
        '',
        0,
      ]);
      return;
    }

    biz.entries.forEach((entry, idx) => {
      const computed = computeEntryLedger(entry, idx + 1);
      rows.push([
        biz.name,
        biz.currency,
        biz.colorId,
        computed.entryNumber,
        'INVENTORY DEBIT',
        entry.date,
        entry.itemNote || `Inventory Batch #${computed.entryNumber}`,
        entry.unitPrice,
        entry.units,
        computed.debitTotal,
        '',
        '',
        'YES',
        computed.debitTotal,
      ]);

      computed.sortedSales.forEach((row) => {
        rows.push([
          biz.name,
          biz.currency,
          biz.colorId,
          computed.entryNumber,
          'SALE CREDIT',
          row.sale.date,
          row.sale.note || '',
          '',
          '',
          '',
          row.sale.amount,
          row.sale.method === 'cash' ? 'Cash' : 'Bank Transfer',
          row.sale.confirmed ? 'Confirmed' : 'Pending',
          row.sale.confirmed ? row.remainingAfter : 'Unconfirmed',
        ]);
      });
    });
  });

  return rows;
}

export function buildAllLedgerCSV(businesses: Business[]): string {
  return buildAllLedgerRows(businesses)
    .map((cols) =>
      cols.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','),
    )
    .join('\n');
}

export function exportAllBusinessesCSV(businesses: Business[]): void {
  const csvContent = buildAllLedgerCSV(businesses);

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `golden-kobo-plus-ledger-${getTodayOSDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildLedgerWorkbook(businesses: Business[]): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary
  const summaryRows: (string | number)[][] = [
    [
      'Business Name',
      'Currency',
      'Total Inventory (Debit)',
      'Total Sales Entries',
      'Confirmed Sales (Credit)',
      'Remaining Balance',
      'Status',
    ],
  ];

  businesses.forEach((biz) => {
    const s = computeBusinessSummary(biz);
    summaryRows.push([
      biz.name,
      biz.currency,
      s.totalInventoryDebit,
      s.totalSalesEntries,
      s.totalConfirmedSales,
      s.remainingBalance,
      s.totalInventoryDebit > 0 && s.remainingBalance === 0 ? 'Balanced' : 'Open',
    ]);
  });

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

  // Sheet 2: Detailed Journal Ledger
  const ledgerRows = buildAllLedgerRows(businesses);
  const ledgerSheet = XLSX.utils.aoa_to_sheet(ledgerRows);
  XLSX.utils.book_append_sheet(wb, ledgerSheet, 'Journal Ledger');

  return wb;
}

export function exportAllBusinessesXLSX(businesses: Business[]): void {
  XLSX.writeFile(
    buildLedgerWorkbook(businesses),
    `golden-kobo-plus-ledger-${getTodayOSDate()}.xlsx`,
  );
}

function encodeBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeBase64Utf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function exportAllBusinessesPDF(businesses: Business[]): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  useLedgerFont(doc);

  // Embed structured payload in PDF keywords so our PDFs can be re-imported cleanly
  const compactPayload = JSON.stringify(businesses);
  const b64Payload = encodeBase64Utf8(compactPayload);
  doc.setProperties({
    title: `Golden Kobo Plus Ledger Report (${getTodayOSDate()})`,
    creator: 'Dronebug Technologies and Services',
    keywords: `DRONEBUG_LEDGER_B64:${b64Payload}:END_LEDGER`,
  });

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('Golden Kobo Plus Ledger — Business Accounting Report', 40, 42);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated: ${formatDisplayDate(getTodayOSDate())}  ·  Built by Dronebug Technologies and Services`,
    40,
    58,
  );

  // Business Summary Table
  const summaryBody = businesses.map((biz) => {
    const s = computeBusinessSummary(biz);
    return [
      biz.name,
      formatMoney(s.totalInventoryDebit, biz.currency),
      String(s.totalSalesEntries),
      formatMoney(s.totalConfirmedSales, biz.currency),
      formatMoney(s.remainingBalance, biz.currency),
    ];
  });

  autoTable(doc, {
    startY: 72,
    head: [['Business', 'Inventory (Debit)', 'Sales Entries', 'Confirmed Sales (Credit)', 'Remaining Balance']],
    body: summaryBody,
    theme: 'grid',
    headStyles: { font: LEDGER_FONT, fontStyle: 'bold', fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 9 },
    styles: { font: LEDGER_FONT, fontSize: 9, cellPadding: 5 },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right', textColor: [220, 38, 38], fontStyle: 'bold' },
    },
  });

  // Detailed Journal Tables per Business
  businesses.forEach((biz) => {
    const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
    let startY = lastY + 24;
    if (startY > 470) {
      doc.addPage();
      startY = 42;
    }

    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(`${biz.name} (${biz.currency})`, 40, startY);

    const rows: string[][] = [];
    biz.entries.forEach((entry, idx) => {
      const computed = computeEntryLedger(entry, idx + 1);
      rows.push([
        `#${computed.entryNumber}`,
        entry.date,
        entry.itemNote || 'Inventory',
        formatMoney(entry.unitPrice, biz.currency),
        String(entry.units),
        formatMoney(computed.debitTotal, biz.currency),
        '—',
        'Opening Stock',
        formatMoney(computed.debitTotal, biz.currency),
      ]);

      computed.sortedSales.forEach((r) => {
        rows.push([
          `#${computed.entryNumber}`,
          r.sale.date,
          r.sale.note || 'Sale',
          '—',
          '—',
          '—',
          formatMoney(r.sale.amount, biz.currency),
          `${r.sale.method === 'cash' ? 'Cash' : 'Bank Transfer'} (${r.sale.confirmed ? 'Confirmed' : 'Pending'})`,
          r.sale.confirmed ? formatMoney(r.remainingAfter, biz.currency) : 'Pending',
        ]);
      });
    });

    autoTable(doc, {
      startY: startY + 8,
      head: [
        [
          'Entry',
          'Date',
          'Item / Note',
          'Price',
          'Units',
          'Debit',
          'Credit',
          'Method & Status',
          'Remaining',
        ],
      ],
      body: rows.length > 0 ? rows : [['—', '—', 'No entries yet', '—', '—', '—', '—', '—', '—']],
      theme: 'striped',
      headStyles: { font: LEDGER_FONT, fontStyle: 'bold', fillColor: [51, 65, 85], textColor: [255, 255, 255], fontSize: 8 },
      styles: { font: LEDGER_FONT, fontSize: 8, cellPadding: 4 },
      columnStyles: {
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'right' },
        8: { halign: 'right' },
      },
    });
  });

  doc.save(`golden-kobo-plus-ledger-${getTodayOSDate()}.pdf`);
}

function normalizeColorId(raw: unknown, fallbackIdx: number): BusinessColorId {
  const str = String(raw || '').trim().toLowerCase();
  const found = BUSINESS_COLOR_LIST.find((c) => c.id === str);
  if (found) return found.id;
  return BUSINESS_COLOR_LIST[fallbackIdx % BUSINESS_COLOR_LIST.length].id;
}

export function parseSpreadsheetRows(
  records: Record<string, unknown>[],
  fallbackBizName: string,
): Business[] {
  const bizMap = new Map<string, Business>();
  const entryLookup = new Map<string, JournalEntry>();
  const now = Date.now();

  for (const row of records) {
    const bizName = String(
      row['Business Name'] ?? row['Business'] ?? fallbackBizName,
    ).trim();
    if (!bizName) continue;

    let biz = bizMap.get(bizName);
    if (!biz) {
      biz = {
        id: generateId('biz'),
        name: bizName,
        colorId: normalizeColorId(row['Color'], bizMap.size),
        currency: String(row['Currency'] || DEFAULT_CURRENCY).trim() || DEFAULT_CURRENCY,
        entries: [],
        createdAt: now + bizMap.size,
      };
      bizMap.set(bizName, biz);
    }

    const rowType = String(row['Row Type'] || '').trim().toUpperCase();
    const entryNum = String(row['Entry #'] || '1').trim();
    const entryKey = `${bizName}::${entryNum}`;

    if (rowType === 'BUSINESS_EMPTY') {
      continue;
    }

    const rowDate = readField(row, 'Date', 'Date (Col A)');
    const rowPrice = readField(row, 'Unit Price', 'Unit Price (Col B)');
    const rowUnits = readField(row, 'Units', 'Units (Col C)');
    const rowCredit = readField(row, 'Credit', 'Credit Sales (Col D)');

    if (rowType === 'INVENTORY DEBIT' || (!rowType && rowPrice)) {
      const unitPrice = round2(Number(rowPrice || 0));
      const units = round2(Number(rowUnits || 0));
      const entry: JournalEntry = {
        id: generateId('entry'),
        date: String(rowDate || getTodayOSDate()).trim(),
        unitPrice: Number.isFinite(unitPrice) ? unitPrice : 0,
        units: Number.isFinite(units) ? units : 0,
        itemNote: String(row['Item / Note'] || `Batch #${entryNum}`).trim(),
        sales: [],
        createdAt: now + biz.entries.length,
      };
      biz.entries.push(entry);
      entryLookup.set(entryKey, entry);
    } else if (rowType === 'SALE CREDIT' || (!rowType && rowCredit)) {
      let targetEntry = entryLookup.get(entryKey);
      if (!targetEntry) {
        targetEntry = {
          id: generateId('entry'),
          date: String(rowDate || getTodayOSDate()).trim(),
          unitPrice: 0,
          units: 0,
          itemNote: `Batch #${entryNum}`,
          sales: [],
          createdAt: now + biz.entries.length,
        };
        biz.entries.push(targetEntry);
        entryLookup.set(entryKey, targetEntry);
      }

      const amount = round2(Number(rowCredit || 0));
      if (Number.isFinite(amount) && amount > 0) {
        const methodRaw = String(row['Payment Method'] || '').toLowerCase();
        const confirmedRaw = String(row['Confirmed'] || 'Confirmed').toLowerCase();
        const sale: SaleRecord = {
          id: generateId('sale'),
          date: String(rowDate || getTodayOSDate()).trim(),
          amount,
          method: methodRaw.includes('transfer') ? 'transfer' : 'cash',
          confirmed: confirmedRaw !== 'pending' && confirmedRaw !== 'no' && confirmedRaw !== 'false',
          note: String(row['Item / Note'] || '').trim(),
          createdAt: now + targetEntry.sales.length,
        };
        targetEntry.sales.push(sale);
      }
    }
  }

  return Array.from(bizMap.values());
}

export async function importBusinessesFromFile(file: File): Promise<Business[]> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.pdf')) {
    const buf = await file.arrayBuffer();
    const rawLatin = new TextDecoder('latin1').decode(new Uint8Array(buf));
    const marker = /DRONEBUG_LEDGER_B64:([A-Za-z0-9+/=]+):END_LEDGER/.exec(rawLatin);
    if (!marker) {
      throw new Error(
        'This PDF does not contain Golden Kobo Plus Ledger table data. Please import a CSV, XLSX, or Golden Kobo Plus Ledger-exported PDF file.',
      );
    }
    const decodedJson = decodeBase64Utf8(marker[1]);
    const parsed = JSON.parse(decodedJson);
    if (!Array.isArray(parsed)) {
      throw new Error('Could not read businesses from PDF.');
    }
    return parsed as Business[];
  }

  if (lower.endsWith('.csv') || lower.endsWith('.xlsx')) {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const sheetName =
      wb.SheetNames.find((n) => n.toLowerCase().includes('journal')) || wb.SheetNames[0];
    if (!sheetName) {
      throw new Error('No worksheet found in file.');
    }
    const sheet = wb.Sheets[sheetName];
    const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    if (records.length === 0) {
      throw new Error('The uploaded file has no data rows.');
    }
    const fallbackName = file.name.replace(/\.(csv|xlsx)$/i, '').replace(/[-_]+/g, ' ');
    const imported = parseSpreadsheetRows(records, fallbackName || 'Imported Business');
    if (imported.length === 0) {
      throw new Error('No valid ledger entries found in the file.');
    }
    return imported;
  }

  throw new Error('Only PDF, XLSX, or CSV files are supported.');
}

/* -------------------------------------------------------------------------- */
/* Dated report: preview first, then save as a clean A4 PDF or Excel sheet      */
/* -------------------------------------------------------------------------- */

export interface ReportConfig {
  businesses: Business[];
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
  businessId: string; // 'all' or a business id
  details: BusinessDetails;
}

export interface ReportRow {
  business: string;
  currency: string;
  date: string;
  note: string;
  price: number | null;
  units: number | null;
  transferIn: number;
  transferOut: number;
  debit: number;
  credit: number;
  method: string;
  remaining: number;
  eru: number;
  isPriceChange: boolean;
}

export interface ReportData {
  from: string;
  to: string;
  generatedOn: string;
  details: BusinessDetails;
  scope: string;
  rows: ReportRow[];
  totals: {
    transferIn: number;
    transferOut: number;
    debit: number;
    credit: number;
    remaining: number;
    eru: number;
  };
}

const REPORT_HEADERS = [
  'Date',
  'Business',
  'Item / Note',
  'Price',
  'Units',
  'Moving In',
  'Moving Out',
  'Debit',
  'Credit',
  'How',
  'Remaining',
  'ERU (Expected Remaining Units)',
];

export function buildReportData(config: ReportConfig): ReportData {
  const details = { ...EMPTY_BUSINESS_DETAILS, ...config.details };
  const selected = config.businesses.filter(
    (b) => config.businessId === 'all' || b.id === config.businessId,
  );
  const names = new Map(config.businesses.map((b) => [b.id, b.name]));
  const from = config.from || '0000-01-01';
  const to = config.to || '9999-12-31';

  const rows: ReportRow[] = [];
  selected.forEach((biz) => {
    const ledger = computeBusinessLedger(biz, names);
    ledger.lines
      .filter((line) => line.date >= from && line.date <= to)
      .forEach((line: LedgerLine) => {
        rows.push({
          business: biz.name,
          currency: biz.currency,
          date: line.date,
          note: line.note,
          price: line.unitPrice,
          units: line.units,
          transferIn: line.transferInAmount,
          transferOut: line.transferOutAmount,
          debit: line.debitAmount,
          credit: line.creditAmount,
          method:
            line.kind === 'stock'
              ? line.stockKind === 'price-change'
                ? 'Stock revalued'
                : 'Stock value'
              : `${line.category === 'transfer' ? 'Stock moved' : line.category === 'sale' ? 'Sale' : 'Expense'} · ${line.method === 'transfer' ? 'Bank Transfer' : 'Cash'}${line.confirmed ? '' : ' · not received yet'}`,
          remaining: line.balanceAfter,
          eru: line.eru,
          isPriceChange: line.stockKind === 'price-change',
        });
      });
  });
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.business.localeCompare(b.business));

  return {
    from: config.from,
    to: config.to,
    generatedOn: getTodayOSDate(),
    details,
    scope: config.businessId === 'all' ? 'All businesses' : selected[0]?.name || 'No business selected',
    rows,
    totals: rows.reduce(
      (acc, row) => ({
        transferIn: round2(acc.transferIn + row.transferIn),
        transferOut: round2(acc.transferOut + row.transferOut),
        debit: round2(acc.debit + row.debit),
        credit: round2(acc.credit + row.credit),
        remaining: row.remaining,
        eru: row.eru,
      }),
      { transferIn: 0, transferOut: 0, debit: 0, credit: 0, remaining: 0, eru: 0 },
    ),
  };
}

function reportAddress(details: BusinessDetails): string {
  return [
    details.addressLine1,
    details.addressLine2,
    [details.city, details.region, details.country].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(' · ');
}

function reportContact(details: BusinessDetails): string {
  return [details.phone, details.email, details.registrationNo ? `No. ${details.registrationNo}` : '']
    .filter(Boolean)
    .join(' · ');
}

export function buildReportPDF(data: ReportData): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  useLedgerFont(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 34;
  const company = data.details.companyName || 'Golden Kobo Plus Ledger';
  const address = reportAddress(data.details);
  const contact = reportContact(data.details);

  const drawHeader = () => {
    doc.setTextColor(15, 23, 42);
    doc.setFont(LEDGER_FONT, 'bold');
    doc.setFontSize(14);
    doc.text(company, margin, 36);
    doc.setFont(LEDGER_FONT, 'normal');
    doc.setFontSize(8.5);
    if (address) doc.text(address, margin, 50);
    if (contact) doc.text(contact, margin, 62);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.8);
    doc.line(margin, 70, pageWidth - margin, 70);

    doc.setFont(LEDGER_FONT, 'bold');
    doc.setFontSize(11);
    doc.text('Ledger Statement', margin, 87);
    doc.setFont(LEDGER_FONT, 'normal');
    doc.setFontSize(8.5);
    doc.text(
      `Period: ${formatDisplayDate(data.from)} to ${formatDisplayDate(data.to)}   |   ${data.scope}`,
      margin,
      100,
    );
    doc.text(`Prepared: ${formatDisplayDate(data.generatedOn)}`, pageWidth - margin, 100, {
      align: 'right',
    });
  };

  const body = data.rows.map((row) => {
    const mark = (value: string) => (row.isPriceChange ? `*${value}` : value);
    return [
      mark(formatDisplayDate(row.date)),
      mark(row.business),
      mark(row.note),
      mark(row.price === null ? '—' : formatMoney(row.price, row.currency)),
      mark(row.units === null ? '—' : String(row.units)),
      mark(row.transferIn > 0 ? formatMoney(row.transferIn, row.currency) : '—'),
      mark(row.transferOut > 0 ? `(${formatMoney(row.transferOut, row.currency)})` : '—'),
      mark(row.debit > 0 ? formatMoney(row.debit, row.currency) : '—'),
      mark(row.credit > 0 ? formatMoney(row.credit, row.currency) : '—'),
      mark(row.method),
      mark(formatMoney(row.remaining, row.currency)),
      mark(
        row.eru.toLocaleString(undefined, {
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        }),
      ),
    ];
  });

  autoTable(doc, {
    startY: 112,
    head: [REPORT_HEADERS],
    body: body.length > 0 ? body : [['—', data.scope, 'No entries in this period', '—', '—', '—', '—', '—', '—', '—', '—', '—']],
    foot: [
      [
        'Totals',
        '',
        `${data.rows.length} row${data.rows.length === 1 ? '' : 's'}`,
        '',
        '',
        formatMoney(data.totals.transferIn, '₦'),
        `(${formatMoney(data.totals.transferOut, '₦')})`,
        formatMoney(data.totals.debit, '₦'),
        formatMoney(data.totals.credit, '₦'),
        '',
        formatMoney(data.totals.remaining, '₦'),
        data.totals.eru.toLocaleString(undefined, {
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        }),
      ],
    ],
    theme: 'grid',
    headStyles: { font: LEDGER_FONT, fontStyle: 'bold', fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 7.5 },
    footStyles: { font: LEDGER_FONT, fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [15, 23, 42], fontSize: 7.5 },
    styles: { font: LEDGER_FONT, fontSize: 7.2, cellPadding: 3.4, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 60 },
      1: { cellWidth: 90 },
      2: { cellWidth: 120 },
      3: { cellWidth: 54, halign: 'right' },
      4: { cellWidth: 30, halign: 'right' },
      5: { cellWidth: 54, halign: 'right' },
      6: { cellWidth: 54, halign: 'right', textColor: [220, 38, 38] },
      7: { cellWidth: 54, halign: 'right' },
      8: { cellWidth: 54, halign: 'right' },
      9: { cellWidth: 86 },
      10: { cellWidth: 60, halign: 'right', textColor: [220, 38, 38] },
      11: { cellWidth: 48, halign: 'right' },
    },
    didDrawPage: drawHeader,
  });

  const compactPayload = encodeBase64Utf8(JSON.stringify(data));
  doc.setProperties({
    title: `Ledger Statement ${data.from} to ${data.to}`,
    creator: 'Dronebug Technologies and Services',
    keywords: `DRONEBUG_LEDGER_B64:${compactPayload}:END_LEDGER`,
  });
  return doc;
}

export function buildReportWorkbook(data: ReportData): XLSX.WorkBook {
  const address = reportAddress(data.details);
  const contact = reportContact(data.details);
  const company = data.details.companyName || 'Golden Kobo Plus Ledger';

  const aoa: (string | number)[][] = [
    [company],
    ...(address ? [[address]] : []),
    ...(contact ? [[contact]] : []),
    [],
    ['Ledger Statement'],
    [`Period: ${formatDisplayDate(data.from)} to ${formatDisplayDate(data.to)}`],
    [`Business: ${data.scope}`],
    [`Prepared: ${formatDisplayDate(data.generatedOn)}`],
    [],
  ];
  const headerRowIndex = aoa.length;
  aoa.push(REPORT_HEADERS);

  data.rows.forEach((row) => {
    aoa.push([
      row.date,
      row.business,
      row.isPriceChange ? `*${row.note}` : row.note,
      row.price ?? '',
      row.units ?? '',
      row.transferIn || '',
      row.transferOut ? -row.transferOut : '',
      row.debit || '',
      row.credit || '',
      row.isPriceChange ? `*${row.method}` : row.method,
      row.remaining,
      row.eru,
    ]);
  });
  aoa.push([
    'Totals',
    data.scope,
    `${data.rows.length} rows`,
    '',
    '',
    data.totals.transferIn,
    data.totals.transferOut ? -data.totals.transferOut : '',
    data.totals.debit,
    data.totals.credit,
    '',
    data.totals.remaining,
    data.totals.eru,
  ]);

  const sheet = XLSX.utils.aoa_to_sheet(aoa);

  // Money stays numeric in Excel, but displays with the right currency symbol.
  // This avoids text corruption and keeps totals usable in calculations.
  const currency = data.rows[0]?.currency || '₦';
  const moneyFormat = `"${currency}"#,##0.00;[Red]("${currency}"#,##0.00)`;
  const firstDataRow = headerRowIndex + 1;
  const totalsRow = firstDataRow + data.rows.length;
  for (let r = firstDataRow; r <= totalsRow; r++) {
    for (const c of [3, 5, 7, 8, 10]) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = sheet[addr];
      if (cell && typeof cell.v === 'number') cell.z = moneyFormat;
    }
  }

  sheet['!cols'] = [
    { wch: 14 },
    { wch: 20 },
    { wch: 34 },
    { wch: 14 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 30 },
    { wch: 16 },
    { wch: 26 },
  ];
  sheet['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 11 } },
    { s: { r: 4, c: 0 }, e: { r: 4, c: 11 } },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Ledger Statement');
  return workbook;
}

export interface SaveResult {
  savedPath?: string;
  usedBrowser: boolean;
}

function reportFileName(data: ReportData, extension: string): string {
  return `Ledger Statement ${data.from} to ${data.to}.${extension}`;
}

async function saveReportBytes(
  fileName: string,
  bytes: Uint8Array,
  mime: string,
): Promise<SaveResult> {
  const internals = (window as unknown as {
    __TAURI_INTERNALS__?: {
      invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
    };
  }).__TAURI_INTERNALS__;

  if (typeof internals?.invoke === 'function') {
    try {
      const savedPath = await internals.invoke<string>('save_export_file', {
        fileName,
        data: Array.from(bytes),
      });
      if (savedPath) return { savedPath, usedBrowser: false };
    } catch {
      // Fall back to a browser download when running outside the desktop app.
    }
  }

  const blob = new Blob([bytes as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { usedBrowser: true };
}

export async function exportReportPDF(data: ReportData): Promise<SaveResult> {
  const doc = buildReportPDF(data);
  const bytes = new Uint8Array(doc.output('arraybuffer'));
  return saveReportBytes(
    reportFileName(data, 'pdf'),
    bytes,
    'application/pdf',
  );
}

export async function exportReportXLSX(data: ReportData): Promise<SaveResult> {
  const workbook = buildReportWorkbook(data);
  const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as Uint8Array;
  return saveReportBytes(
    reportFileName(data, 'xlsx'),
    bytes,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
}
