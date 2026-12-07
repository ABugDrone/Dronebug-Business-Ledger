import { BookOpen, Home, Info, Plus, Settings } from 'lucide-react';
import { BUSINESS_COLORS, Business } from '../types/ledger';
import { computeBusinessSummary, formatMoney } from '../utils/ledgerMath';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  businesses: Business[];
  activeView: 'home' | string; // 'home' or business.id
  customLogoUrl: string | null;
  onSelectView: (view: 'home' | string) => void;
  onOpenNewBusiness: () => void;
  onOpenSettings: () => void;
}

export function Sidebar({
  businesses,
  activeView,
  customLogoUrl,
  onSelectView,
  onOpenNewBusiness,
  onOpenSettings,
}: SidebarProps) {
  return (
    <aside className="w-64 lg:w-[272px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full select-none no-print">
      {/* Brand Title Zone */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-3">
        <BrandMark customLogoUrl={customLogoUrl} size="md" />
        <div className="min-w-0">
          <div className="font-display text-base font-bold tracking-tight text-slate-900 truncate">
            Golden Kobo Plus Ledger
          </div>
        </div>
      </div>

      {/* Primary Navigation */}
      <div className="p-3 space-y-1">
        <button
          type="button"
          onClick={() => onSelectView('home')}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            activeView === 'home'
              ? 'bg-slate-900 text-white'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>Home Dashboard</span>
        </button>
      </div>

      {/* Business Books List */}
      <div className="px-4 pt-3 pb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">Your Businesses</span>
        <button
          type="button"
          onClick={onOpenNewBusiness}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 px-2 py-1 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          title="Add a new business"
          aria-label="Add a new business"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-1" aria-label="Businesses">
        {businesses.length === 0 ? (
          <div className="px-3 py-4 text-xs text-slate-500">
            No businesses yet. Click Add to start your first book.
          </div>
        ) : (
          businesses.map((biz) => {
            const theme = BUSINESS_COLORS[biz.colorId];
            const summary = computeBusinessSummary(biz);
            const isActive = activeView === biz.id;

            return (
              <button
                key={biz.id}
                type="button"
                onClick={() => onSelectView(biz.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left transition-colors ${
                  isActive
                    ? 'bg-slate-100 text-slate-900 font-semibold border border-slate-200'
                    : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: theme.hex }}
                    aria-hidden="true"
                  />
                  <span className="text-sm truncate">{biz.name}</span>
                </div>
                <span
                  className={`font-mono-tabular text-xs shrink-0 ${
                    summary.remainingBalance === 0 && summary.totalInventoryDebit > 0
                      ? 'text-emerald-700'
                      : 'text-slate-500'
                  }`}
                >
                  {formatMoney(summary.remainingBalance, biz.currency)}
                </span>
              </button>
            );
          })
        )}

        <button
          type="button"
          onClick={onOpenNewBusiness}
          className="w-full mt-2 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-slate-300 text-sm font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>New Business</span>
        </button>
      </nav>

      {/* Bottom About, Settings & Attribution */}
      <div className="p-3 border-t border-slate-200 space-y-1.5 bg-slate-50/70">
        <button
          type="button"
          onClick={() => onSelectView('about')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            activeView === 'about'
              ? 'bg-slate-900 text-white'
              : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-900'
          }`}
        >
          <Info className="w-4 h-4 shrink-0" />
          <span>About</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-200/70 hover:text-slate-900 transition-colors whitespace-nowrap"
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>Settings</span>
        </button>

        <div className="px-2 pt-1 flex items-center gap-2.5">
          <BrandMark customLogoUrl={customLogoUrl} size="sm" />
          <div className="text-[11px] leading-tight text-slate-500">
            Built by <span className="font-medium text-slate-700">Dronebug Technologies and Services</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
