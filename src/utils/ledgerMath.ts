import {
  Business,
  BusinessLedger,
  BusinessSummary,
  ComputedEntry,
  ComputedSaleRow,
  debitCategoryLabel,
  JournalEntry,
  LedgerLine,
} from '../types/ledger';

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Syncs directly to the user's local OS calendar date in YYYY-MM-DD format.
 */
export function getTodayOSDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatOSCalendarHeader(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatMoney(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? round2(amount) : 0;
  const abs = Math.abs(safe);
  const formatted = abs.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-${currency}${formatted}` : `${currency}${formatted}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function computeEntryLedger(entry: JournalEntry, entryNumber: number): ComputedEntry {
  const debitTotal = round2(Math.max(0, entry.unitPrice) * Math.max(0, entry.units));

  const sortedRaw = [...entry.sales].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.createdAt - b.createdAt;
  });

  let runningRemaining = debitTotal;
  let totalConfirmedCredit = 0;
  let totalPendingCredit = 0;
  let confirmedSalesCount = 0;
  let pendingSalesCount = 0;

  const sortedSales: ComputedSaleRow[] = sortedRaw.map((sale) => {
    const safeAmount = Math.max(0, round2(sale.amount));
    if (sale.confirmed) {
      totalConfirmedCredit = round2(totalConfirmedCredit + safeAmount);
      confirmedSalesCount += 1;
      runningRemaining = round2(runningRemaining - safeAmount);
    } else {
      totalPendingCredit = round2(totalPendingCredit + safeAmount);
      pendingSalesCount += 1;
    }

    return {
      sale,
      remainingAfter: Math.max(0, runningRemaining),
      surplusAfter: runningRemaining < 0 ? round2(Math.abs(runningRemaining)) : 0,
    };
  });

  const remainingBalance = Math.max(0, runningRemaining);
  const surplus = runningRemaining < 0 ? round2(Math.abs(runningRemaining)) : 0;
  const isBalanced = debitTotal > 0 && remainingBalance === 0 && surplus === 0;
  const progressPercent =
    debitTotal > 0 ? Math.min(100, Math.round((totalConfirmedCredit / debitTotal) * 100)) : 0;

  return {
    entry,
    entryNumber,
    debitTotal,
    sortedSales,
    totalConfirmedCredit,
    totalPendingCredit,
    confirmedSalesCount,
    pendingSalesCount,
    remainingBalance,
    surplus,
    isBalanced,
    progressPercent,
  };
}

/**
 * The whole business is one continuous book. Stock rows (Price x Units) credit
 * the book; sales, expenses, shortages, taxes and transfers out debit it.
 * Lines are ordered by their own date, so stock added months later simply
 * appears further down the same table and increases the running balance.
 */
