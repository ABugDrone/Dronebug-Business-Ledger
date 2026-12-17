import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import {
  Business,
  BusinessDetails,
  DEFAULT_CURRENCY,
  DEFAULT_DISPLAY_SETTINGS,
  DisplaySettings,
  EMPTY_BUSINESS_DETAILS,
  FONT_CHOICES,
  FONT_SIZE_CHOICES,
} from './types/ledger';
import { createInitialSeedBusinesses } from './data/seedData';
import {
  initOfflineSqlite,
  saveBusinessesToSqlite,
  saveSettingToSqlite,
} from './db/sqliteStore';
import { Sidebar } from './components/Sidebar';
import { HomeDashboard } from './components/HomeDashboard';
import { JournalNotebook, TransferPayload } from './components/JournalNotebook';
import { AboutPage } from './components/AboutPage';
import { NewBusinessModal } from './components/NewBusinessModal';
import { SettingsModal } from './components/SettingsModal';
import { ExportPreviewModal } from './components/ExportPreviewModal';
import { BrandMark } from './components/BrandMark';

export default function App() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [defaultCurrency, setDefaultCurrency] = useState<string>(DEFAULT_CURRENCY);
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(null);
  const [businessDetails, setBusinessDetails] = useState<BusinessDetails>(EMPTY_BUSINESS_DETAILS);
  const [displaySettings, setDisplaySettings] = useState<DisplaySettings>(DEFAULT_DISPLAY_SETTINGS);
  const [reportPreview, setReportPreview] = useState<{ open: boolean; businessId: string }>({
    open: false,
    businessId: 'all',
  });

  const [isLoadingDb, setIsLoadingDb] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<'home' | 'about' | string>('home');
  const [isNewBizOpen, setIsNewBizOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const dark = displaySettings.theme === 'dark' || (displaySettings.theme === 'system' && media.matches);
      root.dataset.theme = dark ? 'dark' : 'light';
      root.style.colorScheme = dark ? 'dark' : 'light';
    };
    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [displaySettings.theme]);

  useEffect(() => {
    const root = document.documentElement;
    const font = FONT_CHOICES.find((f) => f.id === displaySettings.fontId) || FONT_CHOICES[0];
    const size = FONT_SIZE_CHOICES.find((s) => s.id === displaySettings.sizeId) || FONT_SIZE_CHOICES[2];
    root.style.setProperty('--font-display', font.stack);
    root.style.setProperty('--font-sans', font.stack);
    root.style.setProperty('--font-mono', font.stack);
    root.style.fontSize = `${size.px}px`;
  }, [displaySettings.fontId, displaySettings.sizeId]);

  useEffect(() => {
    let cancelled = false;
    initOfflineSqlite()
      .then((state) => {
        if (cancelled) return;
        setBusinesses(state.businesses);
        setDefaultCurrency(state.defaultCurrency || DEFAULT_CURRENCY);
        setCustomLogoUrl(state.customLogoUrl);
        setBusinessDetails(state.businessDetails);
        setDisplaySettings(state.displaySettings);
        setIsLoadingDb(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to initialize offline SQLite:', err);
        setDbError('Could not open your saved records. This session will still work.');
        setBusinesses(createInitialSeedBusinesses(DEFAULT_CURRENCY));
        setIsLoadingDb(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function commitBusinesses(updater: (prev: Business[]) => Business[]) {
    setBusinesses((prev) => {
      const next = updater(prev);
      void saveBusinessesToSqlite(next);
      return next;
    });
  }

  function handleChangeDefaultCurrency(symbol: string) {
    setDefaultCurrency(symbol);
    void saveSettingToSqlite('default_currency', symbol);
  }

  function handleApplyCurrencyToAll(symbol: string) {
    setDefaultCurrency(symbol);
    void saveSettingToSqlite('default_currency', symbol);
    commitBusinesses((prev) => prev.map((b) => ({ ...b, currency: symbol })));
  }

  function handleUpdateLogo(dataUrl: string | null) {
    setCustomLogoUrl(dataUrl);
    void saveSettingToSqlite('custom_logo_url', dataUrl);
  }

  function handleBusinessDetailsChange(details: BusinessDetails) {
    setBusinessDetails(details);
    void saveSettingToSqlite('business_details', JSON.stringify(details));
  }

  function handleDisplaySettingsChange(settings: DisplaySettings) {
    setDisplaySettings(settings);
    void saveSettingToSqlite('display_settings', JSON.stringify(settings));
  }

  function handleOpenReport(businessId?: string) {
    setReportPreview({ open: true, businessId: businessId || 'all' });
  }

  function handleTransferStock(
    sourceId: string,
    targetId: string,
    payload: TransferPayload,
  ) {
    const amount = payload.unitPrice * payload.units;
    const pairId = `transfer_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    commitBusinesses((prev) => {
      const source = prev.find((b) => b.id === sourceId);
      const target = prev.find((b) => b.id === targetId);
      if (!source || !target) return prev;

      const sourceEntries = [...source.entries];
      const lastIndex = sourceEntries.length - 1;
      if (lastIndex < 0) return prev;
      sourceEntries[lastIndex] = {
        ...sourceEntries[lastIndex],
        sales: [
          ...sourceEntries[lastIndex].sales,
          {
            id: `debit_${pairId}`,
            date: payload.date,
            amount,
            method: payload.method,
            confirmed: true,
            note: payload.note || `Stock transfer out to ${target.name}`,
            category: 'transfer',
            createdAt: Date.now(),
            transferPairId: pairId,
            transferToId: targetId,
            transferUnits: payload.units,
          },
        ],
      };

      const targetEntries = [
        ...target.entries,
        {
          id: `stock_${pairId}`,
          date: payload.date,
          unitPrice: payload.unitPrice,
          units: payload.units,
          itemNote: payload.note || `Stock transfer in from ${source.name}`,
          sales: [],
          createdAt: Date.now(),
          stockKind: 'transfer-in' as const,
          transferPairId: pairId,
          transferFromId: sourceId,
        },
      ];

      return prev.map((b) => {
        if (b.id === sourceId) return { ...b, entries: sourceEntries };
        if (b.id === targetId) return { ...b, entries: targetEntries };
        return b;
      });
    });
  }

  function handleCreateBusiness(newBiz: Business) {
    commitBusinesses((prev) => [...prev, newBiz]);
    setActiveView(newBiz.id);
    setMobileMenuOpen(false);
  }

  function handleUpdateBusiness(updated: Business) {
    commitBusinesses((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  }

  function handleDeleteBusiness(businessId: string) {
    commitBusinesses((prev) => prev.filter((b) => b.id !== businessId));
    setActiveView('home');
  }

  function handleImportBusinesses(imported: Business[]) {
    commitBusinesses(() => imported);
    setActiveView('home');
  }

  function handleResetSampleData() {
    const fresh = createInitialSeedBusinesses(defaultCurrency);
    commitBusinesses(() => fresh);
    setActiveView('home');
  }

  const activeBusiness =
    activeView !== 'home' && activeView !== 'about'
      ? businesses.find((b) => b.id === activeView) || null
      : null;

  const sidebarActiveView =
    activeView === 'about' ? 'about' : activeBusiness ? activeBusiness.id : 'home';

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col md:flex-row bg-slate-50 text-slate-900">
      {/* Compact Mobile Header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200 shrink-0 no-print">
        <div className="flex items-center gap-2.5">
          <BrandMark customLogoUrl={customLogoUrl} size="sm" />
          <span className="font-display text-sm font-bold text-slate-900">Golden Kobo Plus Ledger</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Desktop Fixed Sidebar */}
      <div className="hidden md:block h-full shrink-0">
        <Sidebar
          businesses={businesses}
          activeView={sidebarActiveView}
          customLogoUrl={customLogoUrl}
          onSelectView={(view) => setActiveView(view)}
          onOpenNewBusiness={() => setIsNewBizOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      </div>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-50 h-full">
            <Sidebar
              businesses={businesses}
              activeView={sidebarActiveView}
              customLogoUrl={customLogoUrl}
              onSelectView={(view) => {
                setActiveView(view);
                setMobileMenuOpen(false);
              }}
              onOpenNewBusiness={() => {
                setMobileMenuOpen(false);
                setIsNewBizOpen(true);
              }}
              onOpenSettings={() => {
                setMobileMenuOpen(false);
                setIsSettingsOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Main Scrollable Workspace */}
      <main className="flex-1 h-full overflow-y-auto">
        {dbError && (
          <div className="max-w-6xl mx-auto px-6 lg:px-10 pt-4">
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
              {dbError}
            </div>
          </div>
        )}

        {isLoadingDb ? (
          <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-6">
            <div className="h-8 w-56 rounded-lg bg-slate-200 animate-pulse" />
            <div className="h-24 w-full rounded-xl bg-white border border-slate-200 animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              <div className="h-60 rounded-xl bg-white border border-slate-200 animate-pulse" />
              <div className="h-60 rounded-xl bg-white border border-slate-200 animate-pulse" />
            </div>
          </div>
        ) : activeView === 'about' ? (
          <AboutPage
            customLogoUrl={customLogoUrl}
            onBackHome={() => setActiveView('home')}
          />
        ) : activeBusiness ? (
          <JournalNotebook
            key={activeBusiness.id}
            business={activeBusiness}
            businesses={businesses}
            businessDetails={businessDetails}
            onBackHome={() => setActiveView('home')}
            onUpdateBusiness={handleUpdateBusiness}
            onDeleteBusiness={handleDeleteBusiness}
            onTransferStock={handleTransferStock}
            onOpenReport={handleOpenReport}
          />
        ) : (
          <HomeDashboard
            businesses={businesses}
            onOpenBusiness={(id) => setActiveView(id)}
            onOpenNewBusiness={() => setIsNewBizOpen(true)}
          />
        )}

        {/* Quiet Footer Attribution */}
        <footer className="max-w-6xl mx-auto px-6 lg:px-10 py-6 border-t border-slate-200/70 mt-8 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <BrandMark customLogoUrl={customLogoUrl} size="sm" />
            <span>Built by Dronebug Technologies and Services</span>
          </div>
          <span>Completely Offline · No Internet Needed</span>
        </footer>
      </main>

      {/* Modals */}
      <NewBusinessModal
        isOpen={isNewBizOpen}
        existingCount={businesses.length}
        defaultCurrency={defaultCurrency}
        onClose={() => setIsNewBizOpen(false)}
        onCreate={handleCreateBusiness}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        businesses={businesses}
        defaultCurrency={defaultCurrency}
        customLogoUrl={customLogoUrl}
        businessDetails={businessDetails}
        displaySettings={displaySettings}
        onClose={() => setIsSettingsOpen(false)}
        onChangeDefaultCurrency={handleChangeDefaultCurrency}
        onApplyCurrencyToAll={handleApplyCurrencyToAll}
        onUpdateLogo={handleUpdateLogo}
        onBusinessDetailsChange={handleBusinessDetailsChange}
        onDisplaySettingsChange={handleDisplaySettingsChange}
        onOpenReport={() => {
          setIsSettingsOpen(false);
          handleOpenReport();
        }}
        onImportBusinesses={handleImportBusinesses}
        onResetSampleData={handleResetSampleData}
      />

      <ExportPreviewModal
        key={`${reportPreview.open}-${reportPreview.businessId}`}
        isOpen={reportPreview.open}
        businesses={businesses}
        businessDetails={businessDetails}
        initialBusinessId={reportPreview.businessId}
        onClose={() => setReportPreview((p) => ({ ...p, open: false }))}
      />
    </div>
  );
}
