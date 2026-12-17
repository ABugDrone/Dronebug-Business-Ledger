import { FormEvent, useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, FileText, X } from 'lucide-react';
import { Business, BusinessDetails } from '../types/ledger';
import {
  buildReportData,
  exportReportPDF,
  exportReportXLSX,
} from '../utils/importExport';
import {
  formatDisplayDate,
  formatMoney,
  getTodayOSDate,
} from '../utils/ledgerMath';
import { useModalAccessibility } from '../utils/modalAccessibility';

interface ExportPreviewModalProps {
  isOpen: boolean;
  businesses: Business[];
  businessDetails: BusinessDetails;
  initialBusinessId?: string;
  onClose: () => void;
}

export function ExportPreviewModal({
  isOpen,
  businesses,
  businessDetails,
  initialBusinessId,
  onClose,
}: ExportPreviewModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalAccessibility(isOpen, onClose, dialogRef);

  const [from, setFrom] = useState(getTodayOSDate());
  const [to, setTo] = useState(getTodayOSDate());
  const [businessId, setBusinessId] = useState(initialBusinessId || 'all');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  // React resets keyed modals in the parent; keep the selection in sync when opened.
  const chosenBusiness = initialBusinessId && businessId === 'all' ? initialBusinessId : businessId;
  const data = useMemo(
    () =>
      buildReportData({
        businesses,
        from,
        to,
        businessId: chosenBusiness,
        details: businessDetails,
      }),
    [businesses, from, to, chosenBusiness, businessDetails],
  );

  if (!isOpen) return null;

  async function handleExport(kind: 'pdf' | 'xlsx') {
    setBusy(true);
    setStatus('');
    try {
      const result =
        kind === 'pdf' ? await exportReportPDF(data) : await exportReportXLSX(data);
      setStatus(
        result.savedPath
          ? `Saved in your Documents folder: ${result.savedPath}`
          : 'Your download has started.',
      );
    } catch {
      setStatus('The report could not be saved. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
  }

  const company = data.details.companyName || 'Golden Kobo Plus Ledger';
  const reportCurrency = data.rows[0]?.currency || '₦';
  const address = [
    data.details.addressLine1,
    data.details.addressLine2,
    [data.details.city, data.details.region, data.details.country].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h2 id="report-preview-title" className="font-display text-base font-semibold">
              Preview and Export Report
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose your dates, check the page below, then save it.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            aria-label="Close report preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-end gap-3 shrink-0">
          <label className="block">
            <span className="block text-[11px] font-medium text-slate-500 mb-1">From</span>
            <input
              type="date"
              value={from}
              max={to}
              onChange={(e) => setFrom(e.target.value)}
              className="field px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
            />
          </label>
          <label className="block">
            <span className="block text-[11px] font-medium text-slate-500 mb-1">To</span>
            <input
              type="date"
              value={to}
              min={from}
              onChange={(e) => setTo(e.target.value)}
              className="field px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
            />
          </label>
          <label className="w-56 block">
            <span className="block text-[11px] font-medium text-slate-500 mb-1">Business</span>
            <select
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
              className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            >
              <option value="all">All businesses</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </label>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleExport('pdf')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium disabled:opacity-60"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Save PDF</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleExport('xlsx')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium disabled:opacity-60"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Save Excel</span>
            </button>
          </div>
        </form>

        {status && (
          <div role="status" className="px-5 py-2 text-xs text-emerald-700 bg-emerald-50 border-b border-emerald-200 break-all">
            {status}
          </div>
        )}

        <div className="flex-1 overflow-auto bg-slate-100 p-4">
          <div className="mx-auto bg-white text-slate-900 shadow-sm border border-slate-200 w-full max-w-[1120px] p-7">
            <div className="text-center border-b-2 border-slate-900 pb-3">
              <h3 className="font-display text-xl font-bold tracking-tight">{company}</h3>
              {address && <p className="text-[11px] text-slate-600 mt-1">{address}</p>}
              <p className="text-[11px] text-slate-600 mt-0.5">
                {[
                  data.details.phone,
                  data.details.email,
                  data.details.registrationNo ? `Registration No. ${data.details.registrationNo}` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mt-4 text-xs">
              <div>
                <div className="font-display text-base font-bold">Ledger Statement</div>
                <div className="text-slate-600 mt-0.5">
                  {formatDisplayDate(data.from)} to {formatDisplayDate(data.to)} · {data.scope}
                </div>
              </div>
              <div className="text-slate-500">
                Prepared {formatDisplayDate(data.generatedOn)}
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[1120px] text-[10px] border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    {['Date', 'Business', 'Item / Note', 'Price', 'Units', 'Moving In', 'Moving Out', 'Debit', 'Credit', 'How', 'Remaining', 'ERU (Expected Remaining Units)'].map((h) => (
                      <th key={h} className="px-2 py-1.5 text-left whitespace-nowrap font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="px-2 py-8 text-center text-slate-500">
                        No entries in this date range.
                      </td>
                    </tr>
                  ) : (
                    data.rows.map((row, idx) => (
                      <tr
                        key={`${row.business}-${row.date}-${idx}`}
                        className={`border-b border-slate-200 ${
                          row.isPriceChange ? 'bg-violet-50 text-violet-900' : ''
                        }`}
                      >
                        <td className="px-2 py-1.5 whitespace-nowrap">{row.isPriceChange && '*'}{formatDisplayDate(row.date)}</td>
                        <td className="px-2 py-1.5 whitespace-nowrap">{row.isPriceChange && '*'}{row.business}</td>
                        <td className="px-2 py-1.5 max-w-[180px] truncate" title={row.note}>{row.isPriceChange && '*'}{row.note}</td>
                        <td className="px-2 py-1.5 text-right whitespace-nowrap">{row.isPriceChange && '*'}{row.price === null ? '—' : formatMoney(row.price, row.currency)}</td>
                        <td className="px-2 py-1.5 text-right">{row.isPriceChange && '*'}{row.units === null ? '—' : row.units}</td>
                        <td className="px-2 py-1.5 text-right whitespace-nowrap text-emerald-700">{row.isPriceChange && '*'}{row.transferIn ? formatMoney(row.transferIn, row.currency) : '—'}</td>
                        <td className="px-2 py-1.5 text-right text-red-600 whitespace-nowrap">{row.isPriceChange && '*'}{row.transferOut ? `(${formatMoney(row.transferOut, row.currency)})` : '—'}</td>
                        <td className="px-2 py-1.5 text-right whitespace-nowrap">{row.isPriceChange && '*'}{row.debit ? formatMoney(row.debit, row.currency) : '—'}</td>
                        <td className="px-2 py-1.5 text-right whitespace-nowrap">{row.isPriceChange && '*'}{row.credit ? formatMoney(row.credit, row.currency) : '—'}</td>
                        <td className="px-2 py-1.5 max-w-[170px] truncate" title={row.method}>{row.isPriceChange && '*'}{row.method}</td>
                        <td className="px-2 py-1.5 text-right text-red-600 font-semibold whitespace-nowrap">{row.isPriceChange && '*'}{formatMoney(row.remaining, row.currency)}</td>
                        <td className="px-2 py-1.5 text-right font-semibold whitespace-nowrap">{row.isPriceChange && '*'}{row.eru.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}</td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-semibold">
                    <td colSpan={5} className="px-2 py-2">Totals · {data.rows.length} rows</td>
                    <td className="px-2 py-2 text-right">{formatMoney(data.totals.transferIn, reportCurrency)}</td>
                    <td className="px-2 py-2 text-right text-red-600">({formatMoney(data.totals.transferOut, reportCurrency)})</td>
                    <td className="px-2 py-2 text-right">{formatMoney(data.totals.debit, reportCurrency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(data.totals.credit, reportCurrency)}</td>
                    <td className="px-2 py-2" />
                    <td className="px-2 py-2 text-right text-red-600">{formatMoney(data.totals.remaining, reportCurrency)}</td>
                    <td className="px-2 py-2 text-right">
                      {data.totals.eru.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="text-[10px] text-slate-500 mt-4 text-center">
              Built by Dronebug Technologies and Services · Completely Offline
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
