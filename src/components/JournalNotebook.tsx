import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  Check,
  Clock,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  BUSINESS_COLOR_LIST,
  BUSINESS_COLORS,
  Business,
  BusinessColorId,
  BusinessDetails,
  DebitCategory,
  DEBIT_CATEGORIES,
  debitCategoryLabel,
  normalizeDebitCategory,
  JournalEntry,
  PaymentMethod,
  SaleRecord,
} from '../types/ledger';
import { CurrencySelect } from './CurrencySelect';
import { NumberField } from './NumberField';
import {
  computeBusinessLedger,
  computeBusinessSummary,
  formatDisplayDate,
  formatMoney,
  generateId,
  getTodayOSDate,
  round2,
} from '../utils/ledgerMath';

export interface TransferPayload {
  date: string;
  units: number;
  unitPrice: number;
  note: string;
  method: PaymentMethod;
}

interface JournalNotebookProps {
  business: Business;
  businesses: Business[];
  businessDetails: BusinessDetails;
  onBackHome: () => void;
  onUpdateBusiness: (updated: Business) => void;
  onDeleteBusiness: (businessId: string) => void;
  onTransferStock: (sourceId: string, targetId: string, payload: TransferPayload) => void;
  onOpenReport: (businessId?: string) => void;
}

type FormTab = 'debit' | 'stock' | 'price-change' | 'transfer';

interface DebitDraft {
  date: string;
  amount: string;
  category: DebitCategory;
  method: PaymentMethod;
  note: string;
  confirmed: boolean;
  error?: string;
}

interface StockDraft {
  date: string;
  note: string;
  price: string;
  units: string;
  error?: string;
}

interface TransferDraft {
  targetId: string;
  date: string;
  units: string;
  price: string;
  note: string;
  error?: string;
}

interface PriceChangeDraft {
  date: string;
  price: string;
  note: string;
  error?: string;
}

function freshDebitDraft(): DebitDraft {
  return {
    date: getTodayOSDate(),
    amount: '',
    category: 'sale',
    method: 'cash',
    note: '',
    confirmed: true,
  };
}

function freshStockDraft(): StockDraft {
  return { date: getTodayOSDate(), note: '', price: '', units: '' };
}

function freshPriceChangeDraft(): PriceChangeDraft {
  return { date: getTodayOSDate(), price: '', note: '' };
}

