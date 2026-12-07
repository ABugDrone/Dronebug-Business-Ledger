import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { Business } from '../../types/ledger';
import {
  buildAllLedgerCSV,
  buildAllLedgerRows,
  buildLedgerWorkbook,
  importBusinessesFromFile,
  parseSpreadsheetRows,
} from '../importExport';

function sampleBusinesses(): Business[] {
  return [
    {
      id: 'biz-1',
      name: 'Lemonade Stand',
      colorId: 'cobalt',
      currency: '₦',
      createdAt: 1,
      entries: [
        {
          id: 'entry-1',
          date: '2026-01-01',
          unitPrice: 25,
          units: 4,
          itemNote: 'Cups',
          createdAt: 1,
          sales: [
            {
              id: 'sale-1',
              date: '2026-01-03',
              amount: 60,
              method: 'transfer',
              confirmed: true,
              note: 'Bank transfer',
              createdAt: 2,
            },
            {
              id: 'sale-2',
              date: '2026-01-04',
              amount: 40,
              method: 'cash',
              confirmed: false,
              note: 'Cash pending',
              createdAt: 3,
            },
          ],
        },
      ],
    },
  ];
}

function recordsFromCSV(csv: string): Record<string, unknown>[] {
  const workbook = XLSX.read(csv, { type: 'string' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
}

describe('import/export', () => {
  it('builds ledger rows with debit, confirmed credit and pending credit', () => {
    const rows = buildAllLedgerRows(sampleBusinesses());
    expect(rows[0]).toContain('Date');
    expect(rows[0]).not.toContain('Col A');
    expect(rows[1][9]).toBe(100); // Debit = 25 x 4
    expect(rows[2][10]).toBe(60);
    expect(rows[2][12]).toBe('Confirmed');
    expect(rows[3][12]).toBe('Pending');
    expect(rows[3][13]).toBe('Unconfirmed');
  });

  it('round-trips a business through generated CSV', () => {
    const csv = buildAllLedgerCSV(sampleBusinesses());
    expect(csv).toContain('Lemonade Stand');
    expect(csv).toContain('"100"');

    const parsed = parseSpreadsheetRows(recordsFromCSV(csv), 'Fallback');
    expect(parsed).toHaveLength(1);
    expect(parsed[0].name).toBe('Lemonade Stand');
    expect(parsed[0].currency).toBe('₦');
    expect(parsed[0].entries).toHaveLength(1);
    expect(parsed[0].entries[0].unitPrice).toBe(25);
    expect(parsed[0].entries[0].units).toBe(4);
    expect(parsed[0].entries[0].sales).toHaveLength(2);
    expect(parsed[0].entries[0].sales[0]).toMatchObject({
      amount: 60,
      method: 'transfer',
      confirmed: true,
    });
    expect(parsed[0].entries[0].sales[1].confirmed).toBe(false);
  });

  it('round-trips a business through a generated XLSX workbook', () => {
    const workbook = buildLedgerWorkbook(sampleBusinesses());
    expect(workbook.SheetNames).toEqual(['Summary', 'Journal Ledger']);

    const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const reread = XLSX.read(buffer, { type: 'array' });
    const ledgerSheet = reread.Sheets['Journal Ledger'];
    const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(ledgerSheet, {
      defval: '',
    });
    const parsed = parseSpreadsheetRows(records, 'Fallback');

    expect(parsed[0].name).toBe('Lemonade Stand');
    expect(parsed[0].entries[0].sales[0].amount).toBe(60);
    expect(parsed[0].entries[0].sales[1].method).toBe('cash');
  });

  it('rejects SQLite and JSON import formats', async () => {
    const fakeFile = (name: string): File =>
      ({
        name,
        arrayBuffer: async () => new ArrayBuffer(0),
      }) as File;

    await expect(importBusinessesFromFile(fakeFile('ledger.sqlite'))).rejects.toThrow(
      /PDF, XLSX, or CSV/,
    );
    await expect(importBusinessesFromFile(fakeFile('ledger.json'))).rejects.toThrow(
      /PDF, XLSX, or CSV/,
    );
  });
});
