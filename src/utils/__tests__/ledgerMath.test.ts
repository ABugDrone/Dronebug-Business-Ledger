import { describe, expect, it } from 'vitest';
import { Business, JournalEntry, SaleRecord } from '../../types/ledger';
import { computeBusinessSummary, computeEntryLedger, round2 } from '../ledgerMath';

function sale(overrides: Partial<SaleRecord>): SaleRecord {
  return {
    id: Math.random().toString(36).slice(2),
    date: '2026-01-01',
    amount: 0,
    method: 'cash',
    confirmed: true,
    note: '',
    createdAt: 1,
    ...overrides,
  };
}

function entry(sales: SaleRecord[] = [], unitPrice = 12.5, units = 4): JournalEntry {
  return {
    id: 'entry-1',
    date: '2026-01-01',
    unitPrice,
    units,
    itemNote: 'Opening stock',
    sales,
    createdAt: 1,
  };
}

describe('ledgerMath', () => {
  it('computes debit as Price x Units (opening balance)', () => {
    const computed = computeEntryLedger(entry([], 12.5, 4), 1);
    expect(computed.debitTotal).toBe(50);
    expect(computed.remainingBalance).toBe(50);
    expect(computed.isBalanced).toBe(false);
  });

  it('sorts sales chronologically and by creation time on the same date', () => {
    const sales = [
      sale({ id: 'late', date: '2026-01-05', amount: 10, createdAt: 3 }),
      sale({ id: 'early', date: '2026-01-02', amount: 5, createdAt: 2 }),
      sale({ id: 'same-day-b', date: '2026-01-02', amount: 7, createdAt: 5 }),
      sale({ id: 'same-day-a', date: '2026-01-02', amount: 3, createdAt: 4 }),
    ];
    const computed = computeEntryLedger(entry(sales), 1);
    expect(computed.sortedSales.map((row) => row.sale.id)).toEqual([
      'early',
      'same-day-a',
      'same-day-b',
      'late',
    ]);
    expect(computed.totalConfirmedCredit).toBe(25);
  });

  it('only reduces the remaining balance for user-confirmed sales', () => {
    const computed = computeEntryLedger(
      entry([
        sale({ id: 'pending', date: '2026-01-02', amount: 20, confirmed: false }),
        sale({ id: 'confirmed', date: '2026-01-03', amount: 10, confirmed: true }),
      ]),
      1,
    );
    expect(computed.remainingBalance).toBe(40);
    expect(computed.totalPendingCredit).toBe(20);
    expect(computed.totalConfirmedCredit).toBe(10);
    expect(computed.isBalanced).toBe(false);
    expect(computed.sortedSales[0].remainingAfter).toBe(50);
    expect(computed.sortedSales[1].remainingAfter).toBe(40);
  });

  it('marks an entry balanced exactly when confirmed credit equals debit', () => {
    const single = computeEntryLedger(entry([sale({ amount: 50, confirmed: true })]), 1);
    const split = computeEntryLedger(
      entry([
        sale({ amount: 30, confirmed: true }),
        sale({ amount: 20, confirmed: true }),
      ]),
      1,
    );
    expect(single.debitTotal).toBe(single.totalConfirmedCredit);
    expect(single.remainingBalance).toBe(0);
    expect(single.isBalanced).toBe(true);

    expect(split.remainingBalance).toBe(0);
    expect(split.isBalanced).toBe(true);
    expect(split.surplus).toBe(0);
    expect(split.progressPercent).toBe(100);
  });

  it('reports surplus and never reports negative remaining balance', () => {
    const computed = computeEntryLedger(entry([sale({ amount: 80, confirmed: true })]), 1);
    expect(computed.remainingBalance).toBe(0);
    expect(computed.surplus).toBe(30);
    expect(computed.isBalanced).toBe(false);
    expect(computed.sortedSales[0].surplusAfter).toBe(30);
  });

  it('aggregates per-business summaries with distinct colours and balances', () => {
    const business: Business = {
      id: 'biz-1',
      name: 'Test Shop',
      colorId: 'cobalt',
      currency: '₦',
      createdAt: 1,
      entries: [
        entry([sale({ amount: 20, confirmed: true })]),
        entry([sale({ amount: 10, confirmed: false })], 5, 2),
      ],
    };
    const summary = computeBusinessSummary(business);
    expect(summary.totalInventoryDebit).toBe(60);
    expect(summary.totalUnits).toBe(6);
    expect(summary.totalSalesEntries).toBe(2);
    expect(summary.remainingBalance).toBe(40);
    expect(summary.balancedEntriesCount).toBe(0);
    expect(summary.openEntriesCount).toBe(2);
  });

  it('rounds monetary values to two decimal places', () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(0.1 + 0.2)).toBe(0.3);
  });
});