export function computeBusinessLedger(
  business: Business,
  businessNames?: Map<string, string>,
): BusinessLedger {
  const raw: Omit<
    LedgerLine,
    | 'balanceAfter'
    | 'eru'
    | 'effectivePrice'
    | 'previousBalance'
    | 'revaluationFrom'
    | 'balancedMarker'
    | 'surplusAfter'
  >[] = [];

  business.entries.forEach((entry) => {
    const stockKind = entry.stockKind || 'opening';
    raw.push({
      id: `stock:${entry.id}`,
      date: entry.date,
      kind: 'stock',
      note:
        entry.itemNote ||
        (stockKind === 'price-change'
          ? 'Price change'
          : stockKind === 'transfer-in'
            ? 'Stock transfer in'
            : stockKind === 'added'
              ? 'Stock added'
              : 'Opening stock'),
      unitPrice: entry.unitPrice,
      units: entry.units,
      creditAmount: round2(Math.max(0, entry.unitPrice) * Math.max(0, entry.units)),
      debitAmount: 0,
      transferInAmount:
        stockKind === 'transfer-in'
          ? round2(Math.max(0, entry.unitPrice) * Math.max(0, entry.units))
          : 0,
      transferOutAmount: 0,
      category: null,
      stockKind,
      method: null,
      confirmed: true,
      entryId: entry.id,
      saleId: null,
      transferTargetName:
        stockKind === 'transfer-in' && entry.transferFromId
          ? businessNames?.get(entry.transferFromId) || 'Another business'
          : null,
      transferUnits: stockKind === 'transfer-in' ? entry.units : null,
    });

    entry.sales.forEach((sale) => {
      const category = sale.category || 'sale';
      const amount = Math.max(0, round2(sale.amount));
      raw.push({
        id: `debit:${sale.id}`,
        date: sale.date,
        kind: 'debit',
        note:
          sale.note ||
          (category === 'transfer'
            ? `Stock transfer out to ${businessNames?.get(sale.transferToId || '') || 'another business'}`
            : debitCategoryLabel(category)),
        unitPrice: null,
        units: null,
        creditAmount: 0,
        debitAmount: amount,
        transferInAmount: 0,
        transferOutAmount: category === 'transfer' ? amount : 0,
        category,
        stockKind: 'opening',
        method: sale.method,
        confirmed: sale.confirmed,
        entryId: entry.id,
        saleId: sale.id,
        transferTargetName:
          category === 'transfer'
            ? businessNames?.get(sale.transferToId || '') || 'Another business'
            : null,
        transferUnits: category === 'transfer' ? sale.transferUnits ?? null : null,
      });
    });
  });

  raw.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.kind !== b.kind) return a.kind === 'stock' ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  let balance = 0;
  let currentPrice = 0;
  let totalCredit = 0;
  let totalDebit = 0;
  let totalTransferIn = 0;
  let totalTransferOut = 0;
  let totalRevaluation = 0;
  let totalPending = 0;
  let totalUnits = 0;
  let confirmedCount = 0;
  let pendingCount = 0;
  let debitCount = 0;
  let surplus = 0;
  let markerCount = 0;

  const lines: LedgerLine[] = raw.map((line) => {
    const previous = balance;
    let surplusAfter = 0;
    let revaluationFrom: number | null = null;

    if (line.kind === 'stock' && line.stockKind === 'price-change') {
      // Revaluation: the same units are kept, but their credit value is replaced.
      revaluationFrom = previous;
      currentPrice = line.unitPrice || currentPrice;
      balance = round2(line.creditAmount);
      totalCredit = round2(totalCredit + line.creditAmount);
      totalRevaluation = round2(totalRevaluation + line.creditAmount);
    } else if (line.kind === 'stock') {
      currentPrice = line.unitPrice || currentPrice;
      balance = round2(balance + line.creditAmount);
      totalCredit = round2(totalCredit + line.creditAmount);
      totalTransferIn = round2(totalTransferIn + line.transferInAmount);
      totalUnits = round2(totalUnits + (line.units || 0));
    } else if (line.confirmed) {
      balance = round2(balance - line.debitAmount);
      totalDebit = round2(totalDebit + line.debitAmount);
      totalTransferOut = round2(totalTransferOut + line.transferOutAmount);
      confirmedCount += 1;
      debitCount += 1;
    } else {
      totalPending = round2(totalPending + line.debitAmount);
      pendingCount += 1;
      debitCount += 1;
    }

    if (balance < 0) {
      surplusAfter = round2(Math.abs(balance));
      surplus = round2(surplus + surplusAfter);
      balance = 0;
    }

    const effectivePrice = currentPrice > 0 ? currentPrice : 0;
    const eru = effectivePrice > 0 && balance > 0 ? round2(balance / effectivePrice) : 0;
    const transferUnits =
      line.kind === 'debit' && line.category === 'transfer' && line.transferUnits === null
        ? effectivePrice > 0
          ? round2(line.debitAmount / effectivePrice)
          : null
        : line.transferUnits;

    const balancedMarker = previous > 0 && balance === 0 && line.kind === 'debit';
    if (balancedMarker) markerCount += 1;

    return {
      ...line,
      transferUnits,
      balanceAfter: Math.max(0, balance),
      eru,
      effectivePrice,
      previousBalance: previous,
      revaluationFrom,
      balancedMarker,
      surplusAfter,
    };
  });

  return {
    lines,
    totalCredit,
    totalDebit,
    totalTransferIn,
    totalTransferOut,
    totalRevaluation,
    totalPending,
    remainingBalance: Math.max(0, balance),
    currentUnits: lines.length > 0 ? lines[lines.length - 1].eru : 0,
    surplus,
    totalUnits,
    confirmedCount,
    pendingCount,
    debitCount,
    progressPercent:
      totalCredit > 0 ? Math.min(100, Math.round((totalDebit / totalCredit) * 100)) : 0,
    markerCount,
  };
}

export function computeBusinessSummary(business: Business): BusinessSummary {
  const ledger = computeBusinessLedger(business);
  const stockRows = business.entries.length;

  return {
    totalInventoryDebit: ledger.totalCredit,
    totalUnits: ledger.totalUnits,
    totalConfirmedSales: ledger.totalDebit,
    totalPendingSales: ledger.totalPending,
    totalSalesEntries: ledger.debitCount,
    confirmedSalesCount: ledger.confirmedCount,
    pendingSalesCount: ledger.pendingCount,
    remainingBalance: ledger.remainingBalance,
    currentUnits: ledger.currentUnits,
    totalSurplus: ledger.surplus,
    openEntriesCount: ledger.remainingBalance > 0 ? stockRows : 0,
    balancedEntriesCount: ledger.markerCount,
    totalEntriesCount: stockRows,
    progressPercent: ledger.progressPercent,
  };
}

export function exportBusinessCSV(business: Business): void {
  const rows: string[][] = [
    [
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
    ],
  ];

  business.entries.forEach((entry, idx) => {
    const computed = computeEntryLedger(entry, idx + 1);
    rows.push([
      String(computed.entryNumber),
      'INVENTORY DEBIT',
      entry.date,
      entry.itemNote || `Inventory Batch #${computed.entryNumber}`,
      String(entry.unitPrice),
      String(entry.units),
      String(computed.debitTotal),
      '',
      '',
      'YES',
      String(computed.debitTotal),
    ]);

    computed.sortedSales.forEach((row) => {
      rows.push([
        String(computed.entryNumber),
        'SALE CREDIT',
        row.sale.date,
        row.sale.note || '',
        '',
        '',
        '',
        String(row.sale.amount),
        row.sale.method === 'cash' ? 'Cash' : 'Bank Transfer',
        row.sale.confirmed ? 'Confirmed' : 'Pending',
        row.sale.confirmed ? String(row.remainingAfter) : 'Unconfirmed',
      ]);
    });
  });

  const csvContent = rows
    .map((cols) =>
      cols
        .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
        .join(','),
    )
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = business.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `${safeName || 'business'}-journal-${getTodayOSDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