export function JournalNotebook({
  business,
  businesses,
  businessDetails,
  onBackHome,
  onUpdateBusiness,
  onDeleteBusiness,
  onTransferStock,
  onOpenReport,
}: JournalNotebookProps) {
  const theme = BUSINESS_COLORS[business.colorId];
  const summary = computeBusinessSummary(business);
  const names = useMemo(
    () => new Map(businesses.map((b) => [b.id, b.name])),
    [businesses],
  );
  const ledger = useMemo(
    () => computeBusinessLedger(business, names),
    [business, names],
  );

  const [editingBiz, setEditingBiz] = useState(false);
  const [bizNameDraft, setBizNameDraft] = useState(business.name);
  const [confirmDeleteBiz, setConfirmDeleteBiz] = useState(false);

  const [activeTab, setActiveTab] = useState<FormTab>('debit');
  const [debitDraft, setDebitDraft] = useState<DebitDraft>(freshDebitDraft);
  const [stockDraft, setStockDraft] = useState<StockDraft>(freshStockDraft);
  const [transferDraft, setTransferDraft] = useState<TransferDraft>({
    targetId: businesses.find((b) => b.id !== business.id)?.id || '',
    date: getTodayOSDate(),
    units: '',
    price: '',
    note: '',
  });
  const [priceChangeDraft, setPriceChangeDraft] = useState<PriceChangeDraft>(freshPriceChangeDraft);

  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [stockEdit, setStockEdit] = useState<StockDraft>(freshStockDraft);
  const [editingDebitId, setEditingDebitId] = useState<string | null>(null);
  const [debitEdit, setDebitEdit] = useState<DebitDraft>(freshDebitDraft);
  const [editingPriceChangeId, setEditingPriceChangeId] = useState<string | null>(null);
  const [priceChangeEdit, setPriceChangeEdit] = useState<PriceChangeDraft>(freshPriceChangeDraft);

  const lastEntry = business.entries[business.entries.length - 1] || null;
  const suggestedPrice = lastEntry ? String(lastEntry.unitPrice) : '';
  const otherBusinesses = businesses.filter((b) => b.id !== business.id);
  const latestLine = ledger.lines[ledger.lines.length - 1] || null;
  const currentEru = latestLine?.eru || 0;
  const currentPrice = latestLine?.effectivePrice || 0;
  const priceChangePreview = round2(
    Math.max(0, parseFloat(priceChangeDraft.price) || 0) * currentEru,
  );

  const stockPreview = round2(
    Math.max(0, parseFloat(stockDraft.price) || 0) * Math.max(0, parseFloat(stockDraft.units) || 0),
  );
  const transferPreview = round2(
    Math.max(0, parseFloat(transferDraft.price) || 0) * Math.max(0, parseFloat(transferDraft.units) || 0),
  );

  function handleSaveBusinessMeta(e: FormEvent) {
    e.preventDefault();
    const trimmed = bizNameDraft.trim();
    if (!trimmed) return;
    onUpdateBusiness({ ...business, name: trimmed });
    setEditingBiz(false);
  }

  function handleAddStock(e: FormEvent) {
    e.preventDefault();
    const price = parseFloat(stockDraft.price);
    const units = parseFloat(stockDraft.units);
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(units) || units <= 0) {
      setStockDraft((d) => ({ ...d, error: 'Enter a price and a number of units greater than 0.' }));
      return;
    }
    const created: JournalEntry = {
      id: generateId('stock'),
      date: stockDraft.date || getTodayOSDate(),
      unitPrice: round2(price),
      units: round2(units),
      itemNote: stockDraft.note.trim() || 'Stock added',
      sales: [],
      createdAt: Date.now(),
      stockKind: business.entries.length === 0 ? 'opening' : 'added',
    };
    onUpdateBusiness({ ...business, entries: [...business.entries, created] });
    setStockDraft(freshStockDraft());
  }

  function handleAddDebit(e: FormEvent) {
    e.preventDefault();
    const amount = parseFloat(debitDraft.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setDebitDraft((d) => ({ ...d, error: 'Enter an amount greater than 0.' }));
      return;
    }
    if (!lastEntry) {
      setDebitDraft((d) => ({ ...d, error: 'Add stock to this book before recording money out.' }));
      return;
    }
    const created: SaleRecord = {
      id: generateId('debit'),
      date: debitDraft.date || getTodayOSDate(),
      amount: round2(amount),
      method: debitDraft.method,
      confirmed: debitDraft.confirmed,
      note: debitDraft.note.trim(),
      category: debitDraft.category,
      createdAt: Date.now(),
    };
    onUpdateBusiness({
      ...business,
      entries: business.entries.map((entry) =>
        entry.id === lastEntry.id ? { ...entry, sales: [...entry.sales, created] } : entry,
      ),
    });
    setDebitDraft({
      ...freshDebitDraft(),
      method: debitDraft.method,
      category: debitDraft.category,
    });
  }

  function handleTransfer(e: FormEvent) {
    e.preventDefault();
    const units = parseFloat(transferDraft.units);
    const price = parseFloat(transferDraft.price || suggestedPrice);
    if (!transferDraft.targetId) {
      setTransferDraft((d) => ({ ...d, error: 'Choose the business receiving the stock.' }));
      return;
    }
    if (!Number.isFinite(units) || units <= 0 || !Number.isFinite(price) || price <= 0) {
      setTransferDraft((d) => ({ ...d, error: 'Enter the units and price of the stock being moved.' }));
      return;
    }
    if (!lastEntry || ledger.remainingBalance <= 0) {
      setTransferDraft((d) => ({ ...d, error: 'This book has no stock left to move.' }));
      return;
    }
    onTransferStock(business.id, transferDraft.targetId, {
      date: transferDraft.date || getTodayOSDate(),
      units: round2(units),
      unitPrice: round2(price),
      note: transferDraft.note.trim(),
      method: 'transfer',
    });
    setTransferDraft((d) => ({ ...d, units: '', note: '', error: undefined }));
  }

  function handlePriceChange(e: FormEvent) {
    e.preventDefault();
    const price = parseFloat(priceChangeDraft.price);
    if (!Number.isFinite(price) || price <= 0) {
      setPriceChangeDraft((d) => ({ ...d, error: 'Enter a new price greater than 0.' }));
      return;
    }
    if (currentEru <= 0) {
      setPriceChangeDraft((d) => ({ ...d, error: 'There is no stock on hand to revalue.' }));
      return;
    }
    const created: JournalEntry = {
      id: generateId('price-change'),
      date: priceChangeDraft.date || getTodayOSDate(),
      unitPrice: round2(price),
      units: round2(currentEru),
      itemNote: `Price change · ${priceChangeDraft.note.trim() || 'Revised unit price'}`,
      sales: [],
      createdAt: Date.now(),
      stockKind: 'price-change',
    };
    onUpdateBusiness({ ...business, entries: [...business.entries, created] });
    setPriceChangeDraft(freshPriceChangeDraft());
  }

  function startPriceChangeEdit(entryId: string) {
    const entry = business.entries.find((x) => x.id === entryId);
    if (!entry) return;
    setEditingStockId(null);
    setEditingDebitId(null);
    setEditingPriceChangeId(entryId);
    setPriceChangeEdit({
      date: entry.date,
      price: String(entry.unitPrice),
      note: entry.itemNote.replace(/^Price change\s*·\s*/i, ''),
    });
  }

  function savePriceChangeEdit() {
    const price = parseFloat(priceChangeEdit.price);
    if (!Number.isFinite(price) || price <= 0) return;
    onUpdateBusiness({
      ...business,
      entries: business.entries.map((entry) =>
        entry.id === editingPriceChangeId
          ? {
              ...entry,
              date: priceChangeEdit.date || entry.date,
              unitPrice: round2(price),
              itemNote: `Price change · ${priceChangeEdit.note.trim() || 'Revised unit price'}`,
            }
          : entry,
      ),
    });
    setEditingPriceChangeId(null);
  }

  function deletePriceChange(entryId: string) {
    onUpdateBusiness({
      ...business,
      entries: business.entries.filter((entry) => entry.id !== entryId),
    });
    if (editingPriceChangeId === entryId) setEditingPriceChangeId(null);
  }

  function startStockEdit(entryId: string) {
    const entry = business.entries.find((x) => x.id === entryId);
    if (!entry) return;
    setEditingDebitId(null);
    setEditingPriceChangeId(null);
    setEditingStockId(entryId);
    setStockEdit({
      date: entry.date,
      note: entry.itemNote,
      price: String(entry.unitPrice),
      units: String(entry.units),
    });
  }

  function saveStockEdit() {
    const price = parseFloat(stockEdit.price);
    const units = parseFloat(stockEdit.units);
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(units) || units <= 0) return;
    onUpdateBusiness({
      ...business,
      entries: business.entries.map((entry) =>
        entry.id === editingStockId
          ? {
              ...entry,
              date: stockEdit.date || entry.date,
              itemNote: stockEdit.note.trim() || entry.itemNote,
              unitPrice: round2(price),
              units: round2(units),
            }
          : entry,
      ),
    });
    setEditingStockId(null);
  }

  function startDebitEdit(saleId: string) {
    const sale = business.entries.flatMap((x) => x.sales).find((s) => s.id === saleId);
    if (!sale) return;
    setEditingStockId(null);
    setEditingPriceChangeId(null);
    setEditingDebitId(saleId);
    setDebitEdit({
      date: sale.date,
      amount: String(sale.amount),
      category: sale.category || 'sale',
      method: sale.method,
      note: sale.note,
      confirmed: sale.confirmed,
    });
  }

  function saveDebitEdit() {
    const amount = parseFloat(debitEdit.amount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    onUpdateBusiness({
      ...business,
      entries: business.entries.map((entry) => ({
        ...entry,
        sales: entry.sales.map((sale) =>
          sale.id === editingDebitId
            ? {
                ...sale,
                date: debitEdit.date || sale.date,
                amount: round2(amount),
                category: debitEdit.category,
                method: debitEdit.method,
                note: debitEdit.note.trim(),
                confirmed: debitEdit.confirmed,
              }
            : sale,
        ),
      })),
    });
    setEditingDebitId(null);
  }

  function toggleConfirmed(saleId: string) {
    onUpdateBusiness({
      ...business,
      entries: business.entries.map((entry) => ({
        ...entry,
        sales: entry.sales.map((sale) =>
          sale.id === saleId ? { ...sale, confirmed: !sale.confirmed } : sale,
        ),
      })),
    });
  }

  function deleteStock(entryId: string) {
    onUpdateBusiness({
      ...business,
      entries: business.entries.filter((entry) => entry.id !== entryId),
    });
    if (editingStockId === entryId) setEditingStockId(null);
  }

  function deleteDebit(saleId: string) {
    onUpdateBusiness({
      ...business,
      entries: business.entries.map((entry) => ({
        ...entry,
        sales: entry.sales.filter((sale) => sale.id !== saleId),
      })),
    });
    if (editingDebitId === saleId) setEditingDebitId(null);
  }

  const dateField = (
    label: string,
    value: string,
    onChange: (v: string) => void,
  ) => (
    <label className="block">
      <span className="block text-[11px] font-medium text-slate-500 mb-1">{label}</span>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
      />
    </label>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      {/* Top bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <span className="w-4 h-4 rounded shrink-0" style={{ backgroundColor: theme.hex }} />
            {editingBiz ? (
              <form onSubmit={handleSaveBusinessMeta} className="flex items-center gap-2">
                <input
                  type="text"
                  value={bizNameDraft}
                  onChange={(e) => setBizNameDraft(e.target.value)}
                  className="field px-3 py-1 rounded-lg border border-slate-300 text-lg font-display font-bold"
                  autoFocus
                />
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium">
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBizNameDraft(business.name);
                    setEditingBiz(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-xs text-slate-600"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-display text-2xl font-bold tracking-tight truncate">
                  {business.name}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setBizNameDraft(business.name);
                    setEditingBiz(true);
                  }}
                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-700"
                  aria-label="Rename business"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
            {BUSINESS_COLOR_LIST.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onUpdateBusiness({ ...business, colorId: c.id as BusinessColorId })}
                title={`Colour: ${c.label}`}
                aria-label={`Colour: ${c.label}`}
                className={`w-4 h-4 rounded-sm transition-transform ${
                  business.colorId === c.id ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-65'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
          <CurrencySelect
            value={business.currency}
            onChange={(currency) => onUpdateBusiness({ ...business, currency })}
            ariaLabel="Business currency"
            className="field px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium"
          />
          <button
            type="button"
            onClick={() => onOpenReport(business.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium hover:bg-slate-50 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Open Report</span>
          </button>
          {!confirmDeleteBiz ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteBiz(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:text-red-700 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1">
              <span className="text-xs font-medium text-red-700">Delete this book?</span>
              <button
                type="button"
                onClick={() => onDeleteBusiness(business.id)}
                className="px-2 py-1 rounded bg-red-600 text-white text-xs font-medium"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteBiz(false)}
                className="px-2 py-1 rounded text-xs font-medium"
              >
                No
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden">
        <div className="p-4 lg:p-5 min-w-0">
          <div className="text-xs font-medium text-slate-500">Stock Value (Credit)</div>
          <div className="font-mono-tabular text-xl font-semibold mt-1 break-words">
            {formatMoney(summary.totalInventoryDebit, business.currency)}
          </div>
          <div className="font-mono-tabular text-xs text-slate-500 mt-0.5">
            {summary.totalUnits.toLocaleString()} units recorded
          </div>
        </div>
        <div className="p-4 lg:p-5 min-w-0">
          <div className="text-xs font-medium text-slate-500">Money Out (Debit)</div>
          <div className="font-mono-tabular text-xl font-semibold text-emerald-700 mt-1 break-words">
            {formatMoney(summary.totalConfirmedSales, business.currency)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {summary.confirmedSalesCount} confirmed
            {summary.pendingSalesCount > 0 ? ` · ${summary.pendingSalesCount} waiting` : ''}
          </div>
        </div>
        <div className="p-4 lg:p-5 min-w-0">
          <div className="text-xs font-medium text-slate-500">Stock Still On Hand</div>
          <div className="font-mono-tabular text-xl font-semibold text-red-600 mt-1 break-words">
            {formatMoney(summary.remainingBalance, business.currency)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {summary.currentUnits.toLocaleString(undefined, {
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
            })}{' '}
            units on hand
            {summary.totalSurplus > 0
              ? ` · Over by ${formatMoney(summary.totalSurplus, business.currency)}`
              : ''}
          </div>
        </div>
        <div className="p-4 lg:p-5 min-w-0">
          <div className="text-xs font-medium text-slate-500">Rows In This Book</div>
          <div className="font-mono-tabular text-xl font-semibold mt-1">{ledger.lines.length}</div>
          <div className="text-xs text-slate-500 mt-0.5">
            {ledger.markerCount} balanced point{ledger.markerCount === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      {/* One continuous book */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">{business.name} · Running Book</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All stock and money entries stay in this one book. New stock is added on its own date.
            </p>
          </div>
          <div className="text-xs text-slate-500">
            {businessDetails.companyName || 'Add your business details in Settings for reports'}
          </div>
        </div>

        {/* Row editor */}
        {(editingStockId || editingDebitId || editingPriceChangeId) && (
          <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-end gap-3 no-print">
            {editingPriceChangeId && (
              <>
                {dateField('Date', priceChangeEdit.date, (v) => setPriceChangeEdit((d) => ({ ...d, date: v })))}
                <label className="w-40 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">New price</span>
                  <NumberField
                    value={priceChangeEdit.price}
                    onChange={(value) => setPriceChangeEdit((d) => ({ ...d, price: value }))}
                    className="field w-full px-3 py-2 rounded-lg border border-violet-300 text-sm font-mono-tabular"
                  />
                </label>
                <label className="flex-1 min-w-[160px] block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Reason</span>
                  <input
                    type="text"
                    value={priceChangeEdit.note}
                    onChange={(e) => setPriceChangeEdit((d) => ({ ...d, note: e.target.value }))}
                    className="field w-full px-3 py-2 rounded-lg border border-violet-300 text-sm"
                  />
                </label>
              </>
            )}
            {editingStockId && (
              <>
                {dateField('Date', stockEdit.date, (v) => setStockEdit((d) => ({ ...d, date: v })))}
                <label className="flex-1 min-w-[150px] block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Item description</span>
                  <input
                    type="text"
                    value={stockEdit.note}
                    onChange={(e) => setStockEdit((d) => ({ ...d, note: e.target.value }))}
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </label>
                <label className="w-28 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Price</span>
                  <NumberField
                    value={stockEdit.price}
                    onChange={(value) => setStockEdit((d) => ({ ...d, price: value }))}
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                  />
                </label>
                <label className="w-24 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Units</span>
                  <NumberField
                    value={stockEdit.units}
                    onChange={(value) => setStockEdit((d) => ({ ...d, units: value }))}
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                  />
                </label>
              </>
            )}
            {editingDebitId && (
              <>
                {dateField('Date', debitEdit.date, (v) => setDebitEdit((d) => ({ ...d, date: v })))}
                <label className="w-36 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Type</span>
                  <select
                    value={normalizeDebitCategory(debitEdit.category)}
                    onChange={(e) => setDebitEdit((d) => ({ ...d, category: e.target.value as DebitCategory }))}
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  >
                    {DEBIT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </label>
                <label className="w-32 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Amount</span>
                  <NumberField
                    value={debitEdit.amount}
                    onChange={(value) => setDebitEdit((d) => ({ ...d, amount: value }))}
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                  />
                </label>
                <label className="flex-1 min-w-[150px] block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Details</span>
                  <input
                    type="text"
                    value={debitEdit.note}
                    onChange={(e) => setDebitEdit((d) => ({ ...d, note: e.target.value }))}
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </label>
              </>
            )}
            <button
              type="button"
              onClick={editingPriceChangeId ? savePriceChangeEdit : editingStockId ? saveStockEdit : saveDebitEdit}
              className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium"
            >
              Save changes
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingStockId(null);
                setEditingDebitId(null);
                setEditingPriceChangeId(null);
              }}
              className="px-3 py-2 rounded-lg text-xs font-medium text-slate-600"
            >
              Cancel
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1320px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-3 whitespace-nowrap">Date</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Item / Note</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Price</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Units</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Moving In</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Moving Out</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Debit</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Credit (Price × Units)</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Method / Type</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Remaining</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">ERU (Expected Remaining Units)</th>
                <th className="py-2.5 px-2 w-16 no-print" aria-label="Row actions" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {ledger.lines.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-8 px-4 text-center text-xs text-slate-500">
                    This book is empty. Add your first stock below to begin.
                  </td>
                </tr>
              ) : (
                ledger.lines.map((line) => {
                  const isPriceChange = line.stockKind === 'price-change';
                  const isTransferIn = line.stockKind === 'transfer-in';
                  const star = isPriceChange ? (
                    <span className="text-violet-600">*</span>
                  ) : null;
                  const rowTone = isPriceChange
                    ? 'bg-violet-50/70 text-violet-900'
                    : line.balancedMarker
                      ? 'notebook-double-rule'
                      : line.kind === 'stock'
                        ? 'bg-slate-50/40 font-medium'
                        : 'hover:bg-slate-50/70';
                  return (
                    <tr key={line.id} className={`transition-colors ${rowTone}`}>
                      <td className="py-3 px-3 font-mono-tabular text-xs whitespace-nowrap">
                        {star}{formatDisplayDate(line.date)}
                      </td>
                      <td className="py-3 px-3 max-w-[260px]">
                        <span className="block truncate" title={line.note}>
                          {star}{line.note}
                        </span>
                        {line.kind === 'stock' && (
                          <span className={`text-[11px] font-normal ${isPriceChange ? 'text-violet-600' : 'text-slate-500'}`}>
                            {isPriceChange
                              ? 'Stock revalued at the new price'
                              : line.stockKind === 'transfer-in'
                                ? `Stock transfer in${line.transferTargetName ? ` from ${line.transferTargetName}` : ''}`
                                : line.stockKind === 'added'
                                  ? 'Stock added'
                                  : 'Opening stock'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap">
                        {star}
                        <span className={isPriceChange ? 'text-violet-800 font-semibold' : ''}>
                          {line.unitPrice === null ? '—' : formatMoney(line.unitPrice, business.currency)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap">
                        {star}
                        {line.units === null ? '—' : line.units.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-semibold whitespace-nowrap">
                        {star}
                        {line.transferInAmount > 0 ? (
                          <span className="text-emerald-700">
                            {formatMoney(line.transferInAmount, business.currency)}
                            <span className="block text-[11px] font-normal">
                              +{(line.transferUnits || 0).toLocaleString()} units · from {line.transferTargetName}
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-semibold whitespace-nowrap">
                        {star}
                        {line.transferOutAmount > 0 ? (
                          <span className="text-red-600">
                            ({formatMoney(line.transferOutAmount, business.currency)})
                            <span className="block text-[11px] font-normal">
                              −{(line.transferUnits || 0).toLocaleString()} units · to {line.transferTargetName}
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-semibold whitespace-nowrap">
                        {star}
                        {line.kind === 'debit' ? (
                          line.category === 'transfer' ? (
                            <span className="text-red-600">({formatMoney(line.debitAmount, business.currency)})</span>
                          ) : (
                            <span className={line.confirmed ? 'text-emerald-700' : 'text-amber-700'}>
                              {formatMoney(line.debitAmount, business.currency)}
                            </span>
                          )
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-semibold whitespace-nowrap">
                        {star}
                        {line.kind === 'stock' ? (
                          <span className={isPriceChange ? 'text-violet-800' : isTransferIn ? 'text-emerald-700' : ''}>
                            {formatMoney(line.creditAmount, business.currency)}
                            {isPriceChange && line.revaluationFrom !== null && (
                              <span className="block text-[11px] font-normal text-violet-600">
                                from {formatMoney(line.revaluationFrom, business.currency)}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {line.kind === 'stock' ? (
                          <span className={`text-xs ${isPriceChange ? 'text-violet-700 font-semibold' : 'text-slate-500'}`}>
                            {star} {isPriceChange ? 'Stock revalued' : 'Stock value'}
                          </span>
                        ) : (
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-medium">{debitCategoryLabel(line.category || 'sale')}</span>
                            {line.category !== 'transfer' && (
                              <span className="text-slate-500">
                                · {line.method === 'transfer' ? 'Bank Transfer' : 'Cash'}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => line.saleId && toggleConfirmed(line.saleId)}
                              className={`inline-flex items-center gap-1 font-medium no-print ${
                                line.confirmed ? 'text-emerald-700' : 'text-amber-700 underline'
                              }`}
                              title={line.confirmed ? 'Mark as not received yet' : 'Mark as received'}
                            >
                              {line.confirmed ? <Check className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                              <span>{line.confirmed ? 'Received' : 'Confirm?'}</span>
                            </button>
                          </div>
                        )}
                      </td>
                      <td className={`py-3 px-3 text-right font-mono-tabular font-semibold whitespace-nowrap ${isPriceChange ? 'text-violet-800' : 'text-red-600'}`}>
                        {star}{formatMoney(line.balanceAfter, business.currency)}
                        {line.surplusAfter > 0 && (
                          <span className="block text-[11px] font-normal text-emerald-700">
                            +{formatMoney(line.surplusAfter, business.currency)} over
                          </span>
                        )}
                      </td>
                      <td className={`py-3 px-3 text-right font-mono-tabular font-semibold whitespace-nowrap ${isPriceChange ? 'text-violet-800' : 'text-slate-700'}`}>
                        {star}
                        {line.eru.toLocaleString(undefined, {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-2 text-right no-print">
                        <div className="inline-flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (isPriceChange) startPriceChangeEdit(line.entryId);
                              else if (line.kind === 'stock') startStockEdit(line.entryId);
                              else if (line.saleId) startDebitEdit(line.saleId);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-slate-900"
                            aria-label="Edit row"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isPriceChange) deletePriceChange(line.entryId);
                              else if (line.kind === 'stock') deleteStock(line.entryId);
                              else if (line.saleId) deleteDebit(line.saleId);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-red-600"
                            aria-label="Delete row"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50/70 text-xs font-semibold">
                <td colSpan={4} className="py-3 px-3">
                  Book totals
                  {ledger.totalRevaluation > 0 && (
                    <span className="block text-[10px] font-normal text-violet-700">
                      includes {formatMoney(ledger.totalRevaluation, business.currency)} revalued
                    </span>
                  )}
                </td>
                <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap">
                  {formatMoney(ledger.totalTransferIn, business.currency)}
                </td>
                <td className="py-3 px-3 text-right font-mono-tabular text-red-600 whitespace-nowrap">
                  ({formatMoney(ledger.totalTransferOut, business.currency)})
                </td>
                <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap">
                  {formatMoney(ledger.totalDebit, business.currency)}
                </td>
                <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap">
                  {formatMoney(ledger.totalCredit, business.currency)}
                </td>
                <td className="py-3 px-3 text-slate-500">Running total</td>
                <td className="py-3 px-3 text-right font-mono-tabular text-red-600 whitespace-nowrap">
                  {formatMoney(ledger.remainingBalance, business.currency)}
                </td>
                <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap">
                  {ledger.currentUnits.toLocaleString(undefined, {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                  })}
                </td>
                <td className="no-print" />
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Entry forms */}
        <div className="border-t border-slate-200 no-print">
          <div className="px-5 pt-4 flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'debit', label: 'Record Money(Dr)' },
                { id: 'stock', label: 'Add stock (Cr)' },
                { id: 'price-change', label: 'Price Change' },
                { id: 'transfer', label: 'Move Stock To Another Business' },
              ] as { id: FormTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'debit' && (
            <form onSubmit={handleAddDebit} className="p-5 space-y-3">
              <div className="text-xs font-semibold text-slate-700">
                Choose Sales or Expense, then type what it was for in the Details box.
              </div>
              {debitDraft.error && (
                <div role="alert" className="text-xs text-red-700 font-medium">{debitDraft.error}</div>
              )}
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-36">{dateField('Date', debitDraft.date, (v) => setDebitDraft((d) => ({ ...d, date: v })))}</div>
                <label className="w-40 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Type of entry</span>
                  <select
                    value={normalizeDebitCategory(debitDraft.category)}
                    onChange={(e) => setDebitDraft((d) => ({ ...d, category: e.target.value as DebitCategory }))}
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  >
                    {DEBIT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </label>
                <label className="w-40 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">
                    Amount ({business.currency})
                  </span>
                  <NumberField
                    value={debitDraft.amount}
                    onChange={(value) => setDebitDraft((d) => ({ ...d, amount: value, error: undefined }))}
                    placeholder="0.00"
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular num-input"
                  />
                </label>
                <label className="w-40 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">How it was paid</span>
                  <select
                    value={debitDraft.method}
                    onChange={(e) => setDebitDraft((d) => ({ ...d, method: e.target.value as PaymentMethod }))}
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  >
                    <option value="cash">Cash</option>
                    <option value="transfer">Bank Transfer</option>
                  </select>
                </label>
                <label className="flex-1 min-w-[170px] block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Details (type yourself)</span>
                  <input
                    type="text"
                    value={debitDraft.note}
                    onChange={(e) => setDebitDraft((d) => ({ ...d, note: e.target.value }))}
                    placeholder="e.g. Morning buyer, staff wages, market levy"
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </label>
                <label className="inline-flex items-center gap-2 py-2 px-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={debitDraft.confirmed}
                    onChange={(e) => setDebitDraft((d) => ({ ...d, confirmed: e.target.checked }))}
                    className="w-4 h-4"
                  />
                  <span className="text-xs font-medium whitespace-nowrap">Money received / paid</span>
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-sm font-medium whitespace-nowrap shrink-0"
                  style={{ backgroundColor: theme.hex }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add To Book</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'stock' && (
            <form onSubmit={handleAddStock} className="p-5 space-y-3">
              <div className="text-xs font-semibold text-slate-700">
                Price × Units becomes the Credit (stock value). It is added on the date you choose,
                right here in the same book.
              </div>
              {stockDraft.error && (
                <div role="alert" className="text-xs text-red-700 font-medium">{stockDraft.error}</div>
              )}
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-36">{dateField('Date', stockDraft.date, (v) => setStockDraft((d) => ({ ...d, date: v })))}</div>
                <label className="flex-1 min-w-[160px] block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Stock description</span>
                  <input
                    type="text"
                    value={stockDraft.note}
                    onChange={(e) => setStockDraft((d) => ({ ...d, note: e.target.value }))}
                    placeholder="e.g. Water bottles, second delivery"
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </label>
                <label className="w-40 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Price per unit</span>
                  <NumberField
                    value={stockDraft.price}
                    onChange={(value) => setStockDraft((d) => ({ ...d, price: value, error: undefined }))}
                    placeholder="0.00"
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular num-input"
                  />
                </label>
                <label className="w-28 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Units</span>
                  <NumberField
                    value={stockDraft.units}
                    onChange={(value) => setStockDraft((d) => ({ ...d, units: value, error: undefined }))}
                    placeholder="0"
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular num-input"
                  />
                </label>
                <div className="px-2 py-1 text-right">
                  <div className="text-[11px] font-medium text-slate-500">Credit (B × C)</div>
                  <div className="font-mono-tabular text-base font-bold">
                    {formatMoney(stockPreview, business.currency)}
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-sm font-medium whitespace-nowrap shrink-0"
                  style={{ backgroundColor: theme.hex }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Stock</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'price-change' && (
            <form onSubmit={handlePriceChange} className="p-5 space-y-3 bg-violet-50/30">
              <div className="text-xs font-semibold text-violet-800 flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>The stock still on hand keeps its units and takes the new price. Nothing is added or removed.</span>
              </div>
              {priceChangeDraft.error && (
                <div role="alert" className="text-xs text-red-700 font-medium">{priceChangeDraft.error}</div>
              )}
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-36">
                  {dateField('Date', priceChangeDraft.date, (v) => setPriceChangeDraft((d) => ({ ...d, date: v })))}
                </div>
                <label className="w-36 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Units on hand (from ERU)</span>
                  <div className="field w-full px-3 py-2 rounded-lg border border-violet-200 bg-violet-50 text-sm font-mono-tabular text-violet-900">
                    {currentEru.toLocaleString(undefined, {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </label>
                <label className="w-40 block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">
                    New price ({business.currency})
                  </span>
                  <NumberField
                    value={priceChangeDraft.price}
                    onChange={(value) => setPriceChangeDraft((d) => ({ ...d, price: value, error: undefined }))}
                    placeholder="0.00"
                    className="field w-full px-3 py-2 rounded-lg border border-violet-300 bg-white text-sm font-mono-tabular num-input"
                  />
                </label>
                <label className="flex-1 min-w-[170px] block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">Reason (type yourself)</span>
                  <input
                    type="text"
                    value={priceChangeDraft.note}
                    onChange={(e) => setPriceChangeDraft((d) => ({ ...d, note: e.target.value }))}
                    placeholder="e.g. Market price review, new supplier cost"
                    className="field w-full px-3 py-2 rounded-lg border border-violet-300 bg-white text-sm"
                  />
                </label>
                <div className="px-2 py-1 text-right">
                  <div className="text-[11px] font-medium text-violet-700">New stock value</div>
                  <div className="font-mono-tabular text-base font-bold text-violet-800">
                    {formatMoney(priceChangePreview, business.currency)}
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-700 text-white text-sm font-medium whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Revalue Stock</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'transfer' && (
            <form onSubmit={handleTransfer} className="p-5 space-y-3">
              <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>This book shows a red bracket and a decrease note. The receiving book shows a green addition and an increase note.</span>
              </div>
              {otherBusinesses.length === 0 ? (
                <div className="text-xs text-amber-700">Create a second business before moving stock.</div>
              ) : (
                <>
                  {transferDraft.error && (
                    <div role="alert" className="text-xs text-red-700 font-medium">{transferDraft.error}</div>
                  )}
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="w-36">{dateField('Date', transferDraft.date, (v) => setTransferDraft((d) => ({ ...d, date: v })))}</div>
                    <label className="w-44 block">
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">Send stock to</span>
                      <select
                        value={transferDraft.targetId}
                        onChange={(e) => setTransferDraft((d) => ({ ...d, targetId: e.target.value }))}
                        className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      >
                        {otherBusinesses.map((b) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="w-40 block">
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">Price per unit</span>
                      <NumberField
                        value={transferDraft.price}
                        onChange={(value) => setTransferDraft((d) => ({ ...d, price: value, error: undefined }))}
                        placeholder={suggestedPrice || '0.00'}
                        className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular num-input"
                      />
                    </label>
                    <label className="w-28 block">
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">Units</span>
                      <NumberField
                        value={transferDraft.units}
                        onChange={(value) => setTransferDraft((d) => ({ ...d, units: value, error: undefined }))}
                        placeholder="0"
                        className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular num-input"
                      />
                    </label>
                    <label className="flex-1 min-w-[150px] block">
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">Note</span>
                      <input
                        type="text"
                        value={transferDraft.note}
                        onChange={(e) => setTransferDraft((d) => ({ ...d, note: e.target.value }))}
                        placeholder="e.g. Slow-moving stock reallocated"
                        className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </label>
                    <div className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 min-w-[210px]">
                      <div className="text-[11px] font-medium text-slate-500">This book · moving out</div>
                      <div className="font-mono-tabular text-base font-bold text-red-600">
                        ({formatMoney(transferPreview, business.currency)})
                      </div>
                      <div className="text-[11px] font-normal text-red-600 mt-0.5">
                        −{Math.max(0, parseFloat(transferDraft.units) || 0).toLocaleString()} units · stock decreases
                      </div>
                      <div className="border-t border-slate-200 mt-1.5 pt-1.5 text-[11px] font-medium text-emerald-700">
                        +{Math.max(0, parseFloat(transferDraft.units) || 0).toLocaleString()} units ·{' '}
                        {otherBusinesses.find((b) => b.id === transferDraft.targetId)?.name || 'Receiving business'} stock increases
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-sm font-medium whitespace-nowrap shrink-0"
                      style={{ backgroundColor: theme.hex }}
                    >
                      <ArrowRightLeft className="w-4 h-4" />
                      <span>Move Stock</span>
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
