import { useState } from 'react';
import { ArrowRight, Calendar, Plus, Search, BookOpen } from 'lucide-react';
import { BUSINESS_COLORS, Business, DEFAULT_CURRENCY } from '../types/ledger';
import {
  computeBusinessSummary,
  formatMoney,
  formatOSCalendarHeader,
} from '../utils/ledgerMath';

interface HomeDashboardProps {
  businesses: Business[];
  onOpenBusiness: (businessId: string) => void;
  onOpenNewBusiness: () => void;
}

export function HomeDashboard({
  businesses,
  onOpenBusiness,
  onOpenNewBusiness,
}: HomeDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const osDateText = formatOSCalendarHeader();

  const filteredBusinesses = businesses.filter((b) =>
    b.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  // Aggregate totals grouped by currency
  const currenciesPresent = Array.from(new Set(businesses.map((b) => b.currency)));
  const primaryCurrency = currenciesPresent[0] || DEFAULT_CURRENCY;
  const hasSingleCurrency = currenciesPresent.length <= 1;

  const totals = businesses.reduce(
    (acc, biz) => {
      const s = computeBusinessSummary(biz);
      acc.inventory += s.totalInventoryDebit;
      acc.sales += s.totalConfirmedSales;
      acc.salesCount += s.totalSalesEntries;
      acc.remaining += s.remainingBalance;
      acc.units += s.currentUnits;
      return acc;
    },
    { inventory: 0, sales: 0, salesCount: 0, remaining: 0, units: 0 },
  );

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Today&apos;s Date</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-700 font-medium">{osDateText}</span>
          </div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            Your Businesses
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            One clean book for each business. Stock, sales and expenses all stay together.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {businesses.length > 0 && (
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find business..."
                aria-label="Find business"
                className="pl-9 pr-3 py-2 w-44 sm:w-52 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          )}

          <button
            type="button"
            onClick={onOpenNewBusiness}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Business</span>
          </button>
        </div>
      </div>

      {/* Overall Summary Strip */}
      {businesses.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden">
          <div className="p-5 min-w-0">
            <div className="text-xs font-medium text-slate-500">Total Businesses</div>
            <div className="font-mono-tabular text-lg sm:text-2xl font-semibold break-words text-slate-900 mt-1">
              {businesses.length}
            </div>
          </div>

          <div className="p-5 min-w-0">
            <div className="text-xs font-medium text-slate-500">Total Stock Value</div>
            <div className="font-mono-tabular text-lg sm:text-2xl font-semibold break-words text-slate-900 mt-1">
              {hasSingleCurrency
                ? formatMoney(totals.inventory, primaryCurrency)
                : `${currenciesPresent.length} currencies`}
            </div>
          </div>

          <div className="p-5 min-w-0">
            <div className="text-xs font-medium text-slate-500">
              Money Out ({totals.salesCount} entries)
            </div>
            <div className="font-mono-tabular text-lg sm:text-2xl font-semibold break-words text-emerald-700 mt-1">
              {hasSingleCurrency
                ? formatMoney(totals.sales, primaryCurrency)
                : `${totals.salesCount} entries`}
            </div>
          </div>

          <div className="p-5 min-w-0">
            <div className="text-xs font-medium text-slate-500">Total Remaining Balance</div>
            <div className="font-mono-tabular text-lg sm:text-2xl font-semibold break-words text-red-600 mt-1">
              {hasSingleCurrency
                ? formatMoney(totals.remaining, primaryCurrency)
                : 'See cards below'}
            </div>
            <div className="font-mono-tabular text-xs text-slate-500 mt-0.5">
              {totals.units.toLocaleString(undefined, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              })}{' '}
              units on hand
            </div>
          </div>
        </div>
      )}

      {/* Business Cards Grid or Empty State */}
      {businesses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-6 h-6" />
          </div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            No businesses yet
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-sm mx-auto">
            Create your first business to keep its stock, sales and spending in one tidy book.
          </p>
          <button
            type="button"
            onClick={onOpenNewBusiness}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Business</span>
          </button>
        </div>
      ) : filteredBusinesses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
          No business matched &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBusinesses.map((biz) => {
            const theme = BUSINESS_COLORS[biz.colorId];
            const summary = computeBusinessSummary(biz);
            const isFullyBalanced =
              summary.totalInventoryDebit > 0 &&
              summary.remainingBalance === 0 &&
              summary.totalSurplus === 0;

            return (
              <div
                key={biz.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-sm"
              >
                {/* Clean 3px top color identifier */}
                <div className="h-1.5 w-full" style={{ backgroundColor: theme.hex }} />

                <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded shrink-0"
                          style={{ backgroundColor: theme.hex }}
                          aria-hidden="true"
                        />
                        <h2 className="font-display text-lg font-semibold text-slate-900 truncate">
                          {biz.name}
                        </h2>
                      </div>
                      <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
                        {summary.totalEntriesCount}{' '}
                        {summary.totalEntriesCount === 1 ? 'batch' : 'batches'}
                      </span>
                    </div>

                    {/* Plain-English Summary for effortless readability */}
                    <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                      <span className="font-medium text-slate-900">{biz.name}</span> has{' '}
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        {formatMoney(summary.totalInventoryDebit, biz.currency)}
                      </span>{' '}
                      inventory, a total of{' '}
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        {summary.totalSalesEntries}
                      </span>{' '}
                      {summary.totalSalesEntries === 1 ? 'sale entry' : 'sales entries'}, and{' '}
                      <span className="font-mono-tabular font-semibold text-red-600">
                        {formatMoney(summary.remainingBalance, biz.currency)}
                      </span>{' '}
                      remaining balance.
                    </p>
                  </div>

                  {/* Clean tabular breakdown */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <div className="text-slate-500">Inventory</div>
                        <div className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                          {formatMoney(summary.totalInventoryDebit, biz.currency)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Sales ({summary.confirmedSalesCount})</div>
                        <div className="font-mono-tabular font-semibold text-emerald-700 mt-0.5">
                          {formatMoney(summary.totalConfirmedSales, biz.currency)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-slate-500">Remaining</div>
                        <div className="font-mono-tabular font-semibold text-red-600 mt-0.5">
                          {formatMoney(summary.remainingBalance, biz.currency)}
                        </div>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="space-y-1.5">
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${summary.progressPercent}%`,
                            backgroundColor: theme.hex,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>
                          {isFullyBalanced
                            ? 'Balanced (Credit = Debit)'
                            : `${summary.progressPercent}% collected`}
                        </span>
                        {summary.pendingSalesCount > 0 && (
                          <span className="text-amber-700 font-medium">
                            {summary.pendingSalesCount} pending confirm
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    {summary.openEntriesCount > 0
                      ? `${summary.openEntriesCount} open entry`
                      : summary.totalEntriesCount > 0
                        ? 'All entries balanced'
                        : 'Ready for first entry'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenBusiness(biz.id)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline whitespace-nowrap"
                    style={{ color: theme.hex }}
                  >
                    <span>Open Book</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
